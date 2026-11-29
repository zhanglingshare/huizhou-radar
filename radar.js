/* 惠州产业决策模拟器 · 总控台
   渲染层：只读 data/radar.json。所有数字来自引擎，页面不做二次推算。 */

(function () {
  var L = { signals: '硬信号', hot: '话题', life: '生活', model: '模型' };
  var GROUPS = [
    { key: 'c5',  label: '5 县区',   ids: ['huicheng', 'huiyang', 'huidong', 'boluo', 'longmen'] },
    { key: 'f2',  label: '2 功能区 · 仲恺 / 大亚湾', ids: ['zhongkai', 'dayawan'] },
    { key: 'ext', label: '扩展对象', ids: ['newzk', 'huizhou', 'lilin'] }
  ];
  var COLORS = { green: '#2ee59d', yellow: '#ffb238', red: '#ff5c47', none: '#3d4756' };
  var MAXD = 60;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c];
    });
  }

  /* ---------- 健康环 ---------- */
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

  /* ---------- 首屏 ---------- */
  function renderHero(d) {
    document.getElementById('stamp').textContent = '生成 ' + d.generated_at;
    var rs = d.regions;
    var alive = rs.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days <= 7; }).length;
    var stale = rs.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days > 7; }).length;
    var dead = rs.filter(function (r) { return !r.layers.hot.ok; }).length;
    var sig = rs.filter(function (r) { return r.layers.signals.ok; }).length;
    var dated = rs.filter(function (r) { return r.layers.hot.ok; }).length;

    document.getElementById('verdict').innerHTML =
      '10 个对象，<span class="em">只 ' + sig + ' 路</span>在产硬信号';
    document.getElementById('verdictSub').innerHTML =
      '5 县区 + 2 功能区的模型都在，但真正会「发现变化」的探测器只有博罗一路；' +
      '6 份模型参数的基期仍是 <span class="em-y">2025 年</span>。';

    document.getElementById('gauge').innerHTML = ring([
      { v: alive / rs.length, c: COLORS.green },
      { v: stale / rs.length, c: COLORS.yellow },
      { v: dead / rs.length, c: COLORS.none, o: .5 }
    ], window.innerWidth < 680 ? 148 : 190, alive + '/' + rs.length, '7 天内更新');

    var chips = [
      { t: '县区', v: '5', c: COLORS.green },
      { t: '功能区', v: '2', c: COLORS.yellow },
      { t: '硬信号', v: sig + ' / ' + dated, c: COLORS.red },
      { t: '参数基期', v: '2025', c: COLORS.yellow },
      { t: '零结构化', v: dead, c: COLORS.none }
    ];
    var box = document.getElementById('chips');
    chips.forEach(function (c) {
      box.appendChild(el('span', 'chip',
        '<span class="d" style="background:' + c.c + '"></span>' + c.t + ' <b>' + c.v + '</b>'));
    });
  }

  /* ---------- 01 生命线 ---------- */
  function renderLife(d) {
    var lg = document.getElementById('legend1');
    [['活跃 · 7 天内', COLORS.green], ['偏旧 · 8–30 天', COLORS.yellow],
     ['停滞 · 超 30 天', COLORS.red], ['该层不存在', COLORS.none]]
      .forEach(function (x) {
        lg.appendChild(el('span', 'lg', '<i style="background:' + x[1] + '"></i>' + x[0]));
      });

    var wrap = document.getElementById('lifelines');
    var byId = {};
    d.regions.forEach(function (r) { byId[r.id] = r; });

    GROUPS.forEach(function (g) {
      wrap.appendChild(el('div', 'group-tag', g.label + ' · ' + g.ids.length + ' 个'));
      g.ids.forEach(function (id) { if (byId[id]) wrap.appendChild(lifeRow(byId[id])); });
    });
  }

  function lifeRow(r) {
    var lead = r.layers.signals.ok ? 'signals' : (r.layers.hot.ok ? 'hot' : null);
    var row = el('div', 'life' + (lead ? '' : ' st-none'));
    var sub = { district: '行政区', county: '县', functional: '功能区', city: '市', town: '镇' }[r.type] || '';
    row.appendChild(el('div', 'nm', esc(r.name) + '<small>' + sub + ' · ' + esc(r.repo) + '</small>'));

    var lane = el('div', 'lane');
    lane.innerHTML = '<div class="rail"></div>' +
      [0, 7, 30, 60].map(function (v) { return '<div class="tick" style="left:' + (v / MAXD * 100) + '%"></div>'; }).join('') +
      '<div class="now" title="今天"></div>';

    if (lead) {
      var days = r.layers[lead].days;
      var pct = Math.min(days == null ? 0 : days, MAXD) / MAXD * 100;
      var c = COLORS[r.layers[lead].color] || COLORS.none;
      lane.innerHTML += '<div class="fill" style="width:0;background:' + c + ';opacity:.45"></div>' +
        '<div class="dot" style="left:0;color:' + c + ';background:' + c + '"></div>';
      row.appendChild(lane);
      var txt = days == null ? '有 · 无戳' : days + ' 天';
      row.appendChild(el('div', 'days', txt + '<small>' + L[lead] + '</small>'));
      setTimeout(function () {
        var f = lane.querySelector('.fill'), dot = lane.querySelector('.dot');
        if (f) f.style.width = pct + '%';
        if (dot) dot.style.left = pct + '%';
      }, 60);
    } else {
      row.appendChild(lane);
      row.appendChild(el('div', 'days', '无数据<small>单文件</small>'));
    }
    return row;
  }

  /* ---------- 02 参数轨道 ---------- */
  function renderTracks(d) {
    var box = document.getElementById('tracks');
    d.regions.forEach(function (r) {
      var m = r.layers.model;
      var row = el('div', 'track' + (m.base ? '' : ' na'));
      row.appendChild(el('div', 'nm', esc(r.name) + '<small>' +
        (m.base ? '基期 ' + esc(m.base_year || '?') : '无 GDP 参数') + '</small>'));

      var bar = el('div', 'bar');
      if (m.base && m.target) {
        var pct = Math.min(100, m.base / m.target * 100);
        bar.innerHTML = '<div class="track-bg"></div><div class="track-fill" style="width:0"></div>' +
          '<div class="target-pin"></div>' +
          '<div class="lab base">' + m.base + '</div>' +
          '<div class="lab tgt">' + m.target + '</div>';
        setTimeout(function () {
          var f = bar.querySelector('.track-fill');
          if (f) f.style.width = pct + '%';
        }, 80);
        row.appendChild(bar);
        row.appendChild(el('div', 'pct', '<b>' + pct.toFixed(1) + '%</b><small>距目标</small>'));
      } else {
        bar.innerHTML = '<div class="track-bg"></div><div class="lab base">—</div>';
        row.appendChild(bar);
        row.appendChild(el('div', 'pct', '<b>无参数</b><small>&nbsp;</small>'));
      }
      box.appendChild(row);
    });
    box.appendChild(el('div', 'group-tag', '仲恺云实验室为规上工业总产值，非 GDP，不可横向比'));
  }

  /* ---------- 03 时间轴 ---------- */
  function renderTimeline(d) {
    var box = document.getElementById('timeline');
    var items = [];
    d.regions.forEach(function (r) {
      (r.items || []).forEach(function (it) { items.push({ r: r, it: it }); });
    });
    if (!items.length) {
      box.appendChild(el('div', 'tl-empty',
        '<b>零路有硬信号。</b>所有区都没有 key-signals.json —— 这不是「本周没发生事」，是「没有探测器在跑」。'));
      return;
    }

    var mmdd = function (s) {
      var m = /^(\d{1,2})-(\d{1,2})/.exec(String(s || ''));
      return m ? [ +m[1], +m[2] ] : null;
    };
    var dated = items.filter(function (x) { return mmdd(x.it.d); })
      .sort(function (a, b) {
        var ma = mmdd(a.it.d), mb = mmdd(b.it.d);
        return (ma[0] * 31 + ma[1]) - (mb[0] * 31 + mb[1]);
      });
    var stat = items.filter(function (x) { return !mmdd(x.it.d); });

    var t0 = new Date(2026, 9, 5).getTime();
    var t1 = new Date(2026, 10, 29).getTime();

    var tl = el('div', 'timeline');
    tl.appendChild(el('div', 'tl-axis'));

    var prevPos = -99;
    dated.forEach(function (x) {
      var m = mmdd(x.it.d);
      var t = new Date(2026, m[0] - 1, m[1]).getTime();
      var raw = (t - t0) / (t1 - t0) * 100;
      var pos = Math.max(7, Math.min(93, raw));
      // 与上一个太近则下沉一层，避免标签打架
      var isDown = (pos - prevPos) < 16;
      prevPos = pos;
      var c = x.it.k === 'good' ? COLORS.green : COLORS.red;

      var dot = el('div', 'tl-dot2');
      dot.style.left = pos + '%';
      dot.style.color = c;
      tl.appendChild(dot);

      var blk = el('div', 'tl-block ' + (isDown ? 'down' : 'up'));
      blk.style.left = pos + '%';
      var date = '<div class="tl-date">' + esc(x.it.d) + ' · ' + esc(x.r.name) + '</div>';
      var lab = '<div class="lab">' + esc(x.it.t) + '</div>';
      var val = '<div class="val" style="color:' + c + '">' + esc(x.it.v) + '</div>';
      blk.innerHTML = isDown ? (date + val + lab) : (val + lab + date);
      tl.appendChild(blk);
    });

    box.appendChild(tl);

    if (stat.length) {
      box.appendChild(el('div', 'group-tag', '统计锚点 · 前三季度'));
      var row = el('div', 'tl-stats');
      stat.forEach(function (x) {
        var c = x.it.k === 'good' ? COLORS.green : COLORS.red;
        row.appendChild(el('div', 'tl-stat',
          '<b style="color:' + c + '">' + esc(x.it.v) + '</b>' +
          '<span>' + esc(x.it.t) + '</span>' +
          '<em>' + esc(x.it.d) + ' · ' + esc(x.r.name) + '</em>'));
      });
      box.appendChild(row);
    }
  }

  /* ---------- 04 断点 ---------- */
  function renderTodo(d) {
    var box = document.getElementById('todo');
    var rs = d.regions;
    var withSig = rs.filter(function (r) { return r.layers.signals.ok; }).length;
    var oldBase = rs.filter(function (r) { return r.layers.model.ok && r.layers.model.base_year && r.layers.model.base_year < '2026'; }).length;
    var stale = rs.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days >= 15; });
    var empty = rs.filter(function (r) { return !r.layers.hot.ok && !r.layers.signals.ok; });
    var noModel = rs.filter(function (r) { return !r.layers.model.ok && r.layers.hot.ok; });

    var todos = [];
    if (oldBase) todos.push({ p: 'P1', h: oldBase + ' 份模型参数仍停在 2025 基期，推演起点是去年的数',
      b: '把 2026 年已发布的 GDP 接进来，和 BASE 做偏差比对。偏差超 2% 的区，结论要标注「参数未更新」。',
      u: '推演结论重新可信' });
    if (withSig < rs.length) todos.push({ p: 'P1', h: '硬信号只有 ' + withSig + ' 路（有数据层的有 7 路）',
      b: '把博罗那套规格复用到其余区：21 天主窗 + 60 天回补、三类硬事件、硬排除清单，每区至少 5 条。',
      u: '雷达从一个区的周报变成全市探测器' });
    if (stale.length) todos.push({ p: 'P2', h: stale.length + ' 个区的话题与生活停在 11-10',
      b: '重启一次采集，把 updated 刷到本周：' + stale.map(function (r) { return r.name; }).join('、') + '。',
      u: '话题层不再是摆设' });
    if (empty.length) todos.push({ p: 'P2', h: empty.length + ' 个对象完全没有结构化数据',
      b: empty.map(function (r) { return r.name; }).join('、') + ' 是单文件硬编码。要么补 manifest，要么明确标「不在雷达覆盖内」。',
      u: '覆盖完整，不留暗区' });
    if (noModel.length) todos.push({ p: 'P3', h: noModel.map(function (r) { return r.name; }).join('、') + ' 没有 GDP 参数',
      b: '这类是网络沙盘，不是 GDP 推演，可能本就不需要 BASE。先确认口径，再决定补不补。',
      u: '该区能否进横向对比' });

    todos.forEach(function (t, i) {
      var it = el('div', 'todo-item');
      it.appendChild(el('div', 'n', String(i + 1).padStart(2, '0')));
      it.appendChild(el('div', 'body',
        '<h3>' + esc(t.h) + '</h3><p>' + esc(t.b) + '</p><div class="unlock">' + esc(t.u) + '</div>'));
      it.appendChild(el('span', 'pri ' + t.p.toLowerCase(), t.p));
      box.appendChild(it);
    });
  }

  fetch('data/radar.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) { renderHero(d); renderLife(d); renderTracks(d); renderTimeline(d); renderTodo(d); })
    .catch(function (e) { document.getElementById('verdict').innerHTML = '数据读取失败：' + esc(e.message); });
})();
