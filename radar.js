/* 惠州八区情报雷达 · 渲染层
   只读 data/radar.json，不计算、不补数、不猜。 */

(function () {
  var LAYER_LABELS = {
    signals: '硬信号',
    hot: '话题',
    life: '生活',
    model: '模型基期'
  };
  var GROUP_LABELS = {
    comprehensive: '综合型',
    eco: '生态农业型',
    industrial: '工业型',
    city: '全市',
    town: '镇域'
  };
  var TYPE_LABELS = { district: '行政区', county: '县', functional: '功能区', city: '市', town: '镇' };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function cellHtml(layer, key) {
    if (!layer) return '<span class="cell none"><span class="cd"></span>无</span>';
    if (!layer.ok) return '<span class="cell none"><span class="cd"></span>无</span>';
    var d = layer.days;
    var txt = d == null ? '有 · 无时间戳' : (d === 0 ? '今天' : d + ' 天');
    var extra = '';
    if (key === 'model' && layer.base) {
      txt = (layer.base_year || '?') + ' 基期';
    }
    if (layer.count) extra = ' <span class="muted">' + layer.count + ' 条</span>';
    return '<span class="cell ' + layer.color + '"><span class="cd"></span>' + txt + extra + '</span>';
  }

  function renderKpis(d) {
    var regions = d.regions;
    var withSignal = regions.filter(function (r) { return r.layers.signals.ok; }).length;
    var stale = regions.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days >= 15; }).length;
    var models = regions.filter(function (r) { return r.layers.model.ok; }).length;
    var oldBase = regions.filter(function (r) { return r.layers.model.ok && r.layers.model.base_year && r.layers.model.base_year < '2026'; }).length;
    var empty = regions.filter(function (r) { return !r.layers.hot.ok && !r.layers.signals.ok; }).length;

    var items = [
      { n: regions.length, l: '个决策对象被扫描', c: 'n-plain', tag: '5 区县 · 2 功能区 · 1 市 · 1 镇 · 1 云实验室' },
      { n: withSignal, l: '路有硬信号产出', c: withSignal <= 1 ? 'n-red' : 'n-plain', tag: '分母 ' + regions.filter(function(r){return r.layers.hot.ok;}).length + ' 路（有数据层）' },
      { n: stale, l: '个区数据停在 11-10', c: stale >= 3 ? 'n-yellow' : 'n-plain', tag: '已 19 天' },
      { n: oldBase, l: '份模型参数基期仍为 2025', c: oldBase > 0 ? 'n-yellow' : 'n-green', tag: '共 ' + models + ' 份参数' },
      { n: empty, l: '个对象零结构化数据', c: empty > 0 ? 'n-red' : 'n-plain', tag: '单文件硬编码' }
    ];
    var box = document.getElementById('kpis');
    box.innerHTML = '';
    items.forEach(function (it) {
      var k = el('div', 'kpi');
      k.appendChild(el('div', 'n ' + it.c, String(it.n)));
      k.appendChild(el('div', 'l', it.l));
      k.appendChild(el('div', 'tag muted', it.tag));
      box.appendChild(k);
    });
  }

  function renderMatrix(d) {
    var box = document.getElementById('matrix');
    var head = el('div', 'mrow head');
    head.innerHTML = '<div class="mcell head">区域</div><div class="mcell head">类型</div>' +
      '<div class="mcell head">硬信号</div><div class="mcell head">话题</div>' +
      '<div class="mcell head">生活</div><div class="mcell head">模型</div><div class="mcell head">状态</div>';
    box.appendChild(head);

    d.regions.forEach(function (r) {
      var row = el('div', 'mrow');
      var sub = (TYPE_LABELS[r.type] || '') + ' · ' + (GROUP_LABELS[r.group] || '') + ' · ' + r.repo;
      row.appendChild(el('div', 'mcell', '<span class="rname">' + r.name + '</span><span class="rsub">' + sub + '</span>'));
      row.appendChild(el('div', 'mcell', '<span class="pill ' + (r.type === 'functional' ? 'func' : (r.type === 'city' ? 'city' : '')) + '">' + (TYPE_LABELS[r.type] || '') + '</span>'));
      ['signals', 'hot', 'life', 'model'].forEach(function (k) {
        var c = el('div', 'mcell');
        c.innerHTML = cellHtml(r.layers[k], k);
        row.appendChild(c);
      });
      var st = { green: '正常', yellow: '偏旧', red: '停滞', none: '无数据' }[r.status] || r.status;
      row.appendChild(el('div', 'mcell', '<span class="cell ' + r.status + '"><span class="cd"></span>' + st + '</span>'));
      box.appendChild(row);
    });
  }

  function renderFlow(d) {
    var box = document.getElementById('flow');
    box.innerHTML = '';
    var withItems = d.regions.filter(function (r) { return r.items && r.items.length; });

    if (!withItems.length) {
      box.appendChild(el('div', 'empty', '<b>零路有硬信号。</b>所有区都没有 <code>key-signals.json</code>。<span class="sub">这不是"本周没发生事"，是"没有探测器在跑"。</span>'));
      return;
    }

    var note = el('div', 'block-note');
    note.style.margin = '0 0 14px';
    note.innerHTML = '当前只有 <b>' + withItems.map(function (r) { return r.name; }).join('、') +
      '</b> 产出硬信号。最新一批：' + (withItems[0].layers.signals.updated || '—') +
      '，距今 ' + withItems[0].layers.signals.days + ' 天。';
    box.appendChild(note);

    var grid = el('div', 'flow-grid');
    withItems.forEach(function (r) {
      r.items.forEach(function (it) {
        var card = el('div', 'sig');
        var k = it.k === 'bad' ? 'bad' : (it.k === 'good' ? 'good' : '');
        card.appendChild(el('div', 'v ' + k, it.v || '—'));
        var right = el('div');
        right.appendChild(el('div', 't', it.t || ''));
        right.appendChild(el('div', 'd', (it.d || '') + ' · ' + r.name));
        card.appendChild(right);
        grid.appendChild(card);
      });
    });
    box.appendChild(grid);
  }

  function renderLedger(d) {
    var box = document.getElementById('ledger');
    var head = el('div', 'lrow head');
    head.innerHTML = '<div>区域</div><div>BASE</div><div>TARGET</div><div>基期</div><div>源文件</div>';
    box.appendChild(head);

    d.regions.forEach(function (r) {
      var m = r.layers.model;
      var row = el('div', 'lrow');
      row.appendChild(el('div', '', '<b>' + r.name + '</b>'));
      row.appendChild(el('div', 'num', m.base != null ? String(m.base) : '—'));
      row.appendChild(el('div', 'num', m.target != null ? String(m.target) : '—'));
      row.appendChild(el('div', m.base_year && m.base_year < '2026' ? 'num' : 'muted', m.base_year || '—'));
      row.appendChild(el('div', 'path', m.source || (m.ok ? '—' : '无 model.js 参数')));
      box.appendChild(row);
    });
    box.appendChild(el('div', 'footnote',
      '<b>口径提醒：</b>仲恺·云实验室的 BASE 4037.12 亿是<b>规上工业总产值</b>，不是 GDP；TARGET 6500 亿也是工业总产值目标。该行不可与其他区的 GDP 参数横向比。' +
      '其余 5 个区的 BASE 均为 2025 年地区生产总值。'));
  }

  function renderTodo(d) {
    var box = document.getElementById('todo');
    var regions = d.regions;
    var withSignal = regions.filter(function (r) { return r.layers.signals.ok; }).length;
    var oldBase = regions.filter(function (r) { return r.layers.model.ok && r.layers.model.base_year && r.layers.model.base_year < '2026'; }).length;
    var stale = regions.filter(function (r) { return r.layers.hot.ok && r.layers.hot.days >= 15; });
    var empty = regions.filter(function (r) { return !r.layers.hot.ok && !r.layers.signals.ok; });

    var todos = [];

    if (oldBase > 0) {
      todos.push({
        p: 'P1',
        h: oldBase + ' 份模型参数还停在 2025 基期，推演的起点是去年的数',
        b: '先把 2026 年已发布的 GDP 接进来，和 BASE 做一次偏差比对。偏差超过 2% 的区，模型结论要标注"参数未更新"。',
        w: '解锁：推演结论重新可信'
      });
    }
    if (withSignal < regions.length) {
      todos.push({
        p: 'P1',
        h: '硬信号只有 ' + withSignal + ' 路（有数据层的有 ' + regions.filter(function(r){return r.layers.hot.ok;}).length + ' 路）',
        b: '把博罗那套规格（21 天主窗 + 60 天回补、三类硬事件、硬排除清单）复用到其余区，每区至少产出 5 条。',
        w: '解锁：雷达从"一个区的周报"变成"全市的探测器"'
      });
    }
    if (stale.length) {
      todos.push({
        p: 'P2',
        h: stale.length + ' 个区的话题与生活数据停在 11-10，页面里还写着"每日更新一次"',
        b: '重启一次采集，把 updated 刷到本周。这四个区是：' + stale.map(function (r) { return r.name; }).join('、') + '。',
        w: '解锁：话题层不再是摆设'
      });
    }
    if (empty.length) {
      todos.push({
        p: 'P2',
        h: empty.length + ' 个对象完全没有结构化数据',
        b: empty.map(function (r) { return r.name; }).join('、') + ' 目前是单文件硬编码，没有话题、生活、模型任何一层。要么补一份 manifest，要么明确标"不在雷达覆盖内"。',
        w: '解锁：覆盖完整，不留暗区'
      });
    }
    var noModel = regions.filter(function (r) { return !r.layers.model.ok && r.layers.hot.ok; });
    if (noModel.length) {
      todos.push({
        p: 'P3',
        h: noModel.map(function (r) { return r.name; }).join('、') + ' 没有 GDP 模型参数',
        b: '这套是网络沙盘，不是 GDP 推演，可能本就不需要 BASE。先确认口径，再决定补不补。',
        w: '解锁：该区能否进横向对比'
      });
    }

    todos.forEach(function (t) {
      var li = el('li');
      li.appendChild(el('div', 'h', t.h + '<span class="pri ' + t.p.toLowerCase() + '">' + t.p + '</span>'));
      li.appendChild(el('div', 'b', t.b));
      li.appendChild(el('div', 'w', t.w));
      box.appendChild(li);
    });
  }

  fetch('data/radar.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      document.getElementById('gen-at').textContent = '生成于 ' + d.generated_at;
      renderKpis(d);
      renderMatrix(d);
      renderFlow(d);
      renderLedger(d);
      renderTodo(d);
    })
    .catch(function (e) {
      document.getElementById('kpis').innerHTML =
        '<div class="kpi" style="grid-column:1/-1"><div class="l">数据读取失败：' + e.message + '</div></div>';
    });
})();
