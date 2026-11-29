/* 惠州情报雷达 · 门户（索引入口）
   本页只回答「哪个区还活着、点进去看什么」，细节全部下沉到各区独立页 /{id}/ */
(function () {
  var COLORS = { green: '#2ee59d', yellow: '#ffb238', red: '#ff5c47', none: '#3d4756' };
  var GROUP = {
    c5: { label: '5 个县区', note: '同一套 GDP 推演口径，可直接横向比', cls: '' },
    f2: { label: '2 个功能区', note: '统计体系不同，不能与县区直接比数字', cls: 'func' },
    ext: { label: '扩展对象', note: '全市 / 镇 / 云实验室，口径各不相同', cls: 'ext' }
  };

  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]; }); }

  function ring(segs, size, top, bot) {
    var r = size / 2 - 12, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r, off = 0, out = '';
    segs.forEach(function (s) {
      if (s.v <= 0) return;
      var len = C * s.v;
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + s.c +
        '" stroke-width="10" stroke-dasharray="' + (len - 2) + ' ' + (C - len + 2) +
        '" stroke-dashoffset="' + (-off) + '" opacity="' + (s.o || 1) + '"/>';
      off += len;
    });
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#1b2531" stroke-width="10"/>' + out +
      '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" fill="#e7edf7" font-size="27" font-weight="700" font-family="ui-monospace,Menlo,monospace">' + top + '</text>' +
      '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" fill="#5b6879" font-size="10">' + bot + '</text></svg>';
  }

  function hero(d) {
    document.getElementById('stamp').textContent = '生成 ' + d.generated_at;
    var rs = d.regions;
    var alive = rs.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days <= 7; });
    var sig = rs.filter(function (r) { return r.layers.signals.ok; });
    var dead = rs.filter(function (r) { return !r.layers.hot.ok; });

    document.getElementById('verdict').innerHTML =
      '10 个对象，<span class="em">只 ' + sig.length + ' 路</span>在产硬信号';
    document.getElementById('verdictSub').innerHTML =
      '这一页是索引。每个县区、功能区都有自己的独立雷达页，点进去只看它自己那四层数据。' +
      '现在 ' + alive.length + ' 个还在 7 天内更新，' + dead.length + ' 个一层数据都没有。';

    document.getElementById('gauge').innerHTML = ring([
      { v: alive.length / rs.length, c: COLORS.green },
      { v: (rs.length - alive.length - dead.length) / rs.length, c: COLORS.yellow },
      { v: dead.length / rs.length, c: COLORS.none, o: .5 }
    ], window.innerWidth < 680 ? 140 : 182, alive.length + '/' + rs.length, '7 天内');

    [['县区', '5', COLORS.green], ['功能区', '2', COLORS.yellow],
     ['硬信号', sig.length + ' / 10', COLORS.red], ['基点 2025', '6 份', COLORS.yellow]]
      .forEach(function (c) {
        document.getElementById('chips').appendChild(el('span', 'chip',
          '<span class="d" style="background:' + c[2] + '"></span>' + c[0] + ' <b>' + c[1] + '</b>'));
      });
  }

  function nodeCard(r) {
    var L = r.layers;
    var g = ZONES.c5.ids.indexOf(r.id) >= 0 ? 'c5' : (ZONES.f2.ids.indexOf(r.id) >= 0 ? 'f2' : 'ext');
    var a = el('a', 'node ' + GROUP[g].cls);
    a.href = r.id + '/';

    var dots = ['signals', 'hot', 'life', 'model'].map(function (k) {
      return '<i style="background:' + COLORS[L[k].color] + '" title="' + k + '"></i>';
    }).join('');

    var stats = [];
    stats.push('<span>信号 <b style="color:' + COLORS[L.signals.color] + '">' + (L.signals.ok ? (L.signals.count || 1) : 0) + '</b></span>');
    stats.push('<span>话题 <b style="color:' + COLORS[L.hot.color] + '">' + (L.hot.ok ? L.hot.days + '天' : '—') + '</b></span>');
    if (L.model.ok) stats.push('<span>基期 <b style="color:' + COLORS[L.model.color] + '">' + (L.model.base_year || '—') + '</b></span>');

    var mini = '';
    if (L.model.ok && L.model.base != null && L.model.target) {
      var pct = Math.min(100, L.model.base / L.model.target * 100);
      mini = '<div class="minitrack"><i style="width:' + pct + '%"></i></div>';
    }

    a.innerHTML =
      '<div class="node-t"><h3>' + esc(r.name) + '</h3><span class="l4">' + dots + '</span></div>' +
      '<div class="kind">' + esc(({district:'行政区',county:'县',functional:'功能区',city:'市',town:'镇'})[r.type] || r.type) + ' · ' + esc(r.repo) + '</div>' +
      '<div class="stats">' + stats.join('') + '</div>' + mini;
    return a;
  }

  var ZONES = {
    c5: { ids: ['huicheng', 'huiyang', 'huidong', 'boluo', 'longmen'] },
    f2: { ids: ['zhongkai', 'dayawan'] },
    ext: { ids: ['newzk', 'huizhou', 'lilin'] }
  };

  function nodes(d) {
    var box = document.getElementById('nodes');
    var byId = {};
    d.regions.forEach(function (r) { byId[r.id] = r; });

    ['c5', 'f2', 'ext'].forEach(function (g) {
      var sep = el('div', 'node-sep',
        '<span>' + GROUP[g].label + ' · ' + GROUP[g].note + '</span><div></div>');
      box.appendChild(sep);
      ZONES[g].ids.forEach(function (id) {
        if (byId[id]) box.appendChild(nodeCard(byId[id]));
      });
    });
  }

  function todo(d) {
    var rs = d.regions;
    var items = [];
    var noSig = rs.filter(function (r) { return !r.layers.signals.ok; });
    if (noSig.length) items.push(['P1', noSig.length + ' 个对象没有硬信号探测器',
      noSig.map(function (r) { return r.name; }).join('、') + ' —— 不是没发生事，是没有设备。']);
    var model2025 = rs.filter(function (r) { return r.layers.model.ok && String(r.layers.model.base_year) < '2026'; });
    if (model2025.length) items.push(['P1', model2025.length + ' 份模型参数仍以 2025 为基期',
      '2026 年已过大半，推演起点还停在去年，算出来的是「去年的假设」。']);
    var dead = rs.filter(function (r) { return !r.layers.hot.ok && !r.layers.model.ok; });
    if (dead.length) items.push(['P2', dead.length + ' 个对象没有任何结构化数据',
      dead.map(function (r) { return r.name; }).join('、') + ' —— 页面在，数据接口不在，雷达扫不到。']);
    var stale = rs.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days > 15; });
    if (stale.length) items.push(['P2', stale.length + ' 个对象超过 15 天没更新',
      stale.map(function (r) { return r.name + '（' + r.layers.hot.days + ' 天）'; }).join('、') + '。']);
    items.push(['P3', '仲恺是工业总产值口径',
      '与其他区的 GDP 基期不是同一个东西，任何横向排名都不成立，页面里已单列。']);

    var box = document.getElementById('todo');
    items.forEach(function (it, i) {
      box.appendChild(el('div', 'todo-item',
        '<div class="n">' + String(i + 1).padStart(2, '0') + '</div>' +
        '<div class="body"><h3>' + esc(it[1]) + '</h3><p>' + esc(it[2]) + '</p></div>' +
        '<span class="pri p' + it[0].slice(1).toLowerCase() + '">' + it[0] + '</span>'));
    });
  }

  fetch('data/radar.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      hero(d); nodes(d); todo(d);
    })
    .catch(function (e) {
      document.getElementById('verdict').textContent = '数据加载失败：' + e.message;
    });
})();
