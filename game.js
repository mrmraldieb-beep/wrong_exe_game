// ================= 1. إعداد الصوتيات الخفيفة (Web Audio API) =================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type, duration, vol = 0.15) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const SFX = {
    hover: () => playTone(520, 'sine', 0.08, 0.06),
    click: () => playTone(680, 'triangle', 0.12, 0.12),
    win: () => {
        playTone(523.25, 'sine', 0.15, 0.2);
        setTimeout(() => playTone(659.25, 'sine', 0.15, 0.2), 100);
        setTimeout(() => playTone(783.99, 'sine', 0.3, 0.25), 200);
    },
    fail: () => {
        playTone(220, 'sawtooth', 0.25, 0.18);
        setTimeout(() => playTone(165, 'sawtooth', 0.35, 0.18), 180);
    }
};

// ================= 2. إعداد عالم Three.js ثلاثي الأبعاد =================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f0503);
scene.fog = new THREE.FogExp2(0x180804, 0.032);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3.2, 11.5);
camera.lookAt(0, 1.8, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// الإضاءة الدافئة (أحمر طوبي، برتقالي، ذهبي)
const ambientLight = new THREE.AmbientLight(0xff8c42, 0.55);
scene.add(ambientLight);

const spotCenter = new THREE.PointLight(0xffb703, 2.2, 25);
spotCenter.position.set(0, 7, 4);
scene.add(spotCenter);

const leftBrickLight = new THREE.PointLight(0xb8332a, 2.5, 22);
leftBrickLight.position.set(-8, 4, 2);
scene.add(leftBrickLight);

const rightOrangeLight = new THREE.PointLight(0xff6b00, 2.5, 22);
rightOrangeLight.position.set(8, 4, 2);
scene.add(rightOrangeLight);

// الأرضية اللامعة والانعكاسات الضوئية
const floorGeo = new THREE.CircleGeometry(22, 64);
const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1a0b06,
    metalness: 0.85,
    roughness: 0.15
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// حلقات نيون مضيئة على الأرضية (منصة الاستوديو)
function createFloorRing(radius, color) {
    const geo = new THREE.RingGeometry(radius - 0.06, radius, 64);
    const mat = new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.02;
    scene.add(mesh);
    return mesh;
}
createFloorRing(3.5, 0xff6b00);
createFloorRing(6.8, 0xb8332a);
createFloorRing(9.5, 0xffb703);

// عناصر هولوغرام طافية في خلفية الاستوديو
const floatingShapes = [];
const shapeGeo = new THREE.OctahedronGeometry(0.35, 0);
for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff6b00 : 0xffb703,
        wireframe: true
    });
    const mesh = new THREE.Mesh(shapeGeo, mat);
    mesh.position.set(
        (Math.random() - 0.5) * 20,
        1.5 + Math.random() * 6,
        -3 - Math.random() * 8
    );
    scene.add(mesh);
    floatingShapes.push({ mesh, speed: 0.005 + Math.random() * 0.01, offset: Math.random() * Math.PI * 2 });
}

// ================= 3. البوابات الأربع =================
const portals = [];
const portalGroup = new THREE.Group();
scene.add(portalGroup);
const portalColors = [0xff6b00, 0xffb703, 0xff8c1a, 0xe0452a];
const maxAniso = renderer.capabilities.getMaxAnisotropy();

function archPath(p, w, h, y0) {
    p.moveTo(-w / 2, y0); p.lineTo(-w / 2, y0 + h - w / 2);
    p.absarc(0, y0 + h - w / 2, w / 2, Math.PI, 0, true);
    p.lineTo(w / 2, y0); p.lineTo(-w / 2, y0);
}
function canvasTex(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c); t.anisotropy = maxAniso;
    return [c.getContext('2d'), t];
}
function createPortalTextTexture(text, edge = '#ffb703', tint) {
    const [ctx, texture] = canvasTex(640, 896);
    function draw() {
        ctx.clearRect(0, 0, 640, 896);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(8, 888); ctx.lineTo(8, 320); ctx.arc(320, 320, 312, Math.PI, 0); ctx.lineTo(632, 888); ctx.closePath(); ctx.clip();
        const bg = ctx.createRadialGradient(320, 430, 40, 320, 430, 560);
        bg.addColorStop(0, '#6a2610'); bg.addColorStop(1, '#160603');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, 640, 896);
        if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, 640, 896); }
        ctx.strokeStyle = edge; ctx.lineWidth = 18; ctx.stroke();
        ctx.restore();
        let size = 92, lines = [];
        for (; size >= 40; size -= 4) {
            ctx.font = '900 ' + size + 'px Cairo, sans-serif';
            lines = []; let cur = '';
            text.split(' ').forEach(word => {
                const test = cur ? cur + ' ' + word : word;
                if (ctx.measureText(test).width > 540 && cur) { lines.push(cur); cur = word; } else cur = test;
            });
            lines.push(cur);
            if (lines.length * size * 1.4 <= 520 && lines.every(l => ctx.measureText(l).width <= 540)) break;
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
        ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
        lines.forEach((l, i) => ctx.fillText(l, 320, 500 + (i - (lines.length - 1) / 2) * size * 1.4));
        ctx.shadowBlur = 0;
        texture.needsUpdate = true;
    }
    draw();
    if (document.fonts) document.fonts.load('900 40px Cairo').then(draw).catch(() => {});
    return texture;
}

