// Keepr site: the nav, text that sharpens into view, and the iPhone source.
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
