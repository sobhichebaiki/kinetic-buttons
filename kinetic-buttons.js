/*! Kinetic Buttons v1.0.0 — animated, controllable, zero-dependency buttons. MIT */
const VERSION = '1.0.0';
const DOC = typeof document !== 'undefined';
const CFG = { sound: true, volume: 1, haptics: true, speed: 1, lang: '', theme: '', size: 'md', variant: 'solid', observe: true };
const SIZES = { sm: 46, md: 60, lg: 72 };
const RTL = ['ar', 'he', 'fa', 'ur'];
const TYPES = {};
const INST = new Set();
let KB; // assigned below; declared early so register() can return it

/* ───────────── i18n (add your own: KB.i18n.fr = {...}) ───────────── */
const I18N = {
  en: { download: 'Download', upload: 'Upload', delete: 'Delete', share: 'Share', copy: 'Copy', submit: 'Send', save: 'Save', working: 'Working…', done: 'Done', failed: 'Something went wrong', shareTitle: 'Share this link', shareSub: 'Choose an app, or copy the link directly', copyLink: 'Copy link', moreApps: 'More apps', cancel: 'Cancel', close: 'Close' },
  ar: { download: 'تحميل', upload: 'رفع', delete: 'حذف', share: 'مشاركة', copy: 'نسخ', submit: 'إرسال', save: 'حفظ', working: 'جارٍ التنفيذ…', done: 'تم', failed: 'حدث خطأ ما', shareTitle: 'مشاركة الرابط', shareSub: 'اختر تطبيقاً أو انسخ الرابط مباشرة', copyLink: 'نسخ الرابط', moreApps: 'المزيد من التطبيقات', cancel: 'إلغاء', close: 'إغلاق' }
};
const lang = () => (CFG.lang || (DOC && document.documentElement.lang) || 'en').slice(0, 2).toLowerCase();
const T = k => (I18N[lang()] || I18N.en)[k] ?? I18N.en[k] ?? k;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RM = () => DOC && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────────── Themes: one base color → light/dark tones are derived ───────────── */
const THEMES = {
  emerald: { color: '#16ad68', a: '#39d98a', c: '#087443' },
  ocean: '#2f7bff',
  violet: '#7c4dff',
  crimson: { color: '#86182f', a: '#b3243f', c: '#4d0c1a' },
  sunset: '#ff6a3d',
  graphite: { color: '#2d2c38', a: '#4a4958', c: '#15141c', ring: '#d9d8e3' },
  snow: { color: '#e9edf2', fg: '#1d1e26', a: '#ffffff', c: '#cdd3dd', ring: '#2d2c38' }
};
const themeCSS = (n, v) => {
  const o = typeof v === 'string' ? { color: v } : v;
  return ':where(.kb[data-kb-theme="' + n + '"]){--kb-color:' + o.color + (o.fg ? ';--kb-fg:' + o.fg : '') + (o.a ? ';--kb-a:' + o.a : '') + (o.c ? ';--kb-c:' + o.c : '') + (o.ring ? ';--kb-ring:' + o.ring : '') + '}';
};

