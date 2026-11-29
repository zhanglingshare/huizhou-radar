/* 惠州情报雷达 · 门户（索引入口）
   本页只回答「哪个区还活着、点进去看什么」，细节全部下沉到各区独立页 /{id}/ */
(function () {
  var COLORS = { green: '#2ee59d', yellow: '#ffb238', red: '#ff5c47', none: '#4a5563' };
  var GROUP = {
    c5: { label: '5 个县区', note: '同一套 GDP 推演口径，可直接横向比', cls: '' },
    f2: { label: '2 个功能区', note: '统计体系不同，不能与县区直接比数字', cls: 'func' },
    ext: { label: '扩展对象', note: '全市 / 镇 / 云实验室，口径各不相同', cls: 'ext' }
  };
  var ZONES = {
    c5: { ids: ['huicheng', 'huiyang', 'huidong', 'boluo', 'longmen'] },
    f2: { ids: ['zhongkai', 'dayawan'] },
    ext: { ids: ['newzk', 'huizhou', 'lilin'] }
  };

  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]; }); }

  /* 数据层得分：信号 3 / 话题 2 / 模型 1 */
  function score(r) {
    var L = r.layers, s = 0;
    if (L.signals && L.signals.ok) s += 3;
    if (L.hot && L.hot.ok) s += 2;
    if (L.model && L.model.ok) s += 1;
    return s;
  }
  function tone(r) {
    if (r.layers.signals && r.layers.signals.ok) return COLORS.green;
    if (r.layers.hot && r.layers.hot.ok) return COLORS.yellow;
    return COLORS.none;
  }

  /* ---------------- 首屏雷达盘 ---------------- */
  /* 角度按分组扇区排：县区在下半，功能区在右上，扩展在左上 */
  var ANGLE = {
    huicheng: 196, huiyang: 226, huidong: 256, boluo: 288, longmen: 316,
    zhongkai: 22, newzk: 52, dayawan: 82,
    huizhou: 122, lilin: 152
  };
  /* 盘上只用短名，全名留给节点卡 */
  var SHORT = {
    huicheng: '惠城', huiyang: '惠阳', huidong: '惠东', boluo: '博罗', longmen: '龙门',
    zhongkai: '仲恺', dayawan: '大亚湾', newzk: '云实验室', huizhou: '全市', lilin: '沥林'
  };

  function scope(d) {
    var S = 420, cx = S / 2, cy = S / 2, R = 188;
    var rs = d.regions, byId = {};
    rs.forEach(function (r) { byId[r.id] = r; });

    var svg = '';
    /* 外圈外 72 根短刻度，仪器感 */
    for (var a = 0; a < 360; a += 5) {
      var len = (a % 30 === 0) ? 7 : 4;
      var rad = (a - 90) * Math.PI / 180;
      var x1 = cx + Math.cos(rad) * R, y1 = cy + Math.sin(rad) * R;
      var x2 = cx + Math.cos(rad) * (R + len), y2 = cy + Math.sin(rad) * (R + len);
      svg += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) +
        '" y2="' + y2.toFixed(1) + '" stroke="rgba(255,255,255,' + (a % 30 === 0 ? '.16' : '.07') + ')" stroke-width="1"/>';
    }
    /* 同心环 */
    [0.32, 0.56, 0.80, 1].forEach(function (k, i) {
      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R * k).toFixed(1) +
        '" fill="none" stroke="rgba(46,229,157,' + (i === 3 ? '.22' : '.09') + ')" stroke-width="' + (i === 3 ? 1.6 : 1) + '"/>';
    });
    /* 十字准线 */
    svg += '<line x1="' + cx + '" y1="' + (cy - R) + '" x2="' + cx + '" y2="' + (cy + R) + '" stroke="rgba(46,229,157,.14)" stroke-width="1"/>';
    svg += '<line x1="' + (cx - R) + '" y1="' + cy + '" x2="' + (cx + R) + '" y2="' + cy + '" stroke="rgba(46,229,157,.14)" stroke-width="1"/>';
    /* 盘心读数 */
    var sigN = rs.filter(function (r) { return r.layers.signals && r.layers.signals.ok; }).length;
    svg += '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="27" font-weight="800" ' +
      'fill="#e7edf7" letter-spacing="-1.2" font-family="ui-monospace,Menlo,monospace" class="ctr">' + sigN + '/' + rs.length + '</text>';
    svg += '<text x="' + cx + '" y="' + (cy + 20) + '" text-anchor="middle" font-size="8.5" ' +
      'fill="rgba(148,161,181,.72)" letter-spacing="2.4" font-family="ui-monospace,Menlo,monospace" class="ctr">ONLINE</text>';

    /* 对象点 */
    rs.forEach(function (r, i) {
      var ang = ANGLE[r.id];
      if (ang == null) ang = 20 + i * 34;
      var s = score(r);
      var rad = 0;
      if (s === 0) rad = 52;
      else if (s <= 2) rad = 92;
      else if (s <= 3) rad = 118;
      else rad = 178;
      var t = (ang - 90) * Math.PI / 180;
      var x = cx + Math.cos(t) * rad, y = cy + Math.sin(t) * rad;
      var c = tone(r);
      var dim = s === 0;
      var halo = dim ? 9 : (s >= 6 ? 15 : 12);

      if (!dim) {
        svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + halo +
          '" fill="' + c + '" opacity=".10"/>';
        svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (halo * 0.66) +
          '" fill="none" stroke="' + c + '" stroke-width="1" opacity=".28"/>';
      }
      svg += '<g class="pt" style="animation-delay:' + (i * 240) + 'ms">' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (dim ? 3.2 : 4.6) +
        '" fill="' + c + '" opacity="' + (dim ? '.55' : '1') + '"/>' +
        (s >= 6 ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.6" fill="' + c +
          '" opacity=".9" transform="scale(1)" filter="url(#g1)"/>' : '') +
        '</g>';

      /* 标签：垂直挂在点的上下，绝不左右铺开，避免互撞 */
      var below = Math.sin(t) > 0.05;
      if (rad > 150) below = true;          /* 外圈点一律挂内侧 */
      var ly = y + (below ? 16 : -12);
      svg += '<text x="' + x.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" ' +
        'font-size="10.5" font-weight="' + (s >= 3 ? 600 : 400) + '" ' +
        'fill="' + (dim ? 'rgba(148,161,181,.42)' : 'rgba(231,237,247,.88)') +
        '" font-family="-apple-system,PingFang SC,sans-serif">' + esc(SHORT[r.id] || r.name) + '</text>';
    });

    var box = document.getElementById('scope');
    box.innerHTML = '<svg viewBox="0 0 ' + S + ' ' + S + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><filter id="g1"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/></feMerge></filter></defs>' +
      svg + '</svg><div class="sweep"></div>';
  }

  /* ---------------- 首屏文案 ---------------- */
  function hero(d) {
    document.getElementById('stamp').textContent = '生成 ' + d.generated_at;
    var rs = d.regions;
    var alive = rs.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days <= 7; });
    var sig = rs.filter(function (r) { return r.layers.signals.ok; });
    var dead = rs.filter(function (r) { return !r.layers.hot.ok; });
    var bare = rs.length - sig.length - dead.length;

    document.getElementById('verdict').innerHTML =
      '10 个对象，<span class="em">只 ' + sig.length + ' 路</span>在产硬信号';
    document.getElementById('verdictSub').innerHTML =
      '每个县区、功能区各有独立雷达页，点进去只看它自己那四层数据。现在 ' +
      '<b>' + sig.length + ' 路</b>在产硬信号，<b>' + bare + ' 个</b>只有话题层、探测器还没装，' +
      '<b>' + dead.length + ' 个</b>一层数据都没有；只有 ' + alive.length + ' 个对象的话题是 7 天内的。';

    document.getElementById('scopeCap').innerHTML =
      '<b>' + sig.length + ' / ' + rs.length + '</b> 在产硬信号　·　' + bare + ' 个只有话题层　·　' + dead.length + ' 个零数据' +
      '<span class="howto"><br>半径＝数据层厚度（信号 3 / 话题 2 / 模型 1）　·　角度＝分组扇区</span>';

    [['县区', '5', COLORS.green], ['功能区', '2', COLORS.yellow],
     ['硬信号', sig.length + ' / 10', COLORS.red], ['基点 2025', '6 份', COLORS.yellow]]
      .forEach(function (c) {
        document.getElementById('chips').appendChild(el('span', 'chip',
          '<span class="d" style="background:' + c[2] + '"></span>' + c[0] + ' <b>' + c[1] + '</b>'));
      });
  }

  /* ---------------- 00 冲突卡 ---------------- */
  /* 每个区挑一对真正在打架的指标，数字直接从 signals 里取，不写死 */
  var CONFLICT = [
    { id: 'huiyang', a: '工业投资', b: '规上工业', read: '投资在冲，产出没跟。<b>69.9% 的钱进去了，增加值只动了 0.5%</b>——中间差的是达产滞后期，还是项目没真正落地，现在分不清。' },
    { id: 'boluo', a: '工业投资', b: 'GDP', read: '投资腰斩，GDP 还在涨。<b>增量不是从新投资来的</b>，是存量产能在撑。这个结构撑不了两年。' },
    { id: 'huidong', a: '固定资产', b: 'GDP', read: '投资、消费、房地产三条线一起往下，<b>GDP 还能站住 1.3%</b>——靠的是去年已经建成的产能，不是在投的钱。' }
  ];

  function pickPct(r, kw) {
    var out = null;
    (r.items || []).forEach(function (it) {
      if (out) return;
      if ((it.t || '').indexOf(kw) < 0) return;
      var raw = String(it.v || '') + ' · ' + String(it.t || '');
      var m = /[+\-−]?\d+(?:\.\d+)?\s*%/.exec(raw);
      if (m) out = { t: it.t, raw: m[0].replace(/\s/g, ''), n: parseFloat(m[0].replace('−', '-').replace('+', '')) };
    });
    return out;
  }

  function conflicts(d) {
    var box = document.getElementById('conflicts');
    var byId = {};
    d.regions.forEach(function (r) { byId[r.id] = r; });
    var shown = 0;

    CONFLICT.forEach(function (c) {
      var r = byId[c.id]; if (!r) return;
      var A = pickPct(r, c.a), B = pickPct(r, c.b);
      if (!A || !B) return;
      shown++;
      var cls = A.n >= 0 ? 'up' : 'dn';
      box.appendChild(el('div', 'cf', '' +
        '<div class="who"><b>' + esc(r.name) + '</b> · ' + esc(r.repo.split('-')[0].toUpperCase()) + '</div>' +
        '<div class="pair">' +
          '<span class="num ' + cls + '">' + esc(A.raw) + '</span>' +
          '<span class="vs">↔</span>' +
          '<span class="num ' + (B.n >= 0 ? 'up' : 'dn') + '">' + esc(B.raw) + '</span>' +
        '</div>' +
        '<div class="lab">' + esc(A.t) + '　／　' + esc(B.t) + '</div>' +
        '<div class="read">' + c.read + '</div>'));
    });

    if (!shown) box.appendChild(el('div', 'empty-line',
      '<b>今天没有成对的同比数据。</b>冲突卡要两个同区指标同时带百分比才成立，现在达不到。'));
  }

  /* ---------------- 01 节点矩阵 ---------------- */
  function nodeCard(r) {
    var L = r.layers;
    var g = ZONES.c5.ids.indexOf(r.id) >= 0 ? 'c5' : (ZONES.f2.ids.indexOf(r.id) >= 0 ? 'f2' : 'ext');
    var a = el('a', 'node ' + GROUP[g].cls);
    a.href = r.id + '/';
    var s = score(r);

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
      mini = '<div class="minitrack"><i style="width:' + pct + '%"></i></div>' +
        '<div class="mininote">' + L.model.base + ' / ' + L.model.target + ' 亿 · 推演进度 ' + pct.toFixed(0) + '%</div>';
    }

    a.setAttribute('data-s', s);
    a.innerHTML =
      '<div class="node-t"><h3>' + esc(r.name) + '</h3><span class="l4">' + dots + '</span></div>' +
      '<div class="kind">' + esc(({district:'行政区',county:'县',functional:'功能区',city:'市',town:'镇'})[r.type] || r.type) + ' · ' + esc(r.repo) + '</div>' +
      '<div class="stats">' + stats.join('') + '</div>' + mini;
    return a;
  }

  function nodes(d) {
    var box = document.getElementById('nodes');
    var byId = {};
    d.regions.forEach(function (r) { byId[r.id] = r; });

    ['c5', 'f2', 'ext'].forEach(function (g) {
      var sep = el('div', 'node-sep',
        '<span>' + GROUP[g].label + ' · ' + GROUP[g].note + '</span><div></div>');
      box.appendChild(sep);
      ZONES[g].ids.forEach(function (id, i) {
        if (!byId[id]) return;
        var card = nodeCard(byId[id]);
        /* 6 栏栅格：县区前 3 张各占 2 栏、后 2 张各占 3 栏；功能区各占 3 栏；扩展各占 2 栏 —— 每行都填满 */
        card.className += ' ' + (g === 'c5' ? (i < 3 ? 's2' : 's3') : (g === 'f2' ? 's3' : 's2'));
        box.appendChild(card);
      });
    });
  }

  /* ---------------- 02 心跳热力格 ---------------- */
  function renderBeats(d, h) {
    var box = document.getElementById('beats');
    var days = h.window_days || 90;
    var today = new Date();
    var keys = [];
    for (var i = days - 1; i >= 0; i--) {
      keys.push(new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10));
    }
    var byId = {};
    d.regions.forEach(function (r) { byId[r.id] = r; });
    var order = ZONES.c5.ids.concat(ZONES.f2.ids, ZONES.ext.ids);

    order.forEach(function (id) {
      var r = byId[id]; if (!r) return;
      var hd = h.repos[id] || {};
      var dayMap = hd.days || {};
      var total = hd.total || 0;
      var cells = '';
      keys.forEach(function (k) {
        var n = dayMap[k] || 0;
        var lv = n === 0 ? 0 : n <= 2 ? 1 : n <= 9 ? 2 : n <= 49 ? 3 : 4;
        cells += '<i class="' + (lv ? 'l' + lv : '') + '" title="' + k + ' · ' + n + ' 次"></i>';
      });
      var row = el('div', 'heat' + (total ? '' : ' off'));
      var lastTxt = hd.last ? hd.last.slice(5) : '—';
      row.innerHTML = '<span class="nm">' + esc(r.name) + '</span>' +
        '<div class="cells">' + cells + '</div>' +
        '<span class="v"><b style="color:' + (total >= 100 ? 'var(--green)' : total >= 20 ? 'var(--yellow)' : 'var(--ink-3)') + '">' +
        total + (hd.capped ? '+' : '') + '</b> · ' + lastTxt + '</span>';
      box.appendChild(row);
    });
  }

  /* ---------------- 03 分歧图（按区分组） ---------------- */
  function renderDeltas(d) {
    var box = document.getElementById('deltas');

    var groups = [];

    d.regions.forEach(function (r) {
      var found = [];
      (r.items || []).forEach(function (it) {
        var raw = String(it.v || '') + ' ' + String(it.t || '');
        var m = /([+\-−]?\d+(?:\.\d+)?)\s*%/.exec(raw);
        if (!m) return;
        var num = parseFloat(m[1].replace('−', '-').replace('+', ''));
        if (isNaN(num)) return;
        found.push({ label: it.t, v: num, raw: m[0].replace(/\s/g, '') });
      });
      if (found.length) groups.push({ r: r, items: found });
    });

    if (!groups.length) {
      box.appendChild(el('div', 'empty-line',
        '<b>现在没有可画的同比数据。</b>需要各区信号里带百分比指标，目前只有博罗有。'));
      return;
    }

    function mk(v, gmax) { return 50 + 50 * Math.sign(v) * Math.sqrt(Math.abs(v) / gmax); }

    groups.forEach(function (g) {
      var gmax = Math.max.apply(null, g.items.map(function (i) { return Math.abs(i.v); }));
      if (!gmax) gmax = 1;
      var wrap = el('div', 'dg');
      var neg = g.items.filter(function (i) { return i.v < 0; }).length;
      wrap.appendChild(el('div', 'dg-h',
        '<b>' + esc(g.r.name) + '</b><em>' + g.items.length + ' 项</em>' +
        '<span>轴 ±' + (Math.round(gmax * 10) / 10) + '%　·　' + (neg ? neg + ' 项为负' : '全部为正') + '</span>'));

      /* 轴：每组自己的满量程，组内可比，组间不比 */
      var ks = [-gmax, -gmax / 2, 0, gmax / 2, gmax];
      var ticks = '';
      ks.forEach(function (k) {
        var lab = Math.abs(k) >= 10 ? Math.round(k) : (Math.round(k * 10) / 10);
        ticks += '<span style="left:' + mk(k, gmax).toFixed(2) + '%">' + (lab > 0 ? '+' : '') + lab + '</span>';
      });
      wrap.appendChild(el('div', 'daxis',
        '<div class="lbl">指标</div><div class="ticks">' + ticks + '</div><div class="lbl">同比</div>'));

      var grid = '';
      [-gmax / 2, gmax / 2].forEach(function (k) {
        grid += '<div class="gl" style="left:' + mk(k, gmax).toFixed(2) + '%"></div>';
      });

      g.items.forEach(function (it) {
        var w = Math.abs(mk(it.v, gmax) - 50);
        var row = el('div', 'drow');
        row.innerHTML = '<span class="k">' + esc(it.label) + '</span>' +
          '<div class="tr">' + grid + '<div class="base"></div>' +
          '<div class="bar ' + (it.v >= 0 ? 'pos' : 'neg') + '" style="width:' + w.toFixed(2) + '%"></div></div>' +
          '<span class="val ' + (it.v >= 0 ? 'pos' : 'neg') + '">' + esc(it.raw) + '</span>';
        wrap.appendChild(row);
      });

      box.appendChild(wrap);
    });

    box.appendChild(el('div', 'note-line',
      '每组用自己的满量程，组内可比、组间不比；条长用平方根压缩，否则 4.1% 会缩成一条线。看方向与量级，不要比面积。'));
  }

  /* ---------------- 04 断点 ---------------- */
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

  Promise.all([
    fetch('data/radar.json', { cache: 'no-store' }).then(function (r) { return r.json(); }),
    fetch('data/history.json', { cache: 'no-store' }).then(function (r) { return r.json(); })
  ])
    .then(function (a) {
      var d = a[0], h = a[1];
      hero(d); scope(d); conflicts(d); nodes(d); renderBeats(d, h); renderDeltas(d); todo(d);
    })
    .catch(function (e) {
      document.getElementById('verdict').textContent = '数据加载失败：' + e.message;
    });
})();
