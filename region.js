/* 单区雷达 · 渲染层。数据由生成器内联在 window.__R__，页面不联网取数。 */
(function () {
  var R = window.__R__;
  if (!R) return;
  var r = R.region, L = r.layers;
  var C = { green: '#2ee59d', yellow: '#ffb238', red: '#ff5c47', none: '#3d4756' };
  var NAME = { signals: '硬信号', hot: '话题', life: '生活', model: '模型' };
  var TYPE = { district: '行政区', county: '县', functional: '功能区', city: '市', town: '镇' };

  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]; }); }
  function daysTxt(d) { return d == null ? '无时间戳' : (d === 0 ? '今天' : d + ' 天'); }

  /* 一句话状态 */
  function sentence() {
    var parts = [];
    if (L.signals.ok) parts.push('<b class="em-g">硬信号 ' + daysTxt(L.signals.days) + '</b>（' + L.signals.count + ' 条）');
    else parts.push('<b class="em">硬信号缺失</b>');
    if (L.hot.ok) parts.push('话题 ' + daysTxt(L.hot.days));
    else parts.push('<b class="em-y">话题缺失</b>');
    if (L.model.ok) parts.push('模型基期 <b class="em-y">' + (L.model.base_year || '?') + '</b>');
    else parts.push('无 GDP 参数');
    return parts.join(' · ');
  }
  document.getElementById('verdict').innerHTML = sentence();

  /* 右侧四条状态 */
  var state = document.getElementById('state');
  [['signals', '硬信号'], ['hot', '话题'], ['life', '生活'], ['model', '模型']].forEach(function (p) {
    var k = p[0], v = L[k];
    var row = el('div', 'row');
    var w = !v.ok ? 0 : (v.days == null ? 0 : Math.min(v.days, 60) / 60 * 100);
    row.innerHTML = '<span style="width:44px;color:' + (v.ok ? 'var(--ink-2)' : 'var(--ink-3)') + '">' + p[1] + '</span>' +
      '<span class="bar-mini"><i style="width:' + (v.ok ? Math.max(3, w) : 0) + '%;background:' + C[v.color] + '"></i></span>' +
      '<span class="v" style="color:' + (v.ok ? C[v.color] : 'var(--ink-3)') + '">' +
      (v.ok ? (k === 'model' ? (v.base_year || '—') : daysTxt(v.days)) : '无') + '</span>';
    state.appendChild(row);
  });

  /* 四层卡 */
  var quad = document.getElementById('quad');
  [
    ['signals', '硬信号', function (v) { return v.count ? v.count + ' 条' : '—'; }, function (v) { return v.updated || '无更新戳'; }],
    ['hot', '话题', function (v) { return v.count ? v.count + ' 条' : '—'; }, function (v) { return v.updated || '无更新戳'; }],
    ['life', '生活', function (v) { return v.ok ? '有' : '—'; }, function (v) { return v.updated || '无更新戳'; }],
    ['model', '模型', function (v) { return v.base != null ? String(v.base) : '—'; }, function (v) { return v.model || ''; }]
  ].forEach(function (p) {
    var k = p[0], v = L[k];
    var card = el('div', 'q ' + v.color);
    var bigCls = v.color;
    var big, sub;
    if (k === 'model') {
      big = v.ok ? (v.base_year || '—') : '无';
      sub = v.ok ? ('直连 TARGET ' + (v.target != null ? v.target : '—')) : '无 model.js 参数';
    } else if (v.ok) {
      big = k === 'signals' ? (v.count ? v.count + ' 条' : '有') : (v.count ? v.count + ' 条' : daysTxt(v.days));
      sub = daysTxt(v.days) + ' 前更新';
    } else {
      big = '无';
      sub = '该层不存在';
    }
    card.innerHTML = '<div class="k">' + p[1] + '</div>' +
      '<div class="big ' + bigCls + '">' + big + '</div>' +
      '<div class="sub">' + esc(sub) + '</div>';
    quad.appendChild(card);
  });

  /* 参数 */
  var pbox = document.getElementById('param');
  if (L.model.ok && L.model.base != null && L.model.target) {
    var pct = Math.min(100, L.model.base / L.model.target * 100);
    var big = el('div', 'pbig');
    big.innerHTML =
      '<div class="line"><span class="base-v">' + L.model.base + '<small style="font-size:12px;color:var(--ink-3);font-weight:400"> 亿</small></span>' +
      '<span class="target-v">目标 ' + L.model.target + ' 亿</span></div>' +
      '<div class="trackbar"><div class="fill" style="width:0"></div><div class="pin"></div></div>' +
      '<div class="foot"><span>基期 ' + esc(L.model.base_year || '?') + ' · 源文件 ' + esc(L.model.source || '—') + '</span>' +
      '<span style="color:var(--green);font-weight:700">达成 ' + pct.toFixed(1) + '%</span></div>';
    pbox.appendChild(big);
    setTimeout(function () {
      var f = big.querySelector('.fill'); if (f) f.style.width = pct + '%';
    }, 90);
  } else {
    pbox.appendChild(el('div', 'empty-line', '<b>本区没有 GDP 参数。</b>' +
      (r.type === 'functional' ? '这套是网络/产业沙盘，不代表 GDP 推演，可能本就不需要 BASE。' : 'model.js 中未找到 BASE / TARGET。')));
  }

  /* 信号 */
  var sbox = document.getElementById('signals');
  if (r.items && r.items.length) {
    var list = el('div', 'reg-sig');
    r.items.forEach(function (it) {
      var c = it.k === 'bad' ? 'bad' : (it.k === 'good' ? 'good' : '');
      list.appendChild(el('div', 's',
        '<div class="v ' + c + '">' + esc(it.v) + '</div>' +
        '<div><div class="t">' + esc(it.t) + '</div><div class="d">' + esc(it.d) + '</div></div>'));
    });
    sbox.appendChild(list);
  } else {
    sbox.appendChild(el('div', 'empty-line',
      '<b>本区没有硬信号。</b>没有 key-signals.json —— 不是「本地没发生事」，是「本地没有探测器」。'));
  }

  /* 本区心跳 */
  (function () {
    var H = window.__RH__ || {};
    var repo = H.repo || {}, days = H.window_days || 90, dayMap = repo.days || {};
    var box = document.getElementById('beat1'); if (!box) return;
    var today = new Date(), keys = [];
    for (var i = days - 1; i >= 0; i--) keys.push(new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10));
    var cells = '', peak = 0, peakDay = '', first = '';
    keys.forEach(function (k) {
      var n = dayMap[k] || 0;
      if (n > peak) { peak = n; peakDay = k; }
      if (n > 0 && !first) first = k;
    });
    /* 13 周聚合柱：90 天单日格太碎，按周聚一次才看得出节奏 */
    var weeks = [];
    for (var w = 12; w >= 0; w--) {
      var s0 = new Date(today.getTime() - (w * 7 + 6) * 86400000);
      var sum = 0;
      for (var j = 0; j < 7; j++) {
        var k = new Date(s0.getTime() + j * 86400000).toISOString().slice(0, 10);
        sum += dayMap[k] || 0;
      }
      weeks.push({ sum: sum, s: s0.toISOString().slice(5, 10), last: w === 0 });
    }
    var maxW = 1;
    weeks.forEach(function (x) { if (x.sum > maxW) maxW = x.sum; });

    var bars = '';
    weeks.forEach(function (x) {
      var h = x.sum ? (10 + Math.log2(x.sum + 1) / Math.log2(maxW + 1) * 74) : 3;
      bars += '<i class="' + (x.sum ? '' : 'zero') + (x.last ? ' now' : '') +
        '" style="height:' + h.toFixed(1) + 'px" title="' + x.s + ' 起那周 · ' + x.sum + ' 次"></i>';
    });
    var axis = '';
    weeks.forEach(function (x, i) {
      axis += '<span>' + ((i % 4 === 0 || i === 12) ? x.s : '') + '</span>';
    });

    var total = repo.total || 0;
    var row = document.createElement('div'); row.className = 'wbeat';
    row.innerHTML =
      '<div class="hd"><span class="nm" style="color:var(--ink)">' + esc(r.repo) + '</span>' +
        '<span class="v"><b style="color:' + (total >= 100 ? 'var(--green)' : total >= 20 ? 'var(--yellow)' : 'var(--ink-3)') + '">' + total + '</b> 次 · 最后一次 ' + (repo.last || '—').slice(5) + '</span></div>' +
      '<div class="plot">' + bars + '</div>' +
      '<div class="axis">' + axis + '</div>';
    box.appendChild(row);
    var note = document.getElementById('beatnote');
    if (repo.ok === false) {
      note.innerHTML = '<p class="note-line">读不到提交历史：' + esc(repo.err || '接口失败') + '</p>';
    } else {
      note.innerHTML = '<p class="note-line">90 天共 <b style="color:var(--ink-2)">' + total + (repo.capped ? '+' : '') + '</b> 次提交' +
        (first ? '，最早一次在 ' + first : '') +
        (peakDay ? '，最猛的一天是 ' + peakDay + '（' + peak + ' 次）' : '') +
        '，最后一次 ' + (repo.last || '—') + '。' +
        (repo.capped ? '（云端模式只取最近 20 次提交，密度不代表全月。）' : '（本地 git 全量。）') +
        '左侧空白不是没抓到，是那段时间真没动过。柱子只记「这天有没有动代码/数据」，不评价改得好不好。</p>';
    }
  })();


  /* ---------- 推演 vs 实况 ---------- */
  (function () {
    var F = window.__RF__; if (!F) return;
    var box = document.getElementById('forecast'); if (!box) return;

    var W = 720, H = 300, L = 55, R = 30, T = 26, B = 44;
    var yMin = 640, yMax = 1720, x0 = 2025, x1 = 2030;
    function X(y) { return L + (y - x0) / (x1 - x0) * (W - L - R); }
    function Y(v) { return T + (yMax - v) / (yMax - yMin) * (H - T - B); }

    var sv = [];
    [700, 900, 1100, 1300, 1500, 1700].forEach(function (v) {
      sv.push('<line x1="' + L + '" y1="' + Y(v) + '" x2="' + (W - R) + '" y2="' + Y(v) + '" stroke="rgba(255,255,255,.055)"/>');
      sv.push('<text x="' + (L - 9) + '" y="' + (Y(v) + 3) + '" text-anchor="end" fill="#5b6879" font-size="9">' + v + '</text>');
    });

    /* 目标线 */
    sv.push('<line x1="' + L + '" y1="' + Y(F.target.v) + '" x2="' + (W - R) + '" y2="' + Y(F.target.v) + '" stroke="#6b7789" stroke-width="1" stroke-dasharray="6 4"/>');
    sv.push('<text x="' + (L + 4) + '" y="' + (Y(F.target.v) - 8) + '" text-anchor="start" fill="#94a1b5" font-size="10">目标 ' + F.target.v + ' 亿 · A类</text>');

    /* 两条路径 */
    F.paths.forEach(function (p, i) {
      var d = 'M' + X(2025) + ',' + Y(F.base.v) + ' L' + X(2030) + ',' + Y(p.v2030);
      sv.push('<path d="' + d + '" stroke="' + p.color + '" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>');
      sv.push('<circle cx="' + X(2030) + '" cy="' + Y(p.v2030) + '" r="3.6" fill="' + p.color + '"/>');
      sv.push('<text x="' + (X(2030) - 8) + '" y="' + (Y(p.v2030) + (i ? 14 : -8)) + '" text-anchor="end" fill="' + p.color + '" font-size="10.5" font-weight="700">' + p.v2030 + '</text>');
    });

    /* 缺口 */
    var yTop = Y(F.paths[0].v2030), yBot = Y(F.paths[1].v2030);
    sv.push('<line x1="' + X(2030) + '" y1="' + yTop + '" x2="' + X(2030) + '" y2="' + yBot + '" stroke="#ff5c47" stroke-width="1" stroke-dasharray="3 3"/>');
    sv.push('<text x="' + (X(2030) - 7) + '" y="' + ((yTop + yBot) / 2 + 3) + '" text-anchor="end" fill="#ff5c47" font-size="10.5" font-weight="700">−' + F.gap.v + ' 亿</text>');

    /* 基点 */
    sv.push('<circle cx="' + X(2025) + '" cy="' + Y(F.base.v) + '" r="4" fill="#e7edf7"/>');
    sv.push('<text x="' + X(2025) + '" y="' + (Y(F.base.v) + 17) + '" text-anchor="start" fill="#94a1b5" font-size="10">2025 · ' + F.base.v + '</text>');

    /* 2026 外推点 */
    sv.push('<circle cx="' + X(2026) + '" cy="' + Y(F.yearEnd.v) + '" r="3.2" fill="none" stroke="#94a1b5" stroke-width="1.4"/>');
    sv.push('<text x="' + X(2026) + '" y="' + (Y(F.yearEnd.v) + 16) + '" text-anchor="middle" fill="#94a1b5" font-size="9.5">' + F.yearEnd.v + '</text>');

    /* 年份轴 */
    for (var yr = 2025; yr <= 2030; yr++) {
      sv.push('<text x="' + X(yr) + '" y="' + (H - 12) + '" text-anchor="middle" fill="#5b6879" font-size="9.5">' + yr + '</text>');
    }

    var head = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" style="width:100%;height:auto;display:block">';
    var legend = F.paths.map(function (p) {
      return '<span class="lg" style="display:inline-flex;align-items:center;gap:6px;margin-right:16px;font-size:11px;color:var(--ink-2)">' +
        '<i style="width:16px;height:2px;background:' + p.color + '"></i>' + p.name +
        '<em style="font-style:normal;color:var(--ink-3)">2026-2030 累计 +' + p.delta + ' 亿</em></span>';
    }).join('');

    box.innerHTML = head + sv.join('') + '</svg>' +
      '<div style="display:flex;flex-wrap:wrap;margin:6px 0 16px">' + legend + '</div>' +
      '<div class="fc-notes">' +
        F.paths.map(function (p) {
          return '<div class="fc-note"><i style="background:' + p.color + '"></i><span><b>' + p.name + '</b> —— ' + p.note + '</span></div>';
        }).join('') +
        '<div class="fc-note"><i style="background:#ff5c47"></i><span><b>缺口</b> —— ' + F.gap.note + '</span></div>' +
      '</div>' +
      '<div class="fc-facts">' +
        '<div class="fx"><span class="gk gA">A</span><b>' + F.actual.v + ' 亿</b><em>' + F.actual.label + '</em><p>' + F.actual.src + '</p></div>' +
        '<div class="fx"><span class="gk gB">B</span><b>' + F.yearEnd.v + ' 亿</b><em>' + F.yearEnd.label + '</em><p>' + F.yearEnd.src + '</p></div>' +
        '<div class="fx"><span class="gk gA">A</span><b>' + F.base.v + ' 亿</b><em>' + F.base.year + ' 基期</em><p>' + F.base.src + '</p></div>' +
        '<div class="fx"><span class="gk gC">C</span><b>' + F.paths[0].v2030 + ' / ' + F.paths[1].v2030 + ' 亿</b><em>2030 两条路径</em><p>规划兑现 / 现状延续，模型同种子实跑中位</p></div>' +
      '</div>';
  })();

  /* 缺口 */
  var gbox = document.getElementById('gaps');
  var gaps = [];
  if (!L.signals.ok) gaps.push(['P1', '缺硬信号探测器：本区还没有 key-signals.json，任何变化都发现不了。']);
  if (L.hot.ok && L.hot.days >= 15) gaps.push(['P2', '话题数据 ' + L.hot.days + ' 天未更新，页面里仍写着「每日更新」。']);
  if (!L.hot.ok) gaps.push(['P2', '没有结构化数据：目前是单文件硬编码，雷达无法覆盖。']);
  if (L.model.ok && L.model.base_year && L.model.base_year < '2026') gaps.push(['P1', '模型基期 ' + L.model.base_year + '，2026 年数据尚未接入，推演起点是去年。']);
  if (!L.model.ok && (L.hot.ok || L.signals.ok)) gaps.push(['P3', '没有 GDP 参数，无法与其他区做参数级对比。']);
  if (!gaps.length) gaps.push(['OK', '四层数据齐全且在 7 天内，本区是当前唯一健康的样本。']);
  var gl = el('div', 'reg-gap');
  gaps.forEach(function (g) {
    gl.appendChild(el('div', 'g', '<span class="tag">' + g[0] + '</span><span>' + esc(g[1]) + '</span>'));
  });
  gbox.appendChild(gl);
})();
