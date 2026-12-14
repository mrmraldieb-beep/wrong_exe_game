// الشخصية ثلاثية الأبعاد (Three.js) - تُرسم في canvas شفاف يتبع مكان الشخصية في الصفحة
const Mascot = (function () {
    const canvas = document.getElementById('char-canvas');
    const rdr = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    rdr.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rdr.setClearColor(0x000000, 0);
    const sc = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1.12, 0.1, 50);

    sc.add(new THREE.AmbientLight(0xffe2c8, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(2, 3, 5); sc.add(key);
    const fill = new THREE.DirectionalLight(0xff8a30, 0.45); fill.position.set(-4, 0, 2); sc.add(fill);
    const rim = new THREE.DirectionalLight(0xffd27a, 0.7); rim.position.set(0, 2, -4); sc.add(rim);

    // تحويل إحداثيات الصورة الأصلية (بكسل) إلى وحدات العالم
    const S = 0.0042;
    const P = (x, y) => [(x - 630) * S, (645 - y) * S];

    function roundedShape(pts, rad) {
        const s = new THREE.Shape(), n = pts.length;
        for (let i = 0; i < n; i++) {
            const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
            const v1 = new THREE.Vector2(p0[0] - p1[0], p0[1] - p1[1]);
            const v2 = new THREE.Vector2(p2[0] - p1[0], p2[1] - p1[1]);
            const r = Math.min(rad, v1.length() / 2.2, v2.length() / 2.2);
            v1.normalize(); v2.normalize();
            const a = [p1[0] + v1.x * r, p1[1] + v1.y * r], b = [p1[0] + v2.x * r, p1[1] + v2.y * r];
            if (i === 0) s.moveTo(a[0], a[1]); else s.lineTo(a[0], a[1]);
            s.quadraticCurveTo(p1[0], p1[1], b[0], b[1]);
        }
        s.closePath();
        return s;
    }

    const glossy = (c, e) => new THREE.MeshPhysicalMaterial({ color: c, emissive: e, emissiveIntensity: 0.3, roughness: 0.1, metalness: 0.15, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: 0.08 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xff8412, roughness: 0.38, metalness: 0.05, emissive: 0x6a2400, emissiveIntensity: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a1208, roughness: 0.4 });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });

    const model = new THREE.Group();
    sc.add(model);

    // ----- الجسم: قطعتان زجاجيتان برتقاليتان -----
    const topPts = [[560, 412], [690, 252], [1005, 252], [1018, 290], [905, 470], [655, 492], [630, 610], [395, 612], [388, 425]].map(p => P(p[0], p[1]));
    const botPts = [[745, 528], [925, 525], [930, 690], [745, 715], [635, 858], [305, 858], [285, 805], [425, 655], [725, 652]].map(p => P(p[0], p[1]));
    function slab(pts) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(pts, 0.14), { depth: 0.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.13, bevelSegments: 10, curveSegments: 10 }), glossy(0xff8a14, 0xff5a00));
        body.geometry.translate(0, 0, -0.25);
        g.add(body);
        // لوح داخلي أفتح يعطي إحساس الزجاج المزدوج
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const inner = pts.map(p => [cx + (p[0] - cx) * 0.84, cy + (p[1] - cy) * 0.84]);
        const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(inner, 0.1), { depth: 0.02, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), glossy(0xffa733, 0xff7a10));
        plate.position.z = 0.385;
        g.add(plate);
        return g;
    }
    model.add(slab(topPts), slab(botPts));

    // ----- الوجه -----
    const FZ = 0.45;
    const eyes = [];
    function eye(x, y) {
        const [ex, ey] = P(x, y);
        const w = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), white); w.scale.set(0.19, 0.245, 0.09); w.position.set(ex, ey, FZ + 0.03);
        const pu = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), dark); pu.scale.set(0.125, 0.17, 0.05); pu.position.set(ex + 0.01, ey - 0.015, FZ + 0.1);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), white); hl.position.set(ex - 0.03, ey + 0.06, FZ + 0.15);
        // نظارة مستديرة
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.04, 14, 48), dark); ring.position.set(ex, ey + 0.015, FZ + 0.1);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
        lens.position.set(ex, ey + 0.015, FZ + 0.17);
        const eg = new THREE.Group(); eg.position.y = ey; [w, pu, hl].forEach(m => { m.position.y -= ey; eg.add(m); });
        eyes.push(eg); model.add(eg, ring, lens);
        return [ex, ey + 0.015];
    }
    const L = eye(637, 407), R = eye(790, 387);
    const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.032, 10, 20, Math.PI), dark);
    bridge.position.set((L[0] + R[0]) / 2, (L[1] + R[1]) / 2 + 0.07, FZ + 0.1);
    model.add(bridge);
    [[L[0] - 0.265, L[1] + 0.03, 1], [R[0] + 0.265, R[1] + 0.03, -1]].forEach(([x, y, d]) => {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), dark);
        t.rotation.z = Math.PI / 2; t.position.set(x - d * 0.09, y, FZ + 0.1);
        model.add(t);
    });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 10, 24, Math.PI), dark);
    const sp = P(716, 447); smile.rotation.z = Math.PI; smile.position.set(sp[0], sp[1] + 0.07, FZ + 0.06);
    model.add(smile);

    // ----- الأطراف -----
    function limb(pts3, r) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3), 28, r, 12, false), orange); }
    function blob(x, y, z, sx, sy, sz) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), orange); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; }
    function arm(shoulder, curve, hand) {
        const pv = P(shoulder[0], shoulder[1]);
        const g = new THREE.Group(); g.position.set(pv[0], pv[1], 0);
        const rel = (x, y) => { const p = P(x, y); return new THREE.Vector3(p[0] - pv[0], p[1] - pv[1], 0.02); };
        g.add(limb(curve.map(c => rel(c[0], c[1])), 0.05));
        hand.forEach(h => { const p = rel(h[0], h[1]); g.add(blob(p.x, p.y, 0.02, h[2], h[3], h[2])); });
        model.add(g);
        return g;
    }
    // الذراع اليسرى (تلوّح)
    const armL = arm([395, 600], [[405, 598], [335, 600], [285, 572], [262, 520]],
        [[250, 505, 0.1, 0.1], [215, 478, 0.058, 0.085], [240, 456, 0.058, 0.09], [280, 472, 0.058, 0.085]]);
    // الذراع اليمنى (مرتخية)
    const armR = arm([925, 612], [[915, 612], [985, 640], [1012, 692], [1028, 735]],
        [[1030, 748, 0.1, 0.1], [1008, 768, 0.055, 0.07], [1032, 778, 0.055, 0.07], [1056, 755, 0.055, 0.07]]);
    // الساقان والقدمان
    [[[548, 830], [546, 900], [556, 975]], [[655, 830], [672, 900], [700, 965]]].forEach(c => {
        model.add(limb(c.map(p => { const q = P(p[0], p[1]); return new THREE.Vector3(q[0], q[1], 0.02); }), 0.05));
    });
    [[520, 1005, 0.28, 0.115], [745, 1003, 0.28, 0.115]].forEach(f => { const q = P(f[0], f[1]); model.add(blob(q[0], q[1], 0.06, f[2], f[3], 0.17)); });


    // ----- طاولة الحكم ثلاثية الأبعاد (الحكم يقف خلفها) -----
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a1f0d, roughness: 0.35, metalness: 0.25 });
    const woodTop = new THREE.MeshStandardMaterial({ color: 0x7a3816, roughness: 0.25, metalness: 0.3 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc233, roughness: 0.22, metalness: 0.85, emissive: 0x5a3500 });
    const desk = new THREE.Group(); sc.add(desk);
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); desk.add(b); return b; };
    // سطح الطاولة عند y = -0.25 وأرضيتها عند أقدام الشخصية، وكلها أمام الجسم
    box(3.75, 1.29, 0.62, wood, 0.15, -0.975, 0.82);
    box(4.05, 0.14, 0.78, woodTop, 0.15, -0.32, 0.82);
    box(3.95, 0.1, 0.72, woodTop, 0.15, -1.61, 0.82);
    box(4.07, 0.035, 0.8, gold, 0.15, -0.4, 0.82);
    [-1.67, 1.97].forEach(x => box(0.11, 1.17, 0.08, gold, x, -0.975, 1.14));
    // لوحة الاسم
    const pc = document.createElement('canvas'); pc.width = 512; pc.height = 150;
    const pctx = pc.getContext('2d');
    const plateTex = new THREE.CanvasTexture(pc);
    function drawPlate() {
        pctx.fillStyle = '#120806'; pctx.fillRect(0, 0, 512, 150);
        pctx.strokeStyle = '#ffb703'; pctx.lineWidth = 6; pctx.strokeRect(8, 8, 496, 134);
        pctx.textAlign = 'center'; pctx.textBaseline = 'middle';
        pctx.fillStyle = '#ffffff'; pctx.font = 'bold 66px Cairo, sans-serif'; pctx.fillText('الحكم', 256, 55);
        pctx.fillStyle = '#ffb703'; pctx.font = 'bold 30px Orbitron, Cairo, sans-serif';
        if ('letterSpacing' in pctx) pctx.letterSpacing = '6px';
        pctx.fillText('JUDGE', 256, 112);
        plateTex.needsUpdate = true;
    }
    drawPlate();
    if (document.fonts) document.fonts.load('bold 40px Cairo').then(drawPlate).catch(() => {});
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.56), new THREE.MeshBasicMaterial({ map: plateTex }));
    plate.position.set(0.15, -0.99, 1.14); desk.add(plate);
    // قاعدة الطرق على الطاولة
    const blk = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.07, 28), wood); blk.position.set(1.14, -0.215, 0.75); desk.add(blk);
    // ومضة تظهر لحظة الضربة
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false });
    const flash = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 40), flashMat);
    flash.rotation.x = Math.PI / 2; flash.position.set(1.14, -0.19, 0.75); desk.add(flash);

    // ذراع الحكم: تمتد من الكتف إلى الأمام فوق الطاولة وتمسك المطرقة
    const SH = P(925, 612), HAND = new THREE.Vector3(0.45, -0.14, 0.9);
    const judgeArm = new THREE.Group(); sc.add(judgeArm);
    judgeArm.add(limb([new THREE.Vector3(-0.05, 0, 0), new THREE.Vector3(0.42, -0.14, 0.2), new THREE.Vector3(0.55, -0.2, 0.62), HAND], 0.06));
    const wrist = new THREE.Group(); wrist.position.copy(HAND); judgeArm.add(wrist);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x9a5526, roughness: 0.4 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x6b2f12, roughness: 0.3, metalness: 0.2 });
    const cyl = (r, h, m, x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); c.position.x = x; wrist.add(c); return c; };
    cyl(0.038, 0.72, handleMat, -0.22).rotation.z = Math.PI / 2;
    cyl(0.13, 0.36, headMat, -0.55);
    [-0.12, 0.12].forEach(y => { cyl(0.138, 0.045, gold, -0.55).position.y = y; });
    // قبضة اليد حول المقبض
    wrist.add(blob(0, 0, 0, 0.11, 0.11, 0.11));
    [-0.07, 0.01, 0.09].forEach(x => wrist.add(blob(x, -0.035, 0.07, 0.042, 0.075, 0.055)));

    // مسار الضربتين: [الزمن بالثواني، مقدار رفع المطرقة]  (0 = ملامسة القاعدة)
    const REST = 0.22, HITS = [0.3, 0.65];
    const KEYS = [[0, REST], [0.22, 1], [0.3, 0], [0.52, 0.85], [0.65, 0], [0.95, REST]];
    function raiseAt(t) {
        for (let i = 1; i < KEYS.length; i++) {
            const [t1, v1] = KEYS[i], [t0_, v0] = KEYS[i - 1];
            if (t <= t1) { const k = (t - t0_) / (t1 - t0_); return v0 + (v1 - v0) * (v1 === 0 ? k * k * k : k * (2 - k)); }
        }
        return REST;
    }

    // ----- الحركة -----
    // ظل أرضي يثبت الوقفة
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), shadowMat);
    shadow.rotation.x = -Math.PI / 2; shadow.scale.y = 0.45; sc.add(shadow);
    // انعكاسات استوديو على الزجاج
    const env = new THREE.Scene(); env.background = new THREE.Color(0x2a0d04);
    [[0xffffff, 0, 6, 3], [0xffb703, -6, 1, 2], [0xff4d1a, 6, 0, -1]].forEach(([col, x, y, z]) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), new THREE.MeshBasicMaterial({ color: col }));
        p.position.set(x, y, z); env.add(p);
    });
    sc.environment = new THREE.PMREMGenerator(rdr).fromScene(env, 0.04).texture;

    let state = 'idle', t0 = 0, born = performance.now() / 1000, px = 0, wasStart = true;
    function play(name) { state = name; t0 = performance.now() / 1000; }
    window.addEventListener('pointermove', e => { px = e.clientX / window.innerWidth - 0.5; });
    const ease = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

    let cw = 0, ch = 0, mode = '';
    function frame(now) {
        requestAnimationFrame(frame);
        const s = document.querySelector('.floating-char'), h = document.getElementById('host-img');
        const isStart = !!(s && s.getClientRects().length);
        const el_ = isStart ? s : (h && h.getClientRects().length ? h : null);
        if (!el_) { canvas.style.display = 'none'; return; }
        const rc = el_.getBoundingClientRect();
        Object.assign(canvas.style, { display: 'block', left: rc.left + 'px', top: rc.top + 'px', width: rc.width + 'px', height: rc.height + 'px' });
        const w = Math.round(rc.width), hh = Math.round(rc.height), m = isStart ? 'start' : 'judge';
        if (w !== cw || hh !== ch || m !== mode) {
            cw = w; ch = hh; mode = m; rdr.setSize(w, hh, false);
            cam.aspect = w / hh;
            const visH = isStart ? Math.max(4.3, 4.1 / cam.aspect) : Math.max(4.5, 5.2 / cam.aspect);
            const d = (visH / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
            cam.position.set(0, d * 0.14, d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
        }
        desk.visible = judgeArm.visible = !isStart;
        armR.visible = isStart; // أثناء اللعب تحل محلها ذراع المطرقة
        if (wasStart && !isStart) born = now / 1000;
        wasStart = isStart;
        const t = now / 1000, el = t - t0, age = t - born;
        let x = 0, sway = isStart ? Math.sin(t * 0.8) * 0.3 + px * 0.5 : Math.sin(t * 0.7) * 0.05 + px * 0.1;
        let bob = Math.sin(t * 2) * 0.03, tilt = 0, lean = 0, lArm = Math.sin(t * 2) * 0.06, rArm = Math.sin(t * 2 + 1) * 0.06;
        if (isStart) {
            const ph = t % 6;
            if (ph < 3.6) { lArm = -0.45 + 0.38 * Math.sin(t * 9); tilt = Math.sin(t * 4.5) * 0.035; }   // تلويح ترحيبي
            else if (ph < 4.8) { lean = Math.sin((ph - 3.6) / 1.2 * Math.PI) * 0.3; }                  // انحناءة
            else { const k = (ph - 4.8) / 1.2; bob += Math.abs(Math.sin(k * Math.PI * 2)) * 0.2; rArm = 2.1 * Math.sin(k * Math.PI); lArm = -2.1 * Math.sin(k * Math.PI) * 0.4; }
        }
        if (age < 1.3) { const k = ease(age / 1.3); if (isStart) sway += (1 - k) * Math.PI * 2; bob += Math.sin(k * Math.PI) * (isStart ? 0.5 : 0.2); }
        const striking = !isStart && state !== 'idle';
        if (striking) {
            if (el < 0.95) { bob = 0; sway = 0; tilt = 0; lArm = 0; }
            else if (state === 'celebrate' && el < 1.9) { const k = (el - 0.95) / 0.95; bob = Math.abs(Math.sin(k * Math.PI * 2)) * 0.22; lArm = -0.5 + 0.4 * Math.sin(el * 20); }
            else if (state === 'fail' && el < 1.9) { const k = 1 - (el - 0.95) / 0.95; sway = Math.sin(el * 14) * 0.12 * k; tilt = Math.sin(el * 14) * 0.07 * k; }
        }
        model.position.set(x, bob, isStart ? 0 : -0.15); model.rotation.set(lean, sway, tilt);
        armL.rotation.z = lArm; armR.rotation.z = rArm;
        const blink = (t % 3.4) < 0.13 ? 0.12 : 1; eyes.forEach(g => g.scale.y = blink);
        shadow.position.set(x, -1.66 + 0.012, isStart ? 0.05 : 0.82);
        shadow.scale.set(isStart ? 1 - bob * 0.5 : 1.8, isStart ? 0.45 * (1 - bob * 0.5) : 0.55, 1);
        const raise = striking ? raiseAt(el) : REST + Math.sin(t * 2) * 0.03;
        judgeArm.position.set(SH[0], SH[1] + bob, -0.15);
        judgeArm.rotation.x = -0.45 * raise;
        wrist.rotation.z = -1.15 * raise;
        // ارتجاج الطاولة والومضة عند كل ضربة
        const since = striking ? Math.min(...HITS.map(h => el >= h ? el - h : 9)) : 9;
        const k = Math.max(0, 1 - since / 0.2);
        desk.position.y = -Math.sin(k * Math.PI) * 0.025;
        flashMat.opacity = k; flash.scale.setScalar(1 + (1 - k) * 0.9);
        rdr.render(sc, cam);
    }
    requestAnimationFrame(frame);
    return { play };
})();