['أ', 'ب', 'ج', 'د'].forEach((letter, i) => {
    const pGroup = new THREE.Group();
    const color = portalColors[i];
    const neon = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.25 });
    const stone = new THREE.MeshStandardMaterial({ color: 0x3a170b, metalness: 0.75, roughness: 0.25 });
    [[1.75, 0.15, 0], [1.55, 0.15, 0.15]].forEach(([r, h, y]) => {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.1, r, h, 40), stone); s.position.y = y + h / 2; pGroup.add(s);
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.04, 8, 64), neon); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; pGroup.add(ring);
    const shape = new THREE.Shape(); archPath(shape, 3.1, 4.25, 0.3);
    const hole = new THREE.Path(); archPath(hole, 2.66, 3.96, 0.37); shape.holes.push(hole);
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 32 }), neon);
    frame.position.z = -0.18; pGroup.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 3.81), new THREE.MeshBasicMaterial({ map: createPortalTextTexture('...'), transparent: true, fog: false }));
    screen.position.set(0, 2.29, 0.16); screen.userData = { portalIndex: i }; pGroup.add(screen);
    const [bx, bt] = canvasTex(128, 128);
    bx.fillStyle = '#ffc233'; bx.beginPath(); bx.arc(64, 64, 60, 0, 7); bx.fill();
    bx.fillStyle = '#2a0d04'; bx.font = '900 70px Cairo, sans-serif'; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.fillText(letter, 64, 66);
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ map: bt, transparent: true, fog: false }));
    badge.position.set(0, 3.75, 0.24); pGroup.add(badge);
    portalGroup.add(pGroup);
    portals.push({ group: pGroup, frame, screen, baseColor: color, baseY: 0, rise: 0 });
});

// التفاعل بالنقر وتمرير الفأرة على البوابات (Raycaster)
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredPortalIndex = -1;

window.addEventListener('mousemove', (e) => {
    if (!isPlaying || isTransitioning) return;
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const screens = portals.map(p => p.screen);
    const intersects = raycaster.intersectObjects(screens);

    if (intersects.length > 0) {
        const idx = intersects[0].object.userData.portalIndex;
        if (hoveredPortalIndex !== idx) {
            hoveredPortalIndex = idx;
            document.body.style.cursor = 'pointer';
            SFX.hover();
        }
    } else {
        hoveredPortalIndex = -1;
        document.body.style.cursor = 'default';
    }
});

window.addEventListener('click', (e) => {
    if (!isPlaying || isTransitioning || e.target.closest('button')) return;
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObjects(portals.map(p => p.screen))[0];
    hoveredPortalIndex = hit ? hit.object.userData.portalIndex : -1;
    if (hoveredPortalIndex !== -1) {
        handlePortalSelection(hoveredPortalIndex);
    }
});

// حلقة التحريك المستمرة (Animation Loop)
const clock = new THREE.Clock();
const _scale = new THREE.Vector3();
function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;

    // تحريك العناصر الهولوغرامية الطافية
    floatingShapes.forEach(item => {
        item.mesh.rotation.x += item.speed;
        item.mesh.rotation.y += item.speed;
        item.mesh.position.y += Math.sin(elapsed * 2 + item.offset) * 0.003;
    });

    portals.forEach((p, idx) => {
        const s = (idx === hoveredPortalIndex && isPlaying && !isTransitioning) ? 1.07 : 1;
        p.group.scale.lerp(_scale.set(s, s, s), 0.15);
        p.rise *= Math.pow(0.9, dt * 60);
        p.group.position.y = p.baseY + Math.sin(elapsed * 2 + idx) * 0.04 - p.rise;
    });
    renderer.render(scene, camera);
}
animate();

