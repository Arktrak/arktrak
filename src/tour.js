// Getting started: shown once on first launch, again from Settings > Help.
'use strict';
window.ArkTour = (() => {
  const { K, LANGS } = window.ARK_I18N, _ = (s, v) => window.Arktrak.t(s, v);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 800 400" aria-hidden="true">${body}</svg>`;
  const task = (x, y, t, w = 170) => `<rect class="bx" x="${x}" y="${y}" width="${w}" height="34" rx="6"/><rect class="tk" x="${x + 11}" y="${y + 10}" width="14" height="14" rx="3"/><text class="sm" x="${x + 35}" y="${y + 21}">${t}</text>`;
  const col = (x, t, items) => `<text class="hd" x="${x}" y="172">${t}</text><path class="tk" d="M${x} 184h170"/>` + items.map((i, n) => task(x, 198 + n * 44, i)).join('');

  const tree = (p) => {
    const C = [[95, 'ShatterWell', [_('Write 3 scripts'), _('Try a thumbnail')]], [315, _('Travel Diary'), [_('Record voice'), _('Pick music')]], [535, _('Kitchen'), [_('Edit the video'), _('Publish')]]];
    let i = 1;
    return `<g class="${p}" style="--i:0"><text class="hd" x="400" y="96" text-anchor="middle" style="font-size:22px">YouTube</text></g>` +
      C.map(([x]) => `<path class="ln" pathLength="1" d="M400 110V130H${x + 85}V150"/>`).join('') +
      C.map(([x, t, it]) => `<g class="${p}" style="--i:${i++}"><text class="hd" x="${x}" y="172">${t}</text><path class="tk" d="M${x} 184h170"/></g>` + it.map((q, n) => `<g class="${p}" style="--i:${i++}">${task(x, 198 + n * 44, q)}</g>`).join('')).join('');
  };
  const s1 = () => svg('s1', tree('p') +
    `<defs><clipPath id="tcl"><rect class="ty" x="0" y="300" width="270" height="60"/></clipPath></defs><g transform="translate(250 10)"><rect class="bx" x="0" y="316" width="300" height="42" rx="21"/><g clip-path="url(#tcl)"><text class="sm" x="20" y="341" style="font-size:13px">${_('“Add my YouTube channels”')}</text></g></g>`);

  const due = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return window.Arktrak.due([d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')); };
  const s2 = () => {
    const tab = (n) => [_('Tree'), _('Dashboard'), _('Table'), _('Calendar')].map((t, i) => `<text class="sm" x="${235 + i * 96}" y="54" style="${i === n ? 'fill:#fff;font-weight:600' : 'fill:#77777c'}">${t}</text>`).join('') + `<path d="M${235 + n * 96} 64h34" stroke="#fff" stroke-width="2"/>`;
    const v1 = `<text class="hd" x="400" y="112" text-anchor="middle" style="font-size:18px">YouTube</text>` + [95, 315, 535].map((x) => `<path class="ln" d="M400 122V136H${x + 85}V152"/>`).join('') + col(95, 'ShatterWell', [_('Write 3 scripts'), _('Try a thumbnail')]) + col(315, _('Travel Diary'), [_('Record voice'), _('Pick music')]) + col(535, _('Kitchen'), [_('Edit the video')]);
    const v2 = [['12', _('open tasks')], ['4', _('This week')], ['31', _('done')]].map(([a, b], i) => `<text x="${150 + i * 190}" y="140" style="fill:#fff;font:600 40px Inter,sans-serif">${a}</text><text class="sm" x="${150 + i * 190}" y="162">${b}</text>`).join('') + [.8, .5, .65].map((w, i) => `<rect class="bar" x="150" y="${210 + i * 36}" width="500" height="10" rx="5"/><rect class="sel" x="150" y="${210 + i * 36}" width="${500 * w}" height="10" rx="5"/>`).join('');
    const v3 = [0, 1, 2, 3, 4].map((i) => `<text class="sm" x="150" y="${126 + i * 44}">${[_('Write 3 scripts'), _('Record voice'), _('Draft the talk'), _('Problem set'), _('Try a thumbnail')][i]}</text><text class="sm" x="400" y="${126 + i * 44}" style="fill:#8e8e93">${['ShatterWell', _('Travel Diary'), _('History'), _('Math'), _('Kitchen')][i]}</text><text class="sm" x="600" y="${126 + i * 44}" style="fill:#8e8e93">${due([1, 0, 9, 3, 4][i])}</text><path d="M150 ${140 + i * 44}h500" stroke="#26262a"/>`).join('');
    const v4 = Array.from({ length: 28 }, (_, i) => `<rect x="${162 + (i % 7) * 68}" y="${92 + Math.floor(i / 7) * 66}" width="64" height="62" rx="8" fill="${i === 11 ? '#f5f5f7' : '#141416'}"/><text class="sm" x="${172 + (i % 7) * 68}" y="${110 + Math.floor(i / 7) * 66}" style="${i === 11 ? 'fill:#000' : 'fill:#77777c'}">${i + 1}</text>` + ([4, 11, 13, 20, 23].includes(i) ? `<rect x="${170 + (i % 7) * 68}" y="${126 + Math.floor(i / 7) * 66}" width="44" height="8" rx="4" fill="${i === 11 ? '#000' : '#6a6a70'}"/>` : '')).join('');
    return svg('s2', [v1, v2, v3, v4].map((v, i) => `<g class="v" style="--i:${i}">${tab(i)}${v}</g>`).join(''));
  };

  // Four channels side by side fold into two categories.
  const s3 = () => {
    const ch = (x, y, t, a) => `<g class="m" style="--a:${a}"><rect class="bx" x="${x}" y="${y}" width="150" height="46" rx="10"/><text class="sm" x="${x + 75}" y="${y + 28}" text-anchor="middle" style="fill:#f5f5f7;font-size:13px">${t}</text></g>`;
    const cat = (x, t) => `<text class="hd" x="${x}" y="192" text-anchor="middle">${t}</text><path class="tk" d="M${x - 75} 204h150"/>`;
    return svg('s3', `<text class="hd" x="400" y="112" text-anchor="middle" style="font-size:22px">YouTube</text>
      <g class="bef">${[115, 305, 495, 685].map((x) => `<path class="ln" d="M400 128V150H${x}V172"/>`).join('')}</g>
      <g class="aft">${[255, 545].map((x) => `<path class="ln" d="M400 128V150H${x}V170"/>`).join('')}${cat(255, _('Documentary'))}${cat(545, _('Hobby'))}</g>
      ${ch(180, 222, 'ShatterWell', 'translate(-140px,-46px)')}${ch(180, 280, _('Travel Diary'), 'translate(50px,-104px)')}${ch(470, 222, _('Kitchen'), 'translate(-50px,-46px)')}${ch(470, 280, _('Game Corner'), 'translate(140px,-104px)')}
      <rect class="bx" x="265" y="26" width="270" height="40" rx="20"/><text class="sm" x="400" y="51" text-anchor="middle" style="font-size:13px">${_('“Group my channels by topic”')}</text>`);
  };

  const s4 = () => svg('s4', `<rect x="200" y="44" width="400" height="312" rx="24" fill="#111113" stroke="#2f2f33"/><text x="228" y="88" style="fill:#f5f5f7;font:600 17px Inter,sans-serif">${_('How should we split school?')}</text>` +
    [[_('By course'), 'Arktrak'], [_('By term'), _('Personal intelligence')], [_('By course and project'), _('Second brain')], [_('Write your own'), '']].map(([a, b], i) => `<rect class="bx" x="224" y="${108 + i * 56}" width="352" height="46" rx="13"/>${i === 1 ? `<rect class="pk" x="224" y="164" width="352" height="46" rx="13" fill="#26262a" stroke="#fff" stroke-width="1.6"/>` : ''}<text x="242" y="${136 + i * 56}" style="font:500 14px Inter,sans-serif;fill:${i === 3 ? '#8e8e93' : '#f5f5f7'}">${a}${b ? `<tspan dx="6" style="fill:#8e8e93">(${b})</tspan>` : ''}</text>`).join('') +
    `<g class="cu"><path d="M500 188l0 22 6-5.500 4 9 4-2-4-8.500 8-.5z" fill="#fff" stroke="#000" stroke-width="1.2"/></g>`);

  const s5 = () => {
    const look = (bg, ink, line, fill, r, font, curve, acc) => {
      const F = `font-family:${font};fill:${ink}`;
      return `<rect width="800" height="400" fill="${bg}"/><text x="400" y="104" text-anchor="middle" style="${F};font-size:28px;font-weight:600">Arktrak</text>` + [95, 315, 535].map((x, i) => `<path d="${curve ? `M400 122C400 150 ${x + 85} 130 ${x + 85} 158` : `M400 122V140H${x + 85}V158`}" fill="none" stroke="${line}" stroke-width="1.6"/><text x="${x}" y="182" style="${F};font-size:16px;font-weight:600">${[_('Design'), _('Research'), _('Publish')][i]}</text><path d="M${x} 194h170" stroke="${line}" stroke-width="1.4"/>` + [0, 1].map((n) => `<rect x="${x}" y="${208 + n * 46}" width="170" height="36" rx="${r}" fill="${fill}" stroke="${line}"/><rect x="${x + 14}" y="${222 + n * 46}" width="${n ? 80 : 112}" height="8" rx="4" fill="${n || i ? ink : acc}" opacity="${n || i ? .55 : 1}"/>`).join('')).join('');
    };
    const L = [look('#000', '#f2f2f2', '#8a8a8a', 'none', 2, 'Inter,sans-serif', 0, '#fff'), look('#0a1730', '#eaf4ff', '#4d8fe0', '#10244a', 14, 'Inter,sans-serif', 1, '#7cc4ff'), look('#f4eddf', '#2b2419', '#a8895a', '#fffaf0', 0, 'Georgia,serif', 1, '#b3541e')];
    return svg('s5', L.map((l, i) => `<g class="v" style="--i:${i}">${l}</g>`).join(''));
  };

  const CP = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.500 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.500"/></svg>';
  const OK = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
  const s6 = () => { const say = o.say(); return `<div class="tcon"><ol><li><div>${_('Open your AI: {x}…', { x: 'Codex, Claude Code, Antigravity' })}</div></li><li><div>${_('Paste this text:')}<div class="tcopy"><span>${esc(say || _('In the desktop app, your connection text appears here.'))}</span>${say ? `<button id="tcp" aria-label="${_('Copy')}" title="${_('Copy')}">${CP}</button>` : ''}</div></div></li><li><div>${_('Click its questions')}. ${_('It sets up the rest.')}</div></li></ol><div class="tst" id="tst" role="status"></div></div>`; };

  const s7 = () => svg('s7', `<rect x="160" y="28" width="480" height="256" rx="22" fill="#111113" stroke="#2f2f33"/><path d="M160 248h480" stroke="#2f2f33"/><rect x="376" y="256" width="48" height="20" rx="6" fill="#2a2a2e"/>` + [0, 1, 2].map((i) => `<rect x="196" y="${50 + i * 64}" width="44" height="44" rx="11" fill="#1d1d20"/>`).join('') + `<g class="ic"><rect x="352" y="72" width="96" height="96" rx="24" fill="#000" stroke="#3c3c41"/><g transform="translate(368 88) scale(.0735) translate(-530 -515)"><path fill="#f5f5f7" fill-rule="evenodd" d="M856.5 624C876 579 918 551 965.5 551C1013 551 1055 579 1074.5 624L1363 1292A40.5 40.5 0 0 1 1289 1325L1198 1112C1181 1072 1141 1046 1097 1046H1081C1040 1046 1006 1080 1006 1122V1310A40.5 40.5 0 0 1 925 1310V1122C925 1080 891 1046 850 1046H834C790 1046 750 1072 733 1112L642 1325A40.5 40.5 0 0 1 568 1292Z M928 660L823 906C810 936 832 966 861 966H1070C1099 966 1121 936 1108 906L1003 660C996 643 982 633 965.5 633C949 633 935 643 928 660Z"/></g><text class="sm" x="400" y="196" text-anchor="middle">Arktrak</text></g>`) + `<div class="tlnk"><button id="tlk" ${linked ? 'disabled' : ''}>${linked ? _('Added to your desktop') : _('Add shortcut')}</button></div>`;

  const ALL = [
    [s1, K('You say it, your AI writes it'), K('Your AI keeps the board up to date. You just look.')],
    [s2, K('Same work, four views'), K('Tree, dashboard, table and calendar. Keep the ones you like.')],
    [s3, K('The layout is yours'), K('Say how you want it and the board changes.')],
    [s4, K('Click, do not type'), K('Your AI suggests answers that fit you. You pick.')],
    [s5, K('Any look you like'), K('Pick a ready design or describe your own.')],
    [s7, K('Add a desktop shortcut?'), K('Open Arktrak with one click. You can skip this.')],
    [s6, K('Connect your AI'), K('You only do this once.')]
  ];
  let STEPS = ALL, linked = false;
  let o = { agents: [] }, at = 0, el = null;

  function status() {
    const t = el && el.querySelector('#tst');
    if (!t) return;
    const n = o.agents || [];
    t.className = 'tst' + (n.length ? ' ok' : '');
    t.innerHTML = '<i></i>' + (n.length ? esc(_('Connected: {x}', { x: n.join(', ') })) : _('Waiting for a connection'));
  }
  function show() {
    const [pic, h, p] = STEPS[at], last = at === STEPS.length - 1;
    el.innerHTML = `<div class="tc1" role="dialog" aria-modal="true" aria-label="${_('Getting started')}"><div class="th"><b>${_('Getting started')}</b><span class="sp"></span>${o.setLang ? `<select id="tlang" aria-label="${_('Language')}">${Object.entries(LANGS).map(([k, x]) => `<option value="${k}" ${k === o.lang() ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}${last ? '' : `<button data-t="end">${_('Skip')}</button>`}</div>
      <div class="ts">${pic()}</div>
      <div class="tf"><div class="tt"><h2>${_(h)}</h2><p>${_(p)}</p></div><div class="td" aria-label="${at + 1} / ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</div>
      ${at ? '<button class="tbk" data-t="back" aria-label="' + _('Back') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>' : ''}
      <button class="tn" data-t="next" ${last ? '' : `aria-label="${_('Next')}"`}>${last ? _('Start') : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'}</button></div></div>`;
    status();
    el.querySelector('[data-t=next]').focus({ preventScroll: true });
  }
  function end() { if (!el) return; el.remove(); el = null; document.removeEventListener('keydown', key, true); if (o.done) o.done(); }
  function go(d) { if (at + d >= STEPS.length) return end(); at = Math.max(0, at + d); show(); }
  function key(e) {
    if (e.target.closest && e.target.closest('select')) return;
    if (e.key === 'ArrowRight' && at < STEPS.length - 1) go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') end(); else return;
    e.stopPropagation(); e.preventDefault();
  }
  return {
    open(opts) {
      if (el) return;
      o = opts; at = 0; linked = false; STEPS = ALL.filter((x) => x[0] !== s7 || o.shortcut);
      el = document.createElement('div'); el.id = 'tour';
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        e.stopPropagation();
        if (b.id === 'tcp') { if (await o.copy()) { b.innerHTML = OK; setTimeout(() => { b.innerHTML = CP; }, 1600); } return; }
        if (b.id === 'tlk') { try { linked = !!(await o.shortcut()); } catch (x) { linked = false; } show(); return; }
        if (b.dataset.t === 'end') end(); else go(b.dataset.t === 'back' ? -1 : 1);
      });
      el.addEventListener('change', (e) => { if (e.target.id === 'tlang') o.setLang(e.target.value); });
      document.body.append(el);
      document.addEventListener('keydown', key, true);
      show();
    },
    redraw() { if (el) show(); },
    agents(list) { o.agents = list; status(); }
  };
})();
