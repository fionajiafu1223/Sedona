// tour.js — Freed 新手引导（全局 window.Tour）
// Tour.run(key, steps)：屏幕变暗，依次圈出按钮并显示一句说明；走完或跳过后记在本机，不再出现
// Tour.intro(key, card, steps)：第一次打开时弹一张介绍卡，点「开始」后再圈出按钮（steps 可为空）
// 文案都用语言包的 key（tour.*）；传入已翻译好的文字也可以，找不到 key 时原样显示
// Tour.reset() 清除记录后可重新看（测试用）
(function () {
  'use strict';
  var PREFIX = 'freed_tour_done_';

  function tr(k) {
    if (window.I18N) { var s = window.I18N.t(k); if (s && s !== k) return s; }
    return k;
  }

  function injectStyle() {
    if (document.getElementById('freed-tour-style')) return;
    var st = document.createElement('style');
    st.id = 'freed-tour-style';
    st.textContent = [
      '.ft-block{position:fixed;inset:0;z-index:2147483100;}',
      '.ft-hole{position:fixed;border-radius:20px;box-shadow:0 0 0 9999px rgba(8,30,52,0.66);transition:all .3s ease;pointer-events:none;z-index:2147483101;}',
      '.ft-hole.round{border-radius:50%;}',
      '.ft-tip{position:fixed;z-index:2147483102;width:min(280px,84vw);background:rgba(244,251,255,0.97);color:#1d4f7a;border-radius:18px;padding:.95rem 1rem .8rem;box-shadow:0 10px 30px rgba(0,30,60,.3);font-family:var(--font-serif,serif);transition:top .3s ease,left .3s ease;}',
      '.ft-text{font-size:14px;line-height:1.75;margin-bottom:.75rem;white-space:pre-line;}',
      '.ft-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.ft-count{font-size:11px;color:#7fa3c2;letter-spacing:1px;}',
      '.ft-skip{background:none;border:none;color:#7fa3c2;font-size:12.5px;cursor:pointer;padding:6px 4px;font-family:inherit;}',
      '.ft-next{background:linear-gradient(135deg,#6fb6e3,#3f8cc4);color:#fff;border:none;border-radius:12px;padding:7px 16px;font-size:13px;cursor:pointer;font-family:inherit;letter-spacing:1px;}',
      '.ft-intro{position:fixed;inset:0;z-index:2147483110;background:rgba(8,30,52,.55);display:flex;align-items:center;justify-content:center;padding:24px;}',
      '.ft-card{width:100%;max-width:360px;max-height:86vh;overflow:auto;background:rgba(244,251,255,.98);border-radius:24px;padding:24px 22px 18px;text-align:center;box-shadow:0 14px 40px rgba(0,30,60,.3);font-family:var(--font-serif,serif);color:#1d4f7a;}',
      '.ft-card h3{font-size:18px;font-weight:600;letter-spacing:1px;margin:0 0 12px;}',
      '.ft-card p{font-size:14px;line-height:1.8;color:#3b6d96;margin:0 0 10px;text-align:left;white-space:pre-line;}',
      '.ft-card p.em{color:#1d4f7a;font-weight:600;}',
      '.ft-card button{width:100%;margin-top:8px;padding:12px;border:none;border-radius:16px;background:linear-gradient(135deg,#6fb6e3,#3f8cc4);color:#fff;font-family:inherit;font-size:15px;letter-spacing:2px;font-weight:600;cursor:pointer;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function isDone(key) { try { return localStorage.getItem(PREFIX + key) === '1'; } catch (e) { return false; } }
  function markDone(key) { try { localStorage.setItem(PREFIX + key, '1'); } catch (e) {} }

  // steps: [{ el: '选择器', text: 'key', round: true }]；找不到或看不见的元素自动跳过
  function run(key, steps, opts) {
    opts = opts || {};
    if (!opts.force && isDone(key)) return;
    if (document.getElementById('ftBlock')) return;
    var list = (steps || []).filter(function (s) {
      var el = document.querySelector(s.el);
      if (!el) return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (!list.length) { markDone(key); return; }
    injectStyle();

    var block = document.createElement('div'); block.className = 'ft-block'; block.id = 'ftBlock';
    var hole = document.createElement('div'); hole.className = 'ft-hole';
    var tip = document.createElement('div'); tip.className = 'ft-tip';
    tip.innerHTML = '<div class="ft-text"></div><div class="ft-bar"><button class="ft-skip"></button><span class="ft-count"></span><button class="ft-next"></button></div>';
    document.body.appendChild(block); document.body.appendChild(hole); document.body.appendChild(tip);
    var textEl = tip.querySelector('.ft-text'), countEl = tip.querySelector('.ft-count');
    var skipBtn = tip.querySelector('.ft-skip'), nextBtn = tip.querySelector('.ft-next');
    skipBtn.textContent = tr('tour.skip');
    var i = 0;

    function finish() {
      markDone(key);
      block.remove(); hole.remove(); tip.remove();
      window.removeEventListener('resize', place);
      if (opts.onDone) opts.onDone();
    }
    function place() {
      var s = list[i];
      var el = document.querySelector(s.el);
      if (!el) { next(); return; }
      var r = el.getBoundingClientRect(), pad = s.round ? 12 : 8;
      hole.classList.toggle('round', !!s.round);
      hole.style.left = (r.left - pad) + 'px';
      hole.style.top = (r.top - pad) + 'px';
      hole.style.width = (r.width + pad * 2) + 'px';
      hole.style.height = (r.height + pad * 2) + 'px';
      textEl.textContent = tr(s.text);
      countEl.textContent = (i + 1) + ' / ' + list.length;
      nextBtn.textContent = i === list.length - 1 ? tr('tour.gotIt') : tr('tour.next');
      skipBtn.style.visibility = i === list.length - 1 ? 'hidden' : 'visible';
      // 说明框放在按钮下方，放不下就放上方；左右不出屏
      var tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      var top = r.bottom + pad + 12;
      if (top + th > vh - 16) top = Math.max(16, r.top - pad - 12 - th);
      var left = r.left + r.width / 2 - tw / 2;
      left = Math.max(12, Math.min(vw - tw - 12, left));
      tip.style.top = top + 'px';
      tip.style.left = left + 'px';
    }
    function next() { i++; if (i >= list.length) finish(); else place(); }
    nextBtn.onclick = next;
    skipBtn.onclick = finish;
    window.addEventListener('resize', place);
    place();
  }

  // card: { title: 'key', paras: ['key', { em: 'key' }] }
  function intro(key, card, steps, opts) {
    opts = opts || {};
    if (!opts.force && isDone(key)) return;
    if (document.getElementById('ftIntro')) return;
    injectStyle();
    var wrap = document.createElement('div'); wrap.className = 'ft-intro'; wrap.id = 'ftIntro';
    var c = document.createElement('div'); c.className = 'ft-card';
    var h = document.createElement('h3'); h.textContent = tr(card.title);
    c.appendChild(h);
    (card.paras || []).forEach(function (t) {
      var p = document.createElement('p');
      if (t && t.em) { p.className = 'em'; p.textContent = tr(t.em); } else p.textContent = tr(t);
      c.appendChild(p);
    });
    var b = document.createElement('button');
    b.textContent = (steps && steps.length) ? tr('tour.start') : tr('tour.gotIt');
    b.onclick = function () {
      markDone(key); wrap.remove();
      if (steps && steps.length) setTimeout(function () { run(key + '_tips', steps, { force: true }); }, 250);
      if (opts.onDone) opts.onDone();
    };
    c.appendChild(b); wrap.appendChild(c); document.body.appendChild(wrap);
  }

  function reset() {
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf(PREFIX) === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }

  window.Tour = { run: run, intro: intro, reset: reset, isDone: isDone };
})();