// ضبط موضع وحجم البوابات لتظهر تحت شاشة السؤال مباشرة (وفوق مكان الشخصية) على أي حجم شاشة
const _tmpV = new THREE.Vector3();
function toScreen(x, y, z) {
    _tmpV.set(x, y, z).project(camera);
    return {
        x: (_tmpV.x * 0.5 + 0.5) * window.innerWidth,
        y: (-_tmpV.y * 0.5 + 0.5) * window.innerHeight
    };
}

// يوزّع البوابات في المساحة الحرة: تحت الشاشة وبعيدًا عن الحكم
function fitPortals() {
    const w = window.innerWidth, h = window.innerHeight, wide = w / h > 1.15;
    const xs = wide ? [-5.25, -1.75, 1.75, 5.25] : [-1.75, 1.75, -1.75, 1.75];
    portals.forEach((p, i) => { p.baseY = (!wide && i < 2) ? 4.8 : 0; p.group.position.set(xs[i], p.baseY, 1.5); });
    camera.clearViewOffset(); camera.zoom = 1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (!isPlaying) return;
    const panel = document.getElementById('question-screen'), judge = document.getElementById('host-container');
    const top = panel.offsetTop + panel.offsetHeight + 14;
    const right = wide ? w - judge.offsetWidth - 20 : w - 8;
    const bottom = wide ? h - 48 : h - judge.offsetHeight - 10;
    const tall = wide ? 4.6 : 9.4, half = wide ? 7 : 3.55;
    const y0 = toScreen(0, tall, 1.5).y, y1 = toScreen(0, 0, 1.5).y;
    const x0 = toScreen(-half, 2, 1.5).x, x1 = toScreen(half, 2, 1.5).x;
    camera.zoom = Math.max(0.2, Math.min((bottom - top) / (y1 - y0), (right - 12) / (x1 - x0)));
    camera.updateProjectionMatrix();
    const cx = toScreen(0, tall / 2, 1.5);
    camera.setViewOffset(w, h, cx.x - (12 + right) / 2, cx.y - (top + bottom) / 2, w, h);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    fitPortals();
});

// بعض الهواتف تتأخر في تحديث المقاس بعد تدوير الشاشة
window.addEventListener('orientationchange', () => setTimeout(() => window.dispatchEvent(new Event('resize')), 300));

// ================= 4. منطق اللعبة والأسئلة =================
let gameQuestions = [];
let currentQIndex = 0;
let score = 0;
let correctHits = 0;
let timeLeft = 10;
let timerInterval = null;
let isPlaying = false;
let isTransitioning = false;
let currentWrongPortalIndex = 0;
let playerName = "لاعب مجهول";

// تحميل الأسئلة من السيرفر (يعدّلها الأدمن)، وإن تعذّر نستخدم questions.js
fetch('api.php?action=questions').then(r => r.json()).then(d => {
    if (d && Array.isArray(d.questions) && d.questions.length >= 4) { QUESTION_BANK.length = 0; QUESTION_BANK.push(...d.questions); }
}).catch(() => {});

// ---- الاتصال بالسيرفر + الوضع المحلي عند غيابه ----
let session = null; // {id, token} أو null في الوضع المحلي
async function api(action, body) {
    const res = await fetch('api.php?action=' + action, {
        method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
    });
    let data; try { data = await res.json(); } catch (e) { throw new Error('no_server'); }
    if (!res.ok) { const err = new Error(data.error || 'error'); err.code = data.error || 'error'; throw err; }
    return data;
}
const NAME_ERRORS = {
    name_required: 'الاسم إجباري (حرفان على الأقل)',
    name_too_long: 'الاسم طويل (20 حرفًا كحد أقصى)',
    name_taken: 'هذا الاسم لعب من قبل — لكل لاعب محاولة واحدة فقط'
};
function showNameError(msg) {
    const e = document.getElementById('name-error'), inp = document.getElementById('player-name');
    e.textContent = msg; e.classList.toggle('hidden', !msg);
    inp.classList.remove('invalid');
    if (msg) { void inp.offsetWidth; inp.classList.add('invalid'); inp.focus(); }
}
function localGet(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } }
function localSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function localReserve(name) {
    const key = name.toLowerCase(), played = localGet('wrong_played');
    if (played.includes(key)) return false;
    played.push(key); localSet('wrong_played', played); return true;
}

