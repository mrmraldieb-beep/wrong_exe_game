<?php
require __DIR__ . '/config.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
// بدائل في حال لم تكن إضافة mbstring مفعّلة على الاستضافة
if (!function_exists('mb_strlen')) { function mb_strlen($s, $e = null) { return preg_match_all('/./us', (string)$s); } }
if (!function_exists('mb_strtolower')) { function mb_strtolower($s, $e = null) { return strtolower($s); } }
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

const DATA_DIR = __DIR__ . '/data/';
const SCORES = DATA_DIR . 'scores.json';
const QUESTIONS = DATA_DIR . 'questions.json';

function out($data, $code = 200) { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
function fail($msg, $code = 400) { out(['error' => $msg], $code); }

// قراءة/تعديل ملف JSON مع قفل لمنع التضارب عند لعب أكثر من شخص بنفس الوقت
function update_json($file, $fn) {
    $fh = fopen($file, 'c+');
    if (!$fh) fail('server_error', 500);
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    $data = json_decode($raw ?: '[]', true);
    if (!is_array($data)) $data = [];
    $result = $fn($data);
    ftruncate($fh, 0); rewind($fh);
    fwrite($fh, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    fflush($fh); flock($fh, LOCK_UN); fclose($fh);
    return $result;
}
function read_json($file) {
    if (!file_exists($file)) return [];
    $d = json_decode(file_get_contents($file), true);
    return is_array($d) ? $d : [];
}

function norm_name($s) {
    $s = mb_strtolower(trim(preg_replace('/\s+/u', ' ', $s)), 'UTF-8');
    $s = preg_replace('/[\x{064B}-\x{065F}\x{0640}]/u', '', $s);          // تشكيل + تطويل
    return strtr($s, ['أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ى' => 'ي', 'ة' => 'ه']);
}
function clean_name($s) {
    $s = preg_replace('/[\x00-\x1F\x7F<>]/u', '', (string)$s);
    return trim(preg_replace('/\s+/u', ' ', $s));
}
function top5($scores) {
    $done = array_values(array_filter($scores, fn($p) => $p['status'] === 'finished'));
    usort($done, fn($a, $b) => $b['score'] <=> $a['score'] ?: $b['hits'] <=> $a['hits']);
    return array_map(fn($p) => ['name' => $p['name'], 'score' => $p['score']], array_slice($done, 0, 5));
}
function require_admin() {
    if (empty($_SESSION['admin'])) fail('unauthorized', 401);
    $h = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if ($_SERVER['REQUEST_METHOD'] !== 'GET' && !hash_equals($_SESSION['csrf'] ?? '', $h)) fail('csrf', 403);
}

$action = $_GET['action'] ?? '';
$in = json_decode(file_get_contents('php://input'), true) ?: [];

switch ($action) {

// ---------------- عام (اللعبة) ----------------
case 'questions':
    out(['questions' => read_json(QUESTIONS)]);

case 'leaderboard':
    out(['top' => top5(read_json(SCORES))]);

case 'start': {
    $name = clean_name($in['name'] ?? '');
    $len = mb_strlen($name, 'UTF-8');
    if ($len < 2) fail('name_required');
    if ($len > 20) fail('name_too_long');
    $key = norm_name($name);
    $token = bin2hex(random_bytes(16));
    $id = bin2hex(random_bytes(6));
    $ok = update_json(SCORES, function (&$d) use ($key, $name, $token, $id) {
        foreach ($d as $p) if (($p['key'] ?? '') === $key) return false;   // الاسم لعب من قبل
        $d[] = ['id' => $id, 'key' => $key, 'name' => $name, 'score' => 0, 'hits' => 0,
                'status' => 'playing', 'token' => hash('sha256', $token), 'date' => date('Y-m-d H:i:s')];
        return true;
    });
    if (!$ok) fail('name_taken', 409);
    out(['id' => $id, 'token' => $token]);
}

case 'finish': {
    $id = (string)($in['id'] ?? ''); $token = (string)($in['token'] ?? '');
    $hits = max(0, min(10, (int)($in['hits'] ?? 0)));
    $score = max(0, min($hits * 200, (int)($in['score'] ?? 0)));
    $res = update_json(SCORES, function (&$d) use ($id, $token, $hits, $score) {
        foreach ($d as &$p) {
            if ($p['id'] !== $id) continue;
            if (!hash_equals($p['token'], hash('sha256', $token)) || $p['status'] !== 'playing') return 'bad';
            $p['score'] = $score; $p['hits'] = $hits; $p['status'] = 'finished'; $p['date'] = date('Y-m-d H:i:s');
            return 'ok';
        }
        return 'bad';
    });
    if ($res !== 'ok') fail('invalid_session', 403);
    out(['top' => top5(read_json(SCORES))]);
}

// ---------------- الأدمن ----------------
case 'login': {
    if (!hash_equals(ADMIN_PASSWORD, (string)($in['password'] ?? ''))) { sleep(1); fail('wrong_password', 401); }
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
    out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'default_password' => ADMIN_PASSWORD === 'admin123']);
}
case 'me':
    out(['admin' => !empty($_SESSION['admin']), 'csrf' => $_SESSION['csrf'] ?? null, 'default_password' => ADMIN_PASSWORD === 'admin123']);
case 'logout':
    $_SESSION = []; session_destroy(); out(['ok' => true]);

case 'scores': {
    require_admin();
    $all = read_json(SCORES);
    usort($all, fn($a, $b) => ($b['status'] === 'finished') <=> ($a['status'] === 'finished') ?: $b['score'] <=> $a['score']);
    out(['scores' => array_map(fn($p) => ['id' => $p['id'], 'name' => $p['name'], 'score' => $p['score'],
        'hits' => $p['hits'], 'status' => $p['status'], 'date' => $p['date']], $all)]);
}

case 'delete_score': {
    require_admin();
    $id = (string)($in['id'] ?? '');
    $n = update_json(SCORES, function (&$d) use ($id) {
        $before = count($d);
        $d = array_values(array_filter($d, fn($p) => $p['id'] !== $id));
        return $before - count($d);
    });
    out(['deleted' => $n]);
}

case 'save_questions': {
    require_admin();
    $list = $in['questions'] ?? null;
    if (!is_array($list) || count($list) < 1 || count($list) > 500) fail('invalid_questions');
    $clean = [];
    foreach ($list as $i => $q) {
        $cat = trim((string)($q['category'] ?? '')); $txt = trim((string)($q['q'] ?? ''));
        $opts = array_map(fn($o) => trim((string)$o), is_array($q['options'] ?? null) ? array_values($q['options']) : []);
        $w = $q['wrongIndex'] ?? -1;
        if ($cat === '' || $txt === '' || count($opts) !== 4 || in_array('', $opts, true)
            || count(array_unique($opts)) !== 4 || !is_int($w) || $w < 0 || $w > 3
            || mb_strlen($txt, 'UTF-8') > 300 || mb_strlen($cat, 'UTF-8') > 60)
            fail('invalid_question_' . ($i + 1));
        foreach ($opts as $o) if (mb_strlen($o, 'UTF-8') > 120) fail('invalid_question_' . ($i + 1));
        $clean[] = ['category' => $cat, 'q' => $txt, 'options' => $opts, 'wrongIndex' => $w];
    }
    file_put_contents(QUESTIONS, json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    out(['saved' => count($clean)]);
}

default:
    fail('unknown_action', 404);
}
