// مؤثرات صوتية وحركية إضافية (تغلّف دوال game.js دون تغيير منطقها)
(function () {
    let muted = false;
    const tone = playTone;
    playTone = (...a) => { if (!muted) tone(...a); };
    const later = (ms, f) => setTimeout(f, ms);
    const notes = (list, gap, type, dur, vol) => list.forEach((f, i) => later(i * gap, () => playTone(f, type, dur, vol)));
    function noise(dur, vol, freq, sweep) {
        if (muted || audioCtx.state !== 'running') return;
        const n = Math.floor(audioCtx.sampleRate * dur), buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
        const s = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(), t = audioCtx.currentTime;
        s.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t);
        if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
        g.gain.value = vol; s.connect(f); f.connect(g); g.connect(audioCtx.destination); s.start();
    }
    const whoosh = () => noise(0.55, 0.3, 300, 3000);
    const gavel = () => [300, 650].forEach(ms => later(ms, () => { playTone(130, 'square', 0.09, 0.25); noise(0.07, 0.5, 900); }));
    const applause = () => { for (let i = 0; i < 28; i++) later(i * 45 + Math.random() * 30, () => noise(0.05, 0.25, 1400 + Math.random() * 1200)); };

    // موسيقى خلفية هادئة
    let step = 0;
    setInterval(() => {
        if (audioCtx.state !== 'running') return;
        const seq = [220, 261.6, 329.6, 261.6, 196, 246.9, 293.7, 246.9];
        playTone(seq[step % 8], 'triangle', 0.35, 0.025);
        if (step % 4 === 0) playTone(seq[step % 8] / 2, 'sine', 0.9, 0.05);
        step++;
    }, 380);
    // المتصفح يمنع الصوت قبل أول تفاعل
    window.addEventListener('pointerdown', () => {
        audioCtx.resume().then(() => notes([523, 659, 784, 1046], 110, 'sine', 0.3, 0.12));
    }, { once: true });
    document.querySelectorAll('button').forEach(b => b.addEventListener('mouseenter', () => SFX.hover()));
    document.getElementById('player-name').addEventListener('input', () => playTone(900 + Math.random() * 200, 'sine', 0.04, 0.04));

    // iOS يفعّل الصوت عند رفع الإصبع
    window.addEventListener('touchend', () => audioCtx.resume(), { passive: true });

    const mute = document.createElement('button');
    mute.id = 'mute'; mute.textContent = '🔊'; mute.setAttribute('aria-label', 'كتم الصوت');
    mute.onclick = e => { e.stopPropagation(); muted = !muted; mute.textContent = muted ? '🔇' : '🔊'; };
    document.body.appendChild(mute);

    // قصاصات احتفالية
    const cv = document.createElement('canvas'); cv.id = 'fx'; document.body.appendChild(cv);
    const cx = cv.getContext('2d'); let bits = [], running = false;
    function draw() {
        cx.clearRect(0, 0, cv.width, cv.height);
        bits = bits.filter(b => b.y < cv.height + 20);
        bits.forEach(b => {
            b.vy += 0.25; b.x += b.vx; b.y += b.vy; b.a += 0.2;
            cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.fillStyle = b.c; cx.fillRect(-5, -3, 10, 6); cx.restore();
        });
        running = bits.length > 0;
        if (running) requestAnimationFrame(draw);
    }
    function confetti() {
        cv.width = innerWidth; cv.height = innerHeight;
        for (let i = 0; i < 160; i++) bits.push({ x: innerWidth / 2, y: innerHeight * 0.55, vx: (Math.random() - 0.5) * 18, vy: -Math.random() * 14 - 3, a: 0, c: ['#ffb703', '#ff6b00', '#fff', '#00e58b'][i % 4] });
        if (!running) { running = true; draw(); }
    }
    const replay = el => { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); };
    const shake = () => { document.body.classList.add('shake'); later(600, () => document.body.classList.remove('shake')); };
    // فقاعة كلام الحكم: تظهر قليلًا ثم تختفي
    const bubble = document.getElementById('host-speech');
    const LINES = {
        start: ['أين الخطأ يا ترى؟ 🤔', 'ركّز، واحدة فقط خاطئة!', 'سؤال جديد، عين الصقر 🦅', 'اقرأ البوابات بهدوء', 'لا تنخدع بالإجابة الواثقة!', 'المحكمة تنتظر قرارك ⚖️'],
        think: ['خذ نفسًا وفكّر 💡', 'أنا أراقبك 👀', 'استبعد الصحيح أولًا', 'هممم… اختيار صعب؟', 'ثق بمعلوماتك!'],
        hurry: ['الوقت يداهمك! ⏰', 'بسرعة، اختر الآن!', 'ثوانٍ قليلة! 😬', 'لا تتردد!'],
        right: ['برافو! كشفت الخطأ 👏', 'حكم ممتاز! 🌟', 'إجابة موفقة 🔥', 'عين خبير!', 'أحسنت يا مهندس 🧡'],
        wrong: ['أوبس! هذه صحيحة 😅', 'نبحث عن الخاطئة!', 'قريبًا، عوّضها في التالي 💪', 'خدعتك هذه المرة 😄', 'لا بأس، ركّز أكثر'],
        late: ['انتهى الوقت! ⏰', 'فاتتك هذه 😅', 'أسرع في القادم!', 'الساعة سبقتك ⌛']
    };
    const last = {};
    let hideTimer;
    function say(kind, extra = '', ms = 2600) {
        const list = LINES[kind].filter(l => l !== last[kind]);
        last[kind] = list[Math.floor(Math.random() * list.length)];
        bubble.textContent = last[kind] + extra;
        bubble.classList.remove('quiet');
        replay(bubble);
        clearTimeout(hideTimer);
        hideTimer = later(ms, () => bubble.classList.add('quiet'));
    }

    const load = loadQuestion, pick = handlePortalSelection, timeout = handleTimeout, end = endGame, ui = updateTimerUI;
    let lastSec = 0;
    loadQuestion = () => {
        load(); replay(document.querySelector('.screen-glass')); say('start'); fitPortals(); whoosh();
        portals.forEach((p, i) => { p.rise = 6 + i * 2.5; later(250 + i * 130, () => playTone(330 + i * 90, 'triangle', 0.15, 0.1)); });
    };
    handlePortalSelection = i => {
        const ok = i === currentWrongPortalIndex, before = score;
        pick(i); say(ok ? 'right' : 'wrong', ok ? ` +${score - before}` : ''); gavel();
        if (ok) { confetti(); later(400, applause); } else { shake(); }
    };
    handleTimeout = () => { timeout(); say('late'); gavel(); shake(); };
    updateTimerUI = () => {
        ui();
        const s = Math.ceil(timeLeft), urgent = s <= 3 && s > 0;
        document.querySelector('.timer-container').classList.toggle('urgent', urgent);
        if (s !== lastSec && s < 10 && s > 0) playTone(urgent ? 1200 : 800, 'square', 0.05, urgent ? 0.1 : 0.03);
        if (s !== lastSec && !isTransitioning) {
            if (s === 3) say('hurry', '', 2000);
            else if (s === 6 && Math.random() < 0.4) say('think', '', 2000);
        }
        lastSec = s;
    };
    endGame = () => { end(); confetti(); applause(); notes([523, 523, 784, 1046], 160, 'triangle', 0.35, 0.18); };
    if (document.fonts) document.fonts.ready.then(fitPortals);
})();
