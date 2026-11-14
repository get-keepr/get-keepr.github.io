// Mochi, the typing buddy from the app, as a guide to this page. It sits in
// the corner, follows your pointer with its eyes, says a line about the part
// of the page you reach, and can walk you through the whole page. Like in the
// app it dozes when nothing happens, is tired late in the evening and asleep
// after midnight until you pet it. Nothing it sees leaves the page.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem('mochi.' + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('mochi.' + k, v); } catch {} },
  };

  // what Mochi says on each part of the page, in tour order
  const STOPS = [
    { id: 'top', mood: 'happy', say: "Hi, I'm Mochi! In Keepr I sit just above your text box. Want me to show you around?" },
    { id: 'strict', mood: 'idle', look: -1, say: 'Every message gets its own fresh key. If one key ever leaks, it opens one message, not weeks of chat.' },
    { id: 'verified', mood: 'happy', say: 'Every release is built in public and scanned by dozens of antivirus engines. I watch the numbers too.' },
    { id: 'privacy', mood: 'idle', prop: 'shield', say: "See the bubble inside the cube? That's your chat. No phone number, no ads, no analytics get in." },
    { id: 'tour', mood: 'love', say: 'Screens from the latest build. That little blob above the text box in the first one? Me!' },
    { id: 'features', mood: 'puzzled', say: 'Polls, places, locked chats, send later… In the app, hold me and I can schedule a message for you.' },
    { id: 'download', mood: 'love', say: "Pick your phone. I'll be waiting in your chats. I even hop when you hit send." },
    { id: 'support', mood: 'happy', say: 'No ads and no investors here. A little support keeps Keepr going.' },
    { id: 'close', mood: 'giggle', say: 'Your chats, kept. See you inside!' },
  ];

  const root = document.createElement('div');
  root.className = 'mochi';
  root.innerHTML = `
    <div class="mochi-say" role="status" aria-live="polite" hidden>
      <p class="mochi-text"></p>
      <div class="mochi-acts"></div>
      <button class="mochi-x" type="button" aria-label="Close">×</button>
    </div>
    <button class="mochi-body" type="button" aria-label="Mochi, your guide. Tap for a tour of the page">
      <canvas width="120" height="120" aria-hidden="true"></canvas>
    </button>`;
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'mochi-back';
  back.textContent = 'Bring Mochi back';

  function mount() {
    document.body.appendChild(root);
    document.querySelector('.foot-row nav')?.appendChild(back);
    if (store.get('hidden') === '1') { root.hidden = true; back.hidden = false; }
    else back.hidden = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  const say = root.querySelector('.mochi-say');
  const text = root.querySelector('.mochi-text');
  const acts = root.querySelector('.mochi-acts');
  const body = root.querySelector('.mochi-body');
  const cv = root.querySelector('canvas');
  const cx = cv.getContext('2d');

  // ---- state
  const st = {
    mood: 'idle', base: 'idle', prop: null,
    gaze: 0, gazeT: 0, blink: 0, nextBlink: 1.5,
    hop: 0, wiggle: 0, moodUntil: 0,
    last: performance.now() / 1000, lastActive: performance.now() / 1000,
    asleep: false, quiet: store.get('quiet') === '1',
    touring: -1, seen: new Set(), sayTimer: 0, jumpUntil: 0,
  };
  const now = () => performance.now() / 1000;
  const hour = () => new Date().getHours();
  // after midnight it sleeps until petted; from 10 pm it's tired
  if (hour() < 6) st.asleep = true;

  function flash(mood, secs = 1.6) { st.mood = mood; st.moodUntil = now() + secs; }
  function hop() { if (!reduce) st.hop = 1; }

  // ---- speech
  function speak(msg, buttons = [], { stay = false } = {}) {
    clearTimeout(st.sayTimer);
    text.textContent = msg;
    acts.innerHTML = '';
    buttons.forEach(([label, fn, primary]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn tiny' + (primary ? ' primary' : '');
      b.textContent = label;
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      acts.appendChild(b);
    });
    acts.hidden = !buttons.length;
    say.hidden = false;
    requestAnimationFrame(() => say.classList.add('on'));
    if (!stay && !buttons.length) st.sayTimer = setTimeout(hush, 6500);
  }
  function hush() {
    clearTimeout(st.sayTimer);
    say.classList.remove('on');
    setTimeout(() => { if (!say.classList.contains('on')) say.hidden = true; }, 250);
  }

  // ---- the tour
  function goTo(i) {
    st.touring = i;
    st.jumpUntil = now() + 1.4;
    const s = STOPS[i];
    const el = document.getElementById(s.id);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: s.id === 'privacy' ? 'start' : 'center' });
    st.base = s.mood; st.prop = s.prop || null; hop();
    const btns = [];
    if (i > 0) btns.push(['Back', () => goTo(i - 1)]);
    if (i < STOPS.length - 1) btns.push(['Next', () => goTo(i + 1), true]);
    else btns.push(['Get Keepr', () => { endTour(); document.getElementById('download')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }, true]);
    btns.push(['End', endTour]);
    const msg = i === 0 ? "Let's go! I'll take you through the page. Use Next and Back, or just scroll." : s.say;
    speak(msg + `  (${i + 1}/${STOPS.length})`, btns, { stay: true });
  }
  function endTour() {
    st.touring = -1; st.base = 'idle'; st.prop = null;
    flash('happy', 1.2); hop();
    speak('Tap me any time for the tour again.');
  }
  function offerTour() {
    speak(STOPS[0].say, [
      ['Show me around', () => { st.quiet = false; store.set('quiet', '0'); goTo(0); }, true],
      ['Later', () => { st.quiet = true; store.set('quiet', '1'); flash('happy', 1); hush(); }],
    ], { stay: true });
  }

  // ---- reacting to the page
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = STOPS.findIndex((s) => s.id === e.target.id);
      if (i < 0) return;
      if (st.touring >= 0) {
        // scrolling by hand during the tour moves the tour along
        if (i !== st.touring && now() > st.jumpUntil) goTo(i);
        return;
      }
      st.base = STOPS[i].mood === 'love' ? 'love' : 'idle';
      st.prop = STOPS[i].prop || null;
      if (i === 0 || st.quiet || st.asleep || st.seen.has(i) || root.hidden) return;
      st.seen.add(i);
      flash(STOPS[i].mood, 2); hop();
      speak(STOPS[i].say);
    });
  }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
  function watch() { STOPS.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  // eyes follow the pointer
  let px = innerWidth / 2, py = innerHeight / 2;
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; awake(); }, { passive: true });
  addEventListener('scroll', awake, { passive: true });
  addEventListener('keydown', awake);
  function awake() {
    st.lastActive = now();
    if (st.mood === 'sleepy' && !st.asleep) st.mood = st.base;
  }
  // heart eyes over the download buttons, a smile over other buttons
  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest?.('a,button');
    if (!a || root.contains(a) || st.asleep) return;
    if (a.closest('#download') || /get keepr|download/i.test(a.textContent)) flash('love', 1.4);
    else if (a.classList.contains('btn')) flash('happy', 1);
  });

  // tap: wake, giggle, offer the tour. Double tap: tickle
  let taps = 0, tapTimer = 0;
  body.addEventListener('click', () => {
    taps++;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      if (st.asleep) {
        st.asleep = false; st.lastActive = now();
        flash('happy', 1.5); hop();
        speak(hour() < 6 ? "Mm? Oh, hi! It's late, but I'm up. Want the tour?" : 'Hi again!', [['Show me around', () => goTo(0), true], ['Later', hush]], { stay: true });
      } else if (taps > 1) {
        flash('giggle', 1.6); st.wiggle = 1; hop();
        speak('Hehe, that tickles!');
      } else if (st.touring >= 0) {
        flash('giggle', 1); hop();
      } else {
        flash('giggle', 1.2); hop();
        offerTour();
      }
      taps = 0;
    }, 260);
  });
  root.querySelector('.mochi-x').addEventListener('click', () => {
    if (st.touring >= 0) { endTour(); return; }
    hush();
    speak('Want me to go away?', [
      ['Hide Mochi', () => { root.hidden = true; back.hidden = false; store.set('hidden', '1'); hush(); }],
      ['Stay', () => { flash('love', 1.2); hush(); }, true],
    ], { stay: true });
  });
  back.addEventListener('click', () => {
    root.hidden = false; back.hidden = true; store.set('hidden', '0');
    flash('love', 1.5); hop(); speak('Missed me?');
  });

  // say hello once, a moment after the page opens
  setTimeout(() => {
    if (root.hidden || st.touring >= 0) return;
    if (st.asleep) speak('Zzz… Mochi is asleep. Pet me to wake me.');
    else if (!st.quiet || store.get('met') !== '1') offerTour();
    store.set('met', '1');
  }, 2600);

  // ---- drawing (the same blob as in the app)
  const COLOR = [185, 178, 255];
  const mix = (c, d, k) => `rgb(${c.map((v, i) => Math.round(v + (d[i] - v) * k)).join(',')})`;
  const light = mix(COLOR, [255, 255, 255], .55), mid = mix(COLOR, [255, 255, 255], .2), base = mix(COLOR, COLOR, 0);
  const ink = mix(COLOR, [0, 0, 0], .78);
  const lid = mix(COLOR, [255, 255, 255], .28);

  const hasRR = typeof cx.roundRect === 'function';
  function rr(x, y, w, h, r) { cx.beginPath(); if (hasRR) cx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else cx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); }
  function draw(t) {
    const S = cv.width;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, S, S);
    const breathe = reduce ? 0 : Math.sin(t * 2.2) * (st.mood === 'sleepy' || st.asleep ? .035 : .02);
    const hopY = Math.sin(st.hop * Math.PI) * 14;
    const wig = st.wiggle ? Math.sin(t * 40) * 4 * st.wiggle : 0;
    const w = S / 1.45, h = w * .86;
    const ox = (S - w) / 2 + wig, oy = S - h - 10 - hopY;
    cx.translate(ox + w / 2, oy + h);
    cx.scale(1 + breathe * .6, 1 - breathe);
    cx.translate(-w / 2, -h);

    // shadow
    cx.save();
    cx.translate(0, hopY);
    cx.fillStyle = 'rgba(0,0,0,.35)';
    cx.filter = 'blur(3px)';
    cx.beginPath(); cx.ellipse(w / 2, h + 4, w * .4 * (1 - hopY / 40), 4, 0, 0, Math.PI * 2); cx.fill();
    cx.filter = 'none';
    cx.restore();

    // body
    const g = cx.createRadialGradient(w * .35, h * .28, 0, w * .35, h * .28, w);
    g.addColorStop(0, light); g.addColorStop(.4, mid); g.addColorStop(1, base);
    cx.fillStyle = g;
    cx.beginPath();
    if (hasRR) cx.roundRect(0, 0, w, h, [{ x: w * .46, y: h * .55 }, { x: w * .46, y: h * .55 }, { x: w * .4, y: h * .45 }, { x: w * .4, y: h * .45 }]);
    else cx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7);
    cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.35)';
    cx.beginPath(); cx.ellipse(w * .34, h * .15, w * .14, h * .07, 0, 0, Math.PI * 2); cx.fill();

    const mood = st.asleep ? 'sleepy' : st.mood;
    const ey = h * .42, exs = [w * .35, w * .65], ew = w * .16, eh = h * .3;
    const lineW = w * .06;
    cx.lineCap = 'round';
    const openEye = (x, sc = 1, look = 0) => {
      const hh = eh * sc * (1 - .9 * st.blink);
      cx.fillStyle = '#fff';
      rr(x - ew * sc / 2, ey - hh / 2, ew * sc, hh, ew); cx.fill();
      if (hh > eh * .3) {
        const p = [x + look * ew * .22, ey + hh * .12];
        cx.fillStyle = ink; cx.beginPath(); cx.arc(p[0], p[1], ew * .32 * sc, 0, 7); cx.fill();
        cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(p[0] + ew * .12, p[1] - ew * .14, ew * .11 * sc, 0, 7); cx.fill();
      }
    };
    const heart = (x, y, s) => {
      cx.fillStyle = '#FF5C8A'; cx.beginPath();
      cx.moveTo(x, y + s * .55);
      cx.bezierCurveTo(x - s, y - s * .05, x - s * .5, y - s * .85, x, y - s * .3);
      cx.bezierCurveTo(x + s * .5, y - s * .85, x + s, y - s * .05, x, y + s * .55);
      cx.fill();
    };
    cx.strokeStyle = '#fff'; cx.lineWidth = lineW;
    const tired = !st.asleep && hour() >= 22 && mood === 'idle';
    switch (mood) {
      case 'happy': case 'giggle':
        exs.forEach((x) => { cx.beginPath(); cx.ellipse(x, ey + eh * .15, ew * .7, eh * .35, 0, Math.PI, 0); cx.stroke(); });
        break;
      case 'love': exs.forEach((x) => heart(x, ey, ew * .95)); break;
      case 'sleepy': exs.forEach((x) => { cx.beginPath(); cx.moveTo(x - ew * .6, ey + eh * .1); cx.lineTo(x + ew * .6, ey + eh * .1); cx.stroke(); }); break;
      case 'puzzled': openEye(exs[0], 1.12, st.gaze); openEye(exs[1], .78, st.gaze); break;
      default:
        exs.forEach((x) => openEye(x, 1, st.gaze));
        if (tired) {
          const droop = .45 + .25 * (.5 + .5 * Math.sin(t * .9));
          exs.forEach((x) => { cx.fillStyle = lid; cx.fillRect(x - ew * .75, ey - eh * .62, ew * 1.5, eh * 1.2 * droop); });
        }
    }
    // cheeks
    cx.fillStyle = `rgba(255,111,145,${mood === 'love' || mood === 'giggle' ? .6 : .4})`;
    [.2, .8].forEach((k) => { cx.beginPath(); cx.ellipse(w * k, h * .63, w * .09, h * .05, 0, 0, 7); cx.fill(); });
    // mouth
    const mx = w * .5, my = h * .66;
    cx.fillStyle = ink; cx.strokeStyle = ink; cx.lineWidth = w * .04;
    if (mood === 'happy' || mood === 'giggle') { cx.beginPath(); cx.ellipse(mx, my, w * .08, h * .07, 0, 0, Math.PI); cx.fill(); }
    else if (mood === 'puzzled') { cx.beginPath(); cx.arc(mx, my, w * .035, 0, 7); cx.fill(); }
    else if (mood === 'sleepy') { cx.beginPath(); cx.ellipse(mx, my, w * .03, h * .03, 0, 0, 7); cx.fill(); }
    else if (tired) { const y = Math.max(0, Math.sin(t * .9 - 1.2)); cx.beginPath(); cx.ellipse(mx, my + h * .02, w * (.035 + .03 * y), h * (.025 + .06 * y), 0, 0, 7); cx.fill(); }
    else { cx.beginPath(); cx.ellipse(mx, my, w * .06, h * .04, 0, .2, Math.PI - .2); cx.stroke(); }

    // holds a shield where the page talks about privacy
    if (st.prop === 'shield' && !st.asleep) {
      const sx = w * .86, sy = h * .58, s = w * .28;
      cx.fillStyle = '#3BCB78';
      cx.beginPath();
      cx.moveTo(sx, sy - s * .55); cx.lineTo(sx + s * .45, sy - s * .38); cx.lineTo(sx + s * .45, sy);
      cx.quadraticCurveTo(sx + s * .4, sy + s * .45, sx, sy + s * .62);
      cx.quadraticCurveTo(sx - s * .4, sy + s * .45, sx - s * .45, sy); cx.lineTo(sx - s * .45, sy - s * .38); cx.closePath(); cx.fill();
      cx.strokeStyle = '#fff'; cx.lineWidth = w * .035;
      cx.beginPath(); cx.moveTo(sx - s * .18, sy + s * .02); cx.lineTo(sx - s * .02, sy + s * .18); cx.lineTo(sx + s * .22, sy - s * .14); cx.stroke();
      cx.fillStyle = lid; cx.beginPath(); cx.ellipse(sx - s * .4, sy + s * .12, w * .07, h * .06, 0, 0, 7); cx.fill();
    }
    // z's drifting up while it sleeps
    if (mood === 'sleepy') {
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.fillStyle = '#EDEDF0';
      const u = S / 84;
      for (let i = 0; i < 3; i++) {
        const k = ((t * .35 + i / 3) % 1);
        cx.globalAlpha = Math.sin(k * Math.PI) * .9;
        cx.font = `600 ${(10 + k * 8) * u}px ui-sans-serif, system-ui, sans-serif`;
        cx.fillText('z', S * .68 + k * 12 * u, S * .4 - k * 26 * u);
      }
      cx.globalAlpha = 1;
    }
  }

  // ---- the loop
  let running = true;
  function frame() {
    if (!running) return;
    const t = now(), dt = Math.min(t - st.last, .1);
    st.last = t;
    if (!root.hidden) {
      // mood
      if (st.moodUntil && t > st.moodUntil) { st.mood = st.base; st.moodUntil = 0; }
      if (!st.moodUntil && st.mood !== 'sleepy') st.mood = st.base;
      // dozes after a quiet minute and a half (sooner late at night)
      const doze = hour() >= 22 ? 30 : 90;
      if (!st.moodUntil && st.touring < 0 && t - st.lastActive > doze) st.mood = 'sleepy';
      if (st.mood === 'sleepy' && t - st.lastActive < 1 && !st.asleep) st.mood = st.base;
      // eyes
      const r = body.getBoundingClientRect();
      st.gazeT = Math.max(-1, Math.min(1, (px - (r.left + r.width / 2)) / (innerWidth * .35)));
      st.gaze += (st.gazeT - st.gaze) * Math.min(1, dt * 6);
      if (!reduce) {
        st.nextBlink -= dt;
        if (st.nextBlink < 0) { st.blink = 1; st.nextBlink = 2.5 + Math.random() * 3.5; }
        st.blink = Math.max(0, st.blink - dt * 7);
      }
      st.hop = Math.max(0, st.hop - dt * 2.6);
      st.wiggle = Math.max(0, st.wiggle - dt * 1.2);
      draw(t);
    }
    requestAnimationFrame(frame);
  }
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = cv.height = Math.round(84 * dpr);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { st.last = now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();
