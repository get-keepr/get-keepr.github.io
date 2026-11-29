// Keepr site: the nav, sections easing in, the encryption demo and the iPhone source.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // nav gets a backdrop once you scroll
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  // text comes into focus as it reaches the screen
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  // the message on its way: readable on your phone, scrambled in between,
  // readable again on theirs
  const cipher = $('.cipher');
  if (cipher && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const out = $('.cipher-text', cipher), theirs = $('.bubble.theirs', cipher);
    const plain = out.textContent, hex = '0123456789abcdef';
    const noise = () => Array.from({ length: plain.length + 9 }, (_, i) => (i % 5 === 4 ? ' ' : hex[(Math.random() * 16) | 0])).join('');
    let timer = 0, running = false;
    const cycle = () => {
      theirs.classList.add('wait');
      out.textContent = plain;
      let n = 0;
      timer = setInterval(() => {
        n++;
        if (n < 26) { out.textContent = noise(); }
        else if (n === 26) { out.textContent = plain; theirs.classList.remove('wait'); }
        else if (n > 46) { clearInterval(timer); if (running) timer = setTimeout(cycle, 600); }
      }, 90);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; cycle(); }
      else if (!e.isIntersecting) { running = false; clearInterval(timer); clearTimeout(timer); }
    }).observe(cipher);
  }

  // iPhone: copy the source link, and point "Download IPA" at the newest build
  const SOURCE = 'https://raw.githubusercontent.com/blackshadowde/Keepr/Vibe/altstore.json';
  const copyBtn = $('#copy-source');
  copyBtn?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(SOURCE); copyBtn.textContent = 'Copied'; }
    catch { window.prompt('Copy this link', SOURCE); }
    setTimeout(() => (copyBtn.textContent = 'Copy source link'), 2000);
  });
  fetch(SOURCE).then((r) => r.json()).then((j) => {
    const v = j.apps?.[0]?.versions?.[0];
    if (v?.downloadURL) { const a = $('#ipa'); a.href = v.downloadURL; a.textContent = 'IPA ' + v.version; }
  }).catch(() => {});
})();
