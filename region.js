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
    var bars = '', peak = 0, peakDay = '', first = '';
    keys.forEach(function (k) {
      var n = dayMap[k] || 0;
      if (n > peak) { peak = n; peakDay = k; }
      if (n > 0 && !first) first = k;
      var hgt = n > 0 ? Math.min(48, 6 + Math.log2(n + 1) * 9) : 2;
      var cls = n === 0 ? '' : (n >= 20 ? 'hot' : 'on');
      bars += '<i class="' + cls + '" style="height:' + hgt + 'px" title="' + k + ' · ' + n + ' 次"></i>';
    });
    var total = repo.total || 0;
    var row = document.createElement('div'); row.className = 'beat';
    row.innerHTML = '<span class="nm" style="color:var(--ink)">' + esc(r.repo) + '</span>' +
      '<div class="bars">' + bars + '</div>' +
      '<span class="v"><b style="color:' + (total >= 100 ? 'var(--green)' : total >= 20 ? 'var(--yellow)' : 'var(--ink-3)') + '">' + total + '</b></span>';
    box.appendChild(row);
    var note = document.getElementById('beatnote');
    if (repo.ok === false) {
      note.innerHTML = '<p class="note-line">读不到提交历史：' + esc(repo.err || '接口失败') + '</p>';
    } else {
      note.innerHTML = '<p class="note-line">90 天共 <b style="color:var(--ink-2)">' + total + '</b> 次提交' +
        (first ? '，最早一次在 ' + first : '') +
        (peakDay ? '，最猛的一天是 ' + peakDay + '（' + peak + ' 次）' : '') +
        '，最后一次 ' + (repo.last || '—') + '。左侧空白不是没抓到，是那段时间真没动过。柱子只记「这天有没有动代码/数据」，不评价改得好不好。</p>';
    }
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