// اختيار 10 أسئلة عشوائية بدون تكرار مع خلط أماكن الإجابات
function prepareGameQuestions() {
    const shuffled = [...QUESTION_BANK].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 10).map(item => {
        const wrongText = item.options[item.wrongIndex];
        const mixedOptions = [...item.options].sort(() => Math.random() - 0.5);
        return {
            category: item.category,
            q: item.q,
            options: mixedOptions,
            wrongIndex: mixedOptions.indexOf(wrongText)
        };
    });
}

async function startGame() {
    const inputName = document.getElementById('player-name').value.replace(/\s+/g, ' ').trim();
    if (inputName.length < 2) { showNameError(NAME_ERRORS.name_required); return; }
    showNameError('');
    const btn = document.getElementById('btn-start');
    btn.disabled = true;
    try {
        session = await api('start', { name: inputName });
    } catch (e) {
        if (e.code) { showNameError(NAME_ERRORS[e.code] || 'تعذّر بدء اللعبة، حاول مرة أخرى'); btn.disabled = false; return; }
        session = null; // لا يوجد سيرفر: وضع محلي (محاولة واحدة لكل اسم على هذا المتصفح)
        if (!localReserve(inputName)) { showNameError(NAME_ERRORS.name_taken); btn.disabled = false; return; }
    }
    btn.disabled = false;
    playerName = inputName;

    SFX.click();
    gameQuestions = prepareGameQuestions();
    currentQIndex = 0;
    score = 0;
    correctHits = 0;
    isPlaying = true;
    document.body.classList.add('playing');

    document.getElementById('score-display').textContent = '0';
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('end-screen').classList.add('hidden');
    document.getElementById('game-hud').classList.remove('hidden');

    loadQuestion();
}

function loadQuestion() {
    isTransitioning = false;
    hoveredPortalIndex = -1;
    document.body.style.cursor = 'default';

    const qObj = gameQuestions[currentQIndex];
    currentWrongPortalIndex = qObj.wrongIndex;

    document.getElementById('level-display').textContent = `${currentQIndex + 1} / 10`;
    document.getElementById('category-badge').textContent = qObj.category;
    document.getElementById('question-text').textContent = qObj.q;
    fitPortals();

    // إعادة ضبط الشخصية
    const hostImg = document.getElementById('host-img');
    const hostSpeech = document.getElementById('host-speech');
    hostImg.className = 'host-character char-rig';
    Mascot.play('idle');
    hostSpeech.textContent = "أي بوابة تخفي الإجابة الخاطئة؟ 🤔";

    // تحديث النصوص على البوابات الأربع ثلاثية الأبعاد
    qObj.options.forEach((optText, idx) => {
        portals[idx].screen.material.map = createPortalTextTexture(optText, '#ffb703');
        portals[idx].screen.material.needsUpdate = true;
        portals[idx].frame.material.emissive.setHex(portals[idx].baseColor);
    });

    startTimer();
}

function startTimer() {
    clearInterval(timerInterval);
    timeLeft = 10;
    updateTimerUI();

    timerInterval = setInterval(() => {
        timeLeft -= 0.1;
        if (timeLeft <= 0) {
            timeLeft = 0;
            updateTimerUI();
            clearInterval(timerInterval);
            handleTimeout();
        } else {
            updateTimerUI();
        }
    }, 100);
}

function updateTimerUI() {
    document.getElementById('timer-text').textContent = Math.ceil(timeLeft);
    const circle = document.getElementById('timer-progress');
    const offset = 239 - (timeLeft / 10) * 239;
    circle.style.strokeDashoffset = offset;
    circle.style.stroke = timeLeft <= 3 ? '#b8332a' : '#ff6b00';
}