/* ───────────── Sound (Web Audio, synthesized — no files) + haptics ───────────── */
let AC;
const ctx = () => {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  AC = AC || new C();
  if (AC.state === 'suspended') AC.resume();
  return AC;
};
const tone = (f1, f2, d = .16, v = .025, delay = 0, type = 'sine') => {
  try {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(Math.max(1, f1), t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * CFG.volume), t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) { /* audio is optional */ }
};
const noise = (d = .16, v = .03, f = 1000, delay = 0) => {
  try {
    const a = ctx(); if (!a) return;
    const n = Math.max(1, Math.floor(a.sampleRate * d)), buf = a.createBuffer(1, n, a.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + delay;
    s.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = f;
    g.gain.setValueAtTime(Math.max(.0002, v * CFG.volume), t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(lp); lp.connect(g); g.connect(a.destination); s.start(t);
  } catch (e) { /* audio is optional */ }
};
const makeSfx = b => {
  const on = () => CFG.sound && b.o.sound !== false;
  const Tn = (...a) => on() && tone(...a), N = (...a) => on() && noise(...a);
  return {
    start: () => Tn(420, 590, .16, .025),
    tick: () => Tn(390, 520, .09, .012),
    spin: () => Tn(520, 760, .24, .03),
    done: () => { Tn(620, 900, .17, .035); Tn(850, 1120, .19, .025, .09); },
    fail: () => { Tn(300, 150, .28, .05, 0, 'triangle'); Tn(240, 120, .28, .04, .12, 'triangle'); },
    morph: () => Tn(310, 760, .34, .045),
    lidOpen: () => { Tn(190, 330, .22, .055, 0, 'triangle'); N(.22, .025, 850); },
    letter: i => { Tn(620 - i * 32, 210, .16, .045); N(.09, .018, 1400, .025); },
    fill: () => { Tn(260, 390, .32, .035); N(.28, .025, 700); },
    lidClose: () => { Tn(360, 115, .19, .075, 0, 'triangle'); N(.11, .045, 500, .08); }
  };
};

/* ───────────── Helpers ───────────── */
const fromData = d => {
  const o = {};
  for (const k in d) {
    if (k === 'kb' || k === 'kbState' || k.slice(0, 2) !== 'kb' || k.length < 3) continue;
    const n = k[2].toLowerCase() + k.slice(3); let v = d[k];
    o[n] = v === 'true' ? true : (v === 'false' || v === 'off') ? false : (v !== '' && !isNaN(v)) ? +v : v;
  }
  return o;
};
const saveBlob = (blob, name) => link(URL.createObjectURL(blob), name);
const link = (href, name) => { const a = document.createElement('a'); a.href = href; a.download = name || ''; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
const copyText = async txt => {
  if (navigator.clipboard && window.isSecureContext) { try { return await navigator.clipboard.writeText(txt); } catch (e) { /* fall through */ } }
  const f = document.createElement('textarea'); f.value = txt; f.setAttribute('readonly', ''); f.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(f); f.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} f.remove();
  if (!ok) throw new Error('copy failed');
};
const RING = '<span class="kb-ring" aria-hidden="true"><svg viewBox="0 0 78 78"><circle class="tr" cx="39" cy="39" r="34"/><circle class="pg" cx="39" cy="39" r="34"/></svg></span><span class="kb-pct" aria-hidden="true">0%</span><svg class="kb-mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M5.5 16.5 12.5 23 26.5 8.5"/></svg><span class="kb-sr" role="status" aria-live="polite"></span>';
const CIRC = 2 * Math.PI * 34;

/* ───────────── The button engine ───────────── */
class Btn {
  constructor(el, opts = {}) {
    if (el.kb) { el.kb.set(opts); return el.kb; }
    this.el = el; el.kb = this;
    const type = opts.type || el.dataset.kb || 'download';
    this.type = TYPES[type] ? type : 'download'; this.def = TYPES[this.type];
    this.o = Object.assign({}, this.def.defaults, fromData(el.dataset), opts);
    if (this.o.label == null) { const x = el.textContent.trim(); if (x) this.o.label = x; }
    if (el.tagName === 'BUTTON') el.type = 'button';
    el.classList.add('kb', 'kb-t-' + this.type);
    this.busy = false; this.sp = 1;
    this.wait = ms => new Promise(r => setTimeout(r, ms / this.sp));
    this.sfx = makeSfx(this);
    this.render();
    this._click = e => (this.def.click ? this.def.click(this, e) : this.run());
    el.addEventListener('click', this._click);
    INST.add(this);
    if (DOC && document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.fit());
  }
  render() {
    const o = this.o, d = this.def, el = this.el;
    const label = o.label != null ? String(o.label) : T(d.label || this.type);
    const icon = (o.icon === 'none' || o.icon === false) ? '' : '<span class="kb-icon" aria-hidden="true"><svg viewBox="0 0 ' + (d.vb || 26) + ' ' + (d.vb || 26) + '">' + d.icon + '</svg></span>';
    el.innerHTML = (d.build ? d.build(this, label) : icon + '<span class="kb-label">' + esc(label) + '</span>') + RING;
    this.pg = el.querySelector('.pg'); this.pct = el.querySelector('.kb-pct'); this.mark = el.querySelector('.kb-mark path'); this.sr = el.querySelector('.kb-sr');
    if (d.aria) el.setAttribute('aria-label', label);
    this.draw(0); this.apply();
  }
  apply() {
    const o = this.o, el = this.el, S = el.style;
    const set = (k, v) => { if (el.dataset[k] !== v) el.dataset[k] = v; };
    set('kbTheme', o.theme || CFG.theme || this.def.theme || 'emerald');
    set('kbVariant', o.variant || CFG.variant);
    if (o.color) {
      S.setProperty('--kb-color', o.color);
      S.setProperty('--kb-a', 'color-mix(in oklab,var(--kb-color) 80%,#fff)');
      S.setProperty('--kb-c', 'color-mix(in oklab,var(--kb-color) 62%,#000)');
      S.setProperty('--kb-fg', '#fff'); S.removeProperty('--kb-ring'); this._c = 1;
    } else if (this._c) { ['--kb-color', '--kb-a', '--kb-c', '--kb-fg'].forEach(p => S.removeProperty(p)); this._c = 0; }
    const sz = o.size || CFG.size, h = SIZES[sz] || +sz || 60;
    S.setProperty('--kb-h', h + 'px'); S.setProperty('--kb-k', h / 66);
    this.sp = (o.speed || 1) * (CFG.speed || 1) * (RM() ? 2.5 : 1);
    S.setProperty('--kb-t', 1 / this.sp);
    this.fit();
  }
  /* Pin the pill to its exact content width so it can animate smoothly into a circle. */
  fit() {
    const el = this.el; if (el.dataset.kbState || !el.isConnected) return;
    el.classList.add('kb-measure'); el.style.setProperty('--kb-w', 'max-content');
    const w = el.getBoundingClientRect().width;
    el.style.setProperty('--kb-w', w > 8 ? Math.ceil(w) + 'px' : 'auto');
    void el.offsetWidth; el.classList.remove('kb-measure');
  }
  set(n = {}) {
    Object.assign(this.o, n);
    if (!this.busy && ('label' in n || 'icon' in n || 'lang' in n)) this.render(); else this.apply();
    return this;
  }
  draw(v) { this.pg.style.strokeDasharray = CIRC; this.pg.style.strokeDashoffset = CIRC * (1 - v / 100); this.pct.textContent = Math.floor(v) + '%'; }
  setMark(k) { this.mark.setAttribute('d', k === 'x' ? 'M9.5 9.5l13 13M22.5 9.5l-13 13' : 'M5.5 16.5 12.5 23 26.5 8.5'); }
  say(k) { this.sr.textContent = T(k); }
  buzz(p) { if (CFG.haptics && this.o.haptics !== false && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  emit(n, extra) { this.el.dispatchEvent(new CustomEvent('kb:' + n, { bubbles: true, detail: Object.assign({ button: this }, extra) })); }
  report(err, ctl) {
    this._res = !err;
    if (err) { this.emit('error', { error: err, ctl }); this.o.onError && this.o.onError(err, ctl); }
    else { this.emit('done', { ctl }); this.o.onDone && this.o.onDone(ctl); }
  }
  lock(on) {
    const el = this.el;
    if (on) { this._f = DOC && document.activeElement === el; el.disabled = true; el.setAttribute('aria-busy', 'true'); }
    else { el.disabled = false; el.removeAttribute('aria-busy'); if (this._f) el.focus({ preventScroll: true }); }
  }
  /* Run the animation. `task` (optional) is your real work: return a Promise and the button
     follows it; call ctl.progress(0-100) for exact progress; reject to show the error state. */
  async run(extra = {}) {
    if (this.busy) return false;
    this.busy = true; this.fit(); this._tg = 0; this._m = false; this._res = true;
    const ctl = Object.assign({ button: this, progress: v => { this._m = true; this._tg = Math.max(this._tg, Math.min(100, v)); } }, extra);
    const fn = extra.task || this.o.onStart || this.def.task; let p;
    try { const r = fn && fn(ctl, this); p = r && typeof r.then === 'function' ? r : undefined; if (p) p.catch(() => {}); } catch (e) { p = Promise.reject(e); }
    this.lock(true); this.el.dataset.kbState = 'run'; this.say('working'); this.emit('start', { ctl });
    let err;
    try { await (this.def.play ? this.def.play(this, ctl, p) : this.morph(ctl, p)); } catch (e) { err = e; }
    this.busy = false; delete this.el.dataset.kbState; this.lock(false);
    return !err && this._res;
  }
  async morph(ctl, p) {
    const c = this.el.classList, w = this.wait, s = this.sfx;
    s.start(); this.buzz(8); c.add('is-loading'); await w(660);
    c.add('is-circle'); await w(690);
    c.add('is-progress'); await w(180);
    let err; try { await this.track(p, this.o.duration || this.def.duration || 3000); } catch (e) { err = e || new Error('failed'); }
    if (err && err.kbCancel) { this._res = false; c.remove('is-progress', 'is-circle', 'is-loading'); this.draw(0); await w(650); return; }
    await w(180);
    if (!err) {
      c.add('is-spin'); s.spin(); await w(820); c.remove('is-spin');
      this.setMark('check'); c.add('is-success'); s.done(); this.buzz([12, 40, 18]); this.say('done'); this.report(null, ctl); await w(1120);
    } else {
      this.setMark('x'); c.add('is-error'); s.fail(); this.buzz([30, 40, 30]); this.say('failed'); this.report(err, ctl); await w(1500);
    }
    c.remove('is-success', 'is-error', 'is-progress', 'is-circle', 'is-loading');
    this.draw(0); await w(650); this.setMark('check');
  }
  track(p, dur) {
    return new Promise((res, rej) => {
      let shown = 0, bad, done = !p, last = 0; const t0 = performance.now(), sp = this.sp;
      if (p) p.then(() => { done = true; }, e => { bad = e || new Error('failed'); });
      const tick = n => {
        if (bad) return rej(bad);
        const e = (n - t0) * sp; let tg;
        if (!p) { tg = Math.min(100, e / dur * 100); shown = tg; }
        else {
          tg = done ? 100 : Math.min(99, this._m ? this._tg : 92 * (1 - Math.exp(-e / (dur * .55))));
          shown += (tg - shown) * Math.min(1, .14 * sp); if (done && shown > 99.4) shown = 100;
        }
        this.draw(shown);
        for (const m of [25, 50, 75]) if (last < m && shown >= m) this.sfx.tick();
        last = shown; shown >= 100 ? res() : requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  destroy() {
    this.el.removeEventListener('click', this._click); INST.delete(this);
    this.el.classList.remove('kb', 'kb-t-' + this.type); this.el.innerHTML = ''; delete this.el.kb;
  }
}

/* ───────────── Built-in button types ───────────── */
const register = (name, def) => { TYPES[name] = def; return KB; };

register('download', {
  icon: '<path d="M13 3v13m-5-5 5 5 5-5M5 20v2h16v-2"/>', duration: 3400,
  task(ctl, b) {
    const u = b.o.href; if (!u) return;
    return fetch(u).then(async r => {
      if (!r.ok) throw new Error(r.status);
      const L = +r.headers.get('content-length') || 0;
      if (!r.body || !L) return saveBlob(await r.blob(), b.o.filename);
      const rd = r.body.getReader(), parts = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; ctl.progress(n / L * 100); }
      saveBlob(new Blob(parts), b.o.filename);
    }).catch(() => link(u, b.o.filename)); // cross-origin without CORS: fall back to a normal link
  }
});
register('upload', {
  icon: '<path d="M13 16V3m-5 5 5-5 5 5M5 16v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>', duration: 3400,
  click(b) {
    const i = document.createElement('input'); i.type = 'file'; if (b.o.accept) i.accept = b.o.accept; i.multiple = !!b.o.multiple;
    i.onchange = () => { if (i.files && i.files.length) b.run({ files: [...i.files], file: i.files[0] }); };
    i.click();
  }
});
register('share', {
  icon: '<circle cx="6" cy="13" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="19" cy="21" r="3"/><path d="m8.7 11.5 7.6-4.8M8.7 14.5l7.6 4.8"/>', duration: 1100,
  click(b) { b.o.menu === false ? b.run({ task: () => nativeShare(b) }) : openSheet(b); }
});
register('copy', {
  icon: '<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M17 5.5A2.5 2.5 0 0 0 14.5 3H6a3 3 0 0 0-3 3v8.5A2.5 2.5 0 0 0 5.5 17"/>', duration: 900,
  task: (ctl, b) => copyText(textOf(b))
});
register('submit', { icon: '<path d="M22 3 11 14M22 3l-7 19-4-8-8-4z"/>', vb: 24, duration: 1800 });
register('save', { icon: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>', vb: 24, duration: 1500 });

register('delete', {
  theme: 'crimson', label: 'delete', aria: true,
  build(b, label) {
    const ar = /[\u0590-\u08FF]/.test(label), parts = ar ? label.split(/\s+/) : [...label]; // Arabic: split by word so letters stay joined
    return '<span class="kb-bin" aria-hidden="true"><span class="kb-bin-in"></span><svg viewBox="0 0 32 38"><path class="bn-b" d="M7.5 11.5h17l-1.6 22H9.1z"/><path class="bn-o" d="M5.5 9h21M12 5.5h8M13 15v14M19 15v14"/></svg><span class="kb-lid"><svg viewBox="0 0 32 13"><path class="bn-o" d="M5.5 9h21M12 5.5h8M13 9V6M19 9V6"/></svg></span></span>' +
      '<span class="kb-label' + (ar ? ' kb-words' : ' kb-ltr') + '" aria-hidden="true">' + parts.map(c => '<span class="kb-ch">' + (c === ' ' ? '\u00a0' : esc(c)) + '</span>').join('') + '</span>';
  },
  async play(b, ctl, p) {
    const el = b.el, c = el.classList, w = b.wait, s = b.sfx, sp = b.sp, q = x => el.querySelector(x);
    const chars = [...el.querySelectorAll('.kb-ch')], bin = q('.kb-bin'), fill = q('.kb-bin-in');
    let err; if (p) p = p.then(() => 0, e => { err = e || new Error('failed'); });
    c.add('is-open'); s.lidOpen(); await w(520);
    const r = bin.getBoundingClientRect(), mx = r.left + r.width * .52, my = r.top + r.height * .31;
    await Promise.all(chars.map((ch, i) => {          // every letter flies into the bin
      const cr = ch.getBoundingClientRect(), dx = mx - (cr.left + cr.width / 2), dy = my - (cr.top + cr.height / 2);
      const arc = (i % 2 ? 1 : -1) * (18 + i * 2), delay = i * 155 / sp, dur = 650 / sp, odd = i % 2;
      const a = ch.animate([
        { transform: 'translate3d(0,0,0) rotate(0deg) scale(1)', opacity: 1, offset: 0 },
        { transform: 'translate3d(' + (dx * .48 + arc) + 'px,' + (dy * .48 - 28) + 'px,0) rotate(' + (odd ? 32 : -32) + 'deg) scale(.88)', opacity: 1, offset: .58 },
        { transform: 'translate3d(' + dx + 'px,' + (dy + 8) + 'px,0) rotate(' + (odd ? 105 : -105) + 'deg) scale(.08)', opacity: 0, offset: 1 }
      ], { duration: dur, delay, easing: 'cubic-bezier(.35,.02,.65,1)', fill: 'forwards' });
      setTimeout(() => { fill.style.height = Math.min(52, 10 + i * 7.8) + '%'; s.letter(i); }, delay + dur - 90 / sp);
      return a.finished.catch(() => {});
    }));
    fill.style.height = '50%'; c.add('is-filled'); s.fill(); await w(300);
    c.remove('is-open'); s.lidClose(); await w(520);
    const br = el.getBoundingClientRect(), nr = bin.getBoundingClientRect();   // glide the bin to the exact center…
    const mv = bin.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(' + (br.left + br.width / 2 - (nr.left + nr.width / 2)) + 'px,0,0)' }], { duration: 460 / sp, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    await mv.finished; mv.cancel();
    c.add('is-circle'); s.morph(); await w(660);                                // …then collapse into a circle
    c.add('is-spin'); s.spin(); await Promise.all([w(2150), p]); c.remove('is-spin');
    if (!err) { b.setMark('check'); c.add('is-success'); s.done(); b.buzz([12, 40, 18]); b.say('done'); b.report(null, ctl); }
    else { b.setMark('x'); c.add('is-error'); s.fail(); b.buzz([30, 40, 30]); b.say('failed'); b.report(err, ctl); }
    await w(900);
    c.remove('is-success', 'is-error', 'is-circle'); await w(570);
    chars.forEach((ch, i) => {
      ch.getAnimations().forEach(a => a.cancel());
      ch.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320 / sp, delay: i * 35 / sp, fill: 'backwards' });
    });
    fill.style.height = '0'; c.remove('is-filled', 'is-open'); b.setMark('check'); b.draw(0); await w(300);
  }
});

/* ───────────── Share sheet ───────────── */
const SHARE = {
  whatsapp: { label: 'WhatsApp', color: '25D366', slug: 'whatsapp', url: (u, t) => 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + u) },
  telegram: { label: 'Telegram', color: '26A5E4', slug: 'telegram', url: (u, t) => 'https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t) },
  facebook: { label: 'Facebook', color: '0866FF', slug: 'facebook', url: u => 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(u) },
  messenger: { label: 'Messenger', color: '0866FF', slug: 'messenger', url: u => 'https://www.facebook.com/dialog/send?link=' + encodeURIComponent(u) + '&app_id=' + (KB.share.fbAppId || 0) + '&redirect_uri=' + encodeURIComponent(u) },
  x: { label: 'X', color: '111111', slug: 'x', dark: true, url: (u, t) => 'https://twitter.com/intent/tweet?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t) },
  email: { label: 'Email', color: 'EA4335', slug: 'gmail', url: (u, t) => 'mailto:?subject=' + encodeURIComponent(t) + '&body=' + encodeURIComponent(t + ' ' + u) }
};
const textOf = b => {
  if (b.o.copy != null) return String(b.o.copy);
  if (b.o.target) { const n = document.querySelector(b.o.target); if (n) return n.value != null ? n.value : n.textContent; }
  return location.href;
};
const nativeShare = b => {
  const d = { title: b.o.title || document.title, url: b.o.url || location.href };
  if (!navigator.share) return copyText(d.url);
  return navigator.share(d).catch(e => { throw (e && e.name === 'AbortError') ? Object.assign(new Error('cancel'), { kbCancel: true }) : e; });
};
let SHEET;
const closeSheet = () => { if (!SHEET) return; const { el, b, key } = SHEET; document.removeEventListener('keydown', key); el.remove(); SHEET = null; b.el.focus && b.el.focus({ preventScroll: true }); };
function openSheet(b) {
  if (b.busy) return; closeSheet();
  const url = b.o.url || location.href, title = b.o.title || document.title || url, nat = !!navigator.share;
  const el = document.createElement('div'); el.className = 'kb-sheet-bg';
  el.dir = RTL.includes(lang()) ? 'rtl' : (document.dir || 'ltr');
  el.style.setProperty('--kb-color', getComputedStyle(b.el).getPropertyValue('--kb-color') || '#16ad68');
  const keys = Object.keys(SHARE);
  el.innerHTML = '<section class="kb-sheet" role="dialog" aria-modal="true" aria-labelledby="kb-st"><div class="kb-sh-head"><div class="kb-sh-title" id="kb-st">' + esc(T('shareTitle')) + '</div><button class="kb-x" type="button" data-x aria-label="' + esc(T('close')) + '">×</button></div><p class="kb-sh-sub">' + esc(T('shareSub')) + '</p>' +
    '<div class="kb-sh-body"><button class="kb-tile kb-wide kb-copy" type="button" data-t="copy">' + esc(T('copyLink')) + '</button><div class="kb-grid">' +
    keys.map(k => '<button class="kb-tile" type="button" data-t="' + k + '"><img class="kb-logo' + (SHARE[k].dark ? ' kb-inv' : '') + '" src="https://cdn.simpleicons.org/' + SHARE[k].slug + '/' + SHARE[k].color + '" alt="" loading="lazy"><span>' + esc(SHARE[k].label) + '</span></button>').join('') +
    '</div>' + (nat ? '<button class="kb-tile kb-wide" type="button" data-t="more">' + esc(T('moreApps')) + '</button>' : '') + '</div><div class="kb-sh-foot"><button type="button" data-x>' + esc(T('cancel')) + '</button></div></section>';
  el.querySelectorAll('img').forEach((img, i) => { img.onerror = () => { const k = SHARE[keys[i]], s = document.createElement('i'); s.className = 'kb-badge'; s.style.background = '#' + (k.dark ? '444' : k.color); s.textContent = k.label[0]; img.replaceWith(s); }; });
  const key = e => { if (e.key === 'Escape') closeSheet(); };
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'), t = e.target.closest('[data-t]');
    if (e.target === el || x) return closeSheet();
    if (!t) return;
    const id = t.dataset.t; closeSheet();
    if (id === 'copy') b.run({ task: () => copyText(url) });
    else if (id === 'more') b.run({ task: () => nativeShare(b) });
    else b.run({ task: () => { window.open(SHARE[id].url(url, title), '_blank', 'noopener,noreferrer'); } });
  });
  document.addEventListener('keydown', key); document.body.appendChild(el); SHEET = { el, b, key };
  const f = el.querySelector('.kb-copy'); f && f.focus({ preventScroll: true });
}

/* ───────────── Styles ───────────── */
const CSS = `
:where(.kb){--kb-color:#16ad68;--kb-fg:#fff;--kb-h:60px;--kb-k:.909;--kb-t:1;--kb-w:auto;
--kb-a:color-mix(in oklab,var(--kb-color) 80%,#fff);--kb-c:color-mix(in oklab,var(--kb-color) 62%,#000);
--kb-glow:color-mix(in oklab,var(--kb-c) 40%,transparent);--kb-ring:color-mix(in oklab,var(--kb-a) 45%,#fff)}
.kb{position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--kb-h)*.18);box-sizing:border-box;width:var(--kb-w);height:var(--kb-h);padding:0 calc(var(--kb-h)*.38);margin:0;border:0;border-radius:999px;overflow:visible;cursor:pointer;color:var(--kb-fg);font-family:var(--kb-font,inherit);font-size:calc(var(--kb-h)*.335);font-weight:760;line-height:1;letter-spacing:.2px;white-space:nowrap;text-decoration:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;outline:none;
background:linear-gradient(118deg,var(--kb-a) 0%,var(--kb-color) 46%,var(--kb-c) 100%);
box-shadow:inset 0 1.5px 1px #ffffff66,inset 0 -3px 5px color-mix(in oklab,var(--kb-c) 33%,transparent),0 12px 28px var(--kb-glow);
transition:width calc(.66s*var(--kb-t)) cubic-bezier(.22,1,.36,1),height calc(.66s*var(--kb-t)) cubic-bezier(.22,1,.36,1),padding calc(.66s*var(--kb-t)) cubic-bezier(.22,1,.36,1),box-shadow .35s,transform .25s cubic-bezier(.22,1,.36,1),filter .2s,background .25s}
.kb:not(:disabled):not([data-kb-state]):hover{transform:translateY(-1px);filter:brightness(1.05)}
.kb:not(:disabled):active{transform:scale(.97)}
.kb:focus-visible{outline:3px solid color-mix(in oklab,var(--kb-color) 70%,transparent);outline-offset:5px}
.kb:disabled{cursor:default}
.kb-measure,.kb-measure *{transition:none!important}
.kb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.kb-icon{display:grid;place-items:center;flex:none;width:calc(var(--kb-h)*.36);height:calc(var(--kb-h)*.36);transition:opacity .2s,transform .3s}
.kb-icon svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.15;stroke-linecap:round;stroke-linejoin:round}
.kb-label{transition:opacity .2s,transform .28s}
.kb.is-loading .kb-icon,.kb.is-loading .kb-label{opacity:0;transform:scale(.72)}
.kb.is-circle{width:var(--kb-h);padding:0;gap:0}
.kb-ring{position:absolute;inset:-9%;pointer-events:none;opacity:0;transform:scale(.94);transition:opacity .24s,transform .35s cubic-bezier(.2,.8,.2,1)}
.kb-ring svg{display:block;width:100%;height:100%;overflow:visible;transform:rotate(-90deg)}
.kb-ring .tr{fill:none;stroke:color-mix(in oklab,var(--kb-ring) 28%,transparent);stroke-width:3.2}
.kb-ring .pg{fill:none;stroke:var(--kb-ring);stroke-width:4.2;stroke-linecap:round;filter:drop-shadow(0 0 2px #ffffffaa) drop-shadow(0 0 5px var(--kb-glow))}
.kb-pct{position:absolute;inset:0;display:grid;place-items:center;direction:ltr;font-size:calc(var(--kb-h)*.25);font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.4px;text-shadow:0 1px 4px var(--kb-glow);opacity:0;transform:scale(.88);pointer-events:none;transition:opacity .2s,transform .25s cubic-bezier(.2,.8,.2,1)}
.kb.is-progress .kb-ring{opacity:1;transform:scale(1)}
.kb.is-progress .kb-pct{opacity:1;transform:scale(1)}
.kb.is-success .kb-ring,.kb.is-error .kb-ring,.kb.is-success .kb-pct,.kb.is-error .kb-pct{opacity:0;transform:scale(.82);transition:opacity .16s,transform .2s}
.kb-mark{position:absolute;inset:0;margin:auto;width:calc(var(--kb-h)*.52);height:calc(var(--kb-h)*.52);opacity:0;transform:scale(.62);pointer-events:none;filter:drop-shadow(0 1px 3px var(--kb-glow))}
.kb-mark path{fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:34;stroke-dashoffset:34}
.kb.is-success .kb-mark,.kb.is-error .kb-mark{opacity:1;transform:scale(1);transition:opacity .18s,transform .34s cubic-bezier(.2,.9,.25,1.35)}
.kb.is-success .kb-mark path,.kb.is-error .kb-mark path{stroke-dashoffset:0;transition:stroke-dashoffset .38s ease .06s}
.kb.is-success{box-shadow:inset 0 1px 2px #ffffff66,0 0 0 calc(var(--kb-h)*.1) color-mix(in oklab,var(--kb-color) 26%,transparent),0 12px 30px var(--kb-glow)}
.kb.is-error{--kb-color:#e0334f!important;--kb-a:#f0566e!important;--kb-c:#8f1328!important;--kb-fg:#fff!important;animation:kb-shake .5s}
.kb.is-spin::after{content:"";position:absolute;inset:-11%;border:1.5px solid transparent;border-top-color:var(--kb-a);border-right-color:color-mix(in oklab,var(--kb-a) 45%,transparent);border-radius:50%;pointer-events:none;animation:kb-orbit calc(var(--kb-od,.78s)*var(--kb-t)) cubic-bezier(.45,.05,.55,.95) var(--kb-on,1) forwards}
.kb[data-kb-variant="outline"]{--kb-fg:var(--kb-color);--kb-ring:var(--kb-color);background:transparent;box-shadow:inset 0 0 0 2px var(--kb-color)}
.kb[data-kb-variant="outline"]:not(:disabled):not([data-kb-state]):hover{background:color-mix(in oklab,var(--kb-color) 10%,transparent);filter:none}
.kb[data-kb-variant="outline"].is-success,.kb[data-kb-variant="outline"].is-error{background:var(--kb-color);--kb-fg:#fff}
/* delete */
.kb-t-delete{--kb-od:1.05s;--kb-on:2;gap:calc(var(--kb-h)*.33);padding-inline:calc(var(--kb-h)*.52) calc(var(--kb-h)*.38)}
.kb-t-delete .kb-label{display:flex;position:relative;z-index:4;font-size:calc(var(--kb-h)*.44);font-weight:680}
.kb-t-delete .kb-words{gap:.3em}
.kb-t-delete .kb-ltr{direction:ltr}
.kb-t-delete.is-circle .kb-label{display:none}
.kb-ch{display:inline-block;will-change:transform,opacity;transform-origin:center}
.kb-bin{position:relative;z-index:3;flex:none;width:calc(32px*var(--kb-k));height:calc(38px*var(--kb-k));overflow:visible}
.kb-bin svg{display:block;width:100%;height:100%;overflow:visible}
.kb-bin .bn-o{fill:none;stroke:currentColor;stroke-width:2.35;stroke-linecap:round;stroke-linejoin:round}
.kb-bin .bn-b{fill:currentColor;fill-opacity:.08;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}
.kb-bin-in{position:absolute;left:25%;right:25%;bottom:15.8%;height:0;max-height:50%;overflow:hidden;z-index:1;border-radius:1px 1px 3px 3px;background:linear-gradient(180deg,color-mix(in oklab,var(--kb-a) 50%,#fff) 0%,var(--kb-a) 32%,var(--kb-c) 100%);transition:height .25s linear;clip-path:polygon(0 0,100% 0,86% 100%,14% 100%)}
.kb-bin-in:before{content:"";position:absolute;left:0;top:-4px;width:100%;height:8px;border-radius:50%;background:color-mix(in oklab,var(--kb-a) 40%,#fff);animation:kb-wave 1s ease-in-out infinite alternate}
.kb-lid{position:absolute;left:0;top:0;width:100%;height:34%;z-index:5;transform-origin:19% 77%;transition:transform calc(.48s*var(--kb-t)) cubic-bezier(.2,.75,.2,1)}
.kb-lid svg{display:block;width:100%;height:100%;overflow:visible}
.kb.is-open .kb-lid{transform:translate(-6%,-23%) rotate(-48deg)}
.kb-t-delete.is-success .kb-bin,.kb-t-delete.is-error .kb-bin{opacity:0;transform:scale(.55);transition:opacity .2s,transform .25s}
@keyframes kb-orbit{0%{opacity:0;transform:rotate(-35deg)}18%,82%{opacity:.95}100%{opacity:0;transform:rotate(325deg)}}
@keyframes kb-wave{from{transform:translateX(-5%) rotate(-2deg)}to{transform:translateX(5%) rotate(2deg)}}
@keyframes kb-shake{0%,100%{translate:0}20%{translate:-6px}40%{translate:6px}60%{translate:-4px}80%{translate:3px}}
@keyframes kb-fade{from{opacity:0}to{opacity:1}}
@keyframes kb-rise{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}
/* share sheet */
.kb-sheet-bg{--s-bg:#fff;--s-ink:#202123;--s-mut:#73777d;--s-line:#eeeeef;--s-fill:#f4f4f5;position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(20,22,25,.34);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);animation:kb-fade .18s ease}
@media(prefers-color-scheme:dark){.kb-sheet-bg{--s-bg:#1d1e24;--s-ink:#f1f2f4;--s-mut:#9a9fa8;--s-line:#2c2e35;--s-fill:#2a2c33}.kb-sheet .kb-inv{filter:invert(1)}}
.kb-sheet{width:min(420px,100%);box-sizing:border-box;padding:22px 20px 14px;border:1px solid var(--s-line);border-radius:24px;background:var(--s-bg);color:var(--s-ink);box-shadow:0 24px 70px #0003,0 3px 12px #0000000d;font-family:var(--kb-font,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif);animation:kb-rise .28s cubic-bezier(.2,.8,.2,1)}
.kb-sh-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:5px}
.kb-sh-title{font-size:19px;font-weight:650;letter-spacing:-.2px}
.kb-sh-sub{margin:0 0 16px;color:var(--s-mut);font-size:13px;line-height:1.45}
.kb-x{width:30px;height:30px;padding:0;border:0;border-radius:50%;background:var(--s-fill);color:var(--s-mut);font:inherit;font-size:17px;line-height:1;cursor:pointer}
.kb-sh-body{display:flex;flex-direction:column;gap:10px}
.kb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.kb-tile{box-sizing:border-box;min-height:88px;padding:13px 8px;border:1px solid color-mix(in oklab,var(--kb-color) 16%,var(--s-bg));border-radius:17px;background:color-mix(in oklab,var(--kb-color) 4%,var(--s-bg));color:var(--s-ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;font-family:inherit;font-size:14px;font-weight:580;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .18s,border-color .18s,transform .18s}
.kb-tile:hover{background:color-mix(in oklab,var(--kb-color) 9%,var(--s-bg));border-color:color-mix(in oklab,var(--kb-color) 28%,var(--s-bg))}
.kb-tile:active{transform:scale(.975)}
.kb-tile:focus-visible{outline:2px solid var(--kb-color);outline-offset:3px}
.kb-grid .kb-tile:last-child:nth-child(odd){grid-column:1/-1;justify-self:center;width:calc(50% - 5px)}
.kb-wide{min-height:48px;flex-direction:row;gap:8px;border-radius:13px}
.kb-copy{color:color-mix(in oklab,var(--kb-color) 70%,var(--s-ink));background:color-mix(in oklab,var(--kb-color) 12%,var(--s-bg));border-color:color-mix(in oklab,var(--kb-color) 30%,var(--s-bg))}
.kb-logo,.kb-badge{width:29px;height:29px;flex:none;object-fit:contain;display:block}
.kb-badge{display:grid;place-items:center;border-radius:50%;color:#fff;font-style:normal;font-weight:700;font-size:14px}
.kb-sh-foot{margin-top:12px;padding-top:10px;border-top:1px solid var(--s-line)}
.kb-sh-foot button{width:100%;border:0;border-radius:12px;padding:12px;background:transparent;color:var(--s-mut);font-family:inherit;font-size:13px;font-weight:500;cursor:pointer}
.kb-sh-foot button:hover{background:var(--s-fill)}
@media(prefers-reduced-motion:reduce){.kb,.kb *{transition-duration:.01ms!important}.kb::after,.kb.is-error{animation-duration:.01ms!important}}
`;

/* ───────────── Public API ───────────── */
let STYLE;
function injectCSS() {
  if (!DOC || STYLE) return;
  STYLE = document.createElement('style'); STYLE.id = 'kb-css';
  STYLE.textContent = CSS + Object.keys(THEMES).map(n => themeCSS(n, THEMES[n])).join('');
  (document.head || document.documentElement).prepend(STYLE);
}
function init(root) { (root || document).querySelectorAll('[data-kb]').forEach(el => el.kb || new Btn(el)); }

KB = {
  version: VERSION, types: TYPES, themes: THEMES, i18n: I18N, share: { targets: SHARE, add: (id, d) => (SHARE[id] = d, KB), fbAppId: 0 },
  Button: Btn,
  init,
  mount: (el, o) => (injectCSS(), new Btn(el, o)),
  create(type, o = {}) { injectCSS(); const el = document.createElement('button'); el.dataset.kb = type; new Btn(el, Object.assign({ type }, o)); return el; },
  register,
  theme(name, spec) { THEMES[name] = spec; if (STYLE) STYLE.textContent += themeCSS(name, spec); return KB; },
  config(o) { Object.assign(CFG, o || {}); INST.forEach(b => { if (!b.el.isConnected) INST.delete(b); else if (!b.busy) b.render(); }); return CFG; },
  get settings() { return CFG; }
};

if (DOC) {
  injectCSS();
  const go = () => {
    init();
    if (CFG.observe && typeof MutationObserver !== 'undefined') {
      new MutationObserver(list => {
        for (const m of list) {
          if (m.type === 'attributes') {
            const b = m.target.kb, d = fromData(m.target.dataset);
            if (b) b.set({ theme: d.theme, size: d.size, variant: d.variant, color: d.color, speed: d.speed });
          } else m.addedNodes.forEach(n => { if (n.nodeType === 1) n.matches('[data-kb]') ? (n.kb || new Btn(n)) : init(n); });
        }
      }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-kb-theme', 'data-kb-size', 'data-kb-variant', 'data-kb-color', 'data-kb-speed'] });
    }
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
}
if (typeof window !== 'undefined') window.KB = KB;
export default KB;
export { KB };