function handlePortalSelection(selectedIndex) {
    isTransitioning = true;
    clearInterval(timerInterval);

    const hostImg = document.getElementById('host-img');
    const hostSpeech = document.getElementById('host-speech');

    if (selectedIndex === currentWrongPortalIndex) {
        // اللاعب اكتشف الإجابة الخاطئة بنجاح!
        SFX.win();
        const pointsEarned = 100 + Math.round(timeLeft * 10);
        score += pointsEarned;
        correctHits++;
        document.getElementById('score-display').textContent = score;

        // تفاعل الشخصية بالفرحة والتصفيق
        Mascot.play('celebrate');
        hostSpeech.textContent = `برافو! كشفت الخطأ! +${pointsEarned} نقطة 👏🧡`;

        // تأثير بصري ذهبي على البوابة المختارة
        portals[selectedIndex].screen.material.map = createPortalTextTexture(
            gameQuestions[currentQIndex].options[selectedIndex],
            '#00ff88',
            'rgba(255, 183, 3, 0.35)'
        );
        portals[selectedIndex].screen.material.needsUpdate = true;
        portals[selectedIndex].frame.material.emissive.setHex(0xffb703);

    } else {
        // اللاعب اختار إجابة صحيحة (خطأ في اللعبة!)
        SFX.fail();
        Mascot.play('fail');
        hostSpeech.textContent = "أوبس! هذه معلومة صحيحة! نريد الخاطئة 😂";

        // تمييز البوابة المختارة بالأحمر الداكن والبوابة الخاطئة المطلوبة بالذهبي
        portals[selectedIndex].frame.material.emissive.setHex(0x800000);
        portals[currentWrongPortalIndex].screen.material.map = createPortalTextTexture(
            gameQuestions[currentQIndex].options[currentWrongPortalIndex],
            '#ffb703',
            'rgba(184, 51, 42, 0.6)'
        );
        portals[currentWrongPortalIndex].screen.material.needsUpdate = true;
    }

    setTimeout(nextStep, 2000);
}

function handleTimeout() {
    isTransitioning = true;
    SFX.fail();

    const hostImg = document.getElementById('host-img');
    const hostSpeech = document.getElementById('host-speech');
    Mascot.play('fail');
    hostSpeech.textContent = "انتهى الوقت! أسرع في المرة القادمة ⏰😅";

    portals[currentWrongPortalIndex].screen.material.map = createPortalTextTexture(
        gameQuestions[currentQIndex].options[currentWrongPortalIndex],
        '#ffb703',
        'rgba(184, 51, 42, 0.6)'
    );
    portals[currentWrongPortalIndex].screen.material.needsUpdate = true;

    setTimeout(nextStep, 2000);
}

function nextStep() {
    currentQIndex++;
    if (currentQIndex < 10) {
        loadQuestion();
    } else {
        endGame();
    }
}

function endGame() {
    isPlaying = false;
    document.body.classList.remove('playing');
    fitPortals();
    document.getElementById('game-hud').classList.add('hidden');
    document.getElementById('end-screen').classList.remove('hidden');

    document.getElementById('final-score').textContent = score;
    document.getElementById('correct-hits').textContent = correctHits;

    let msg = "حاول مرة أخرى، تذكر أن تختار الإجابة الخاطئة!";
    if (correctHits >= 8) msg = "أسطورة WRONG.exe! عينك لا تخطئ الخطأ 🔥🏆";
    else if (correctHits >= 5) msg = "أداء ممتاز وممتع جداً! 👏🧡";
    document.getElementById('performance-msg').textContent = msg;

    saveAndLoadLeaderboard();
}

// تسجيل النتيجة وعرض المتصدرين
function renderLeaderboard(top) {
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';
    top.forEach((p, i) => {
        const li = document.createElement('li');
        const n = document.createElement('span'); n.textContent = '#' + (i + 1) + ' ' + p.name;
        const s = document.createElement('strong'); s.textContent = p.score + ' pts';
        li.append(n, ' ', s); list.appendChild(li);
    });
}
function saveAndLoadLeaderboard() {
    if (session) {
        api('finish', { id: session.id, token: session.token, score: score, hits: correctHits })
            .then(d => renderLeaderboard(d.top))
            .catch(() => { document.getElementById('leaderboard-list').innerHTML = '<li>تعذّر حفظ النتيجة</li>'; });
    } else {
        const all = localGet('wrong_scores');
        all.push({ name: playerName, score: score });
        all.sort((a, b) => b.score - a.score);
        localSet('wrong_scores', all.slice(0, 50));
        renderLeaderboard(all.slice(0, 5));
    }
}

// أزرار التحكم
document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-restart').addEventListener('click', () => location.reload());
document.getElementById('player-name').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
document.getElementById('btn-how').addEventListener('click', () => {
    SFX.click();
    document.getElementById('how-modal').classList.remove('hidden');
});
document.getElementById('btn-close-how').addEventListener('click', () => {
    SFX.click();
    document.getElementById('how-modal').classList.add('hidden');
});