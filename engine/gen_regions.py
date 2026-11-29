#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 data/regions/*.json 生成为每区独立的雷达页。
每区一个目录、一份内联数据、一个独立 URL。"""
import json, os, glob, datetime

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RDIR = os.path.join(BASE, "data", "regions")
HIST = os.path.join(BASE, "data", "history.json")
FC_DIR = os.path.join(BASE, "data", "forecast")
ASSETS = os.path.join(BASE, "assets")
DG_FILE = os.path.join(BASE, "data", "digest.json")
DIGEST = json.load(open(DG_FILE, encoding="utf-8")) if os.path.exists(DG_FILE) else {}


def esc(x):
    return (str(x).replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;")) if x is not None else ""

TPL = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="viewport-fit=cover, width=device-width, initial-scale=1.0">
<title>{name} · 情报雷达</title>
<link rel="stylesheet" href="../radar.css">
<link rel="stylesheet" href="../region.css">
<link rel="stylesheet" href="../theme.css">
</head>
<body>
<div class="grain"></div>
<div class="scanline"></div>

<header class="rh">
  {hero}
  <div class="wrap">
    <a class="back" href="../">← 总控台</a>
    <div class="rh-grid">
      <div>
        <h1 class="wipe">{name}</h1>
        <div class="meta">
          <span>{type}</span><span class="dot">·</span><span>{repo}</span><span class="dot">·</span>
          <a href="{sim}" target="_blank" rel="noopener">打开模拟器 ↗</a>
        </div>
        <p class="verdict" id="verdict">—</p>
      </div>
      <div class="rh-state" id="state"></div>
    </div>
  </div>
</header>

<main class="wrap">
  <section class="panel">
    <div class="panel-head"><span class="idx">01</span><h2>四层状态</h2><span class="unit">绿 7 天内 · 黄 8–30 天 · 红超 30 天</span></div>
    <div class="quad" id="quad"></div>
  </section>

  <section class="panel">
    <div class="panel-head"><span class="idx">02</span><h2>本区数据心跳</h2><span class="unit">近 90 天实际提交 · 不是更新时间戳</span></div>
    <div class="beats beat-lg" id="beat1"></div>
    <div class="beat-axis"><span></span><div class="l"><span>90 天前</span><span>45 天</span><span>今天</span></div><span></span></div>
    <div id="beatnote"></div>
  </section>

  <section class="panel">
    <div class="panel-head"><span class="idx">03</span><h2>模型参数</h2><span class="unit">BASE → TARGET</span></div>
    <div id="param"></div>
  </section>

  {forecast}
  <section class="panel">
    <div class="panel-head"><span class="idx">{sig_idx}</span><h2>本区硬信号</h2><span class="unit">产能真变 / 钱的方向 / 县级新动作</span></div>
    {aidigest}
    <div id="signals"></div>
  </section>

  <section class="panel">
    <div class="panel-head"><span class="idx">{gap_idx}</span><h2>本区缺口</h2><span class="unit">按优先级</span></div>
    <div id="gaps"></div>
  </section>
</main>

<footer class="foot">
  <div class="wrap">
    <p>数据生成于 {gen} · 由 engine/scan.py 产出，本页不联网取数</p>
    <p><a href="../" style="color:var(--ink-2);text-decoration:none">← 返回总控台</a></p>
  </div>
</footer>

<script>window.__R__ = {data};</script>
<script>window.__RH__ = {hist};</script>
<script>window.__RF__ = {fc};</script>
<script src="../region.js"></script>
<script src="../motion.js"></script>
</body>
</html>
"""

TYPE = {"district": "行政区", "county": "县", "functional": "功能区", "city": "市", "town": "镇"}


def main():
    hist = {}
    if os.path.exists(HIST):
        hist = json.load(open(HIST, encoding="utf-8"))
    files = sorted(glob.glob(os.path.join(RDIR, "*.json")))
    for fp in files:
        d = json.load(open(fp, encoding="utf-8"))
        r = d["region"]
        rid = r["id"]
        outdir = os.path.join(BASE, rid)
        os.makedirs(outdir, exist_ok=True)

        fc_path = os.path.join(FC_DIR, rid + ".json")
        fc = json.load(open(fc_path, encoding="utf-8")) if os.path.exists(fc_path) else None
        if fc:
            forecast = ('<section class="panel">'
                        '<div class="panel-head"><span class="idx">04</span><h2>推演 vs 实况</h2>'
                        '<span class="unit">A 类实测锚点 · C 类模型路径</span></div>'
                        '<div id="forecast"></div></section>')
            sig_idx, gap_idx = "05", "06"
        else:
            forecast, sig_idx, gap_idx = "", "04", "05"

        ai = (DIGEST.get("regions", {}) or {}).get(rid) if DIGEST else None
        aidigest = ""
        if ai and ai.get("line"):
            aidigest = (
                '<div class="ai-read">'
                '<div class="ai-tag">豆包读法'
                '<span class="ai-src">只从下面这几条硬信号推 · ' + esc(DIGEST.get("generated_at", "")) + '</span>'
                '</div>'
                '<p class="ai-line">' + esc(ai["line"]) + '</p>'
                + ('<p class="ai-watch">盯 · ' + esc(ai["watch"]) + '</p>' if ai.get("watch") else "")
                + '</div>'
            )

        hero = ""
        img = os.path.join(ASSETS, rid + ".jpg")
        if os.path.exists(img):
            fc_path = os.path.join(FC_DIR, rid + ".json")
        fc = json.load(open(fc_path, encoding="utf-8")) if os.path.exists(fc_path) else None
        if fc:
            forecast = ('<section class="panel">'
                        '<div class="panel-head"><span class="idx">04</span><h2>推演 vs 实况</h2>'
                        '<span class="unit">A 类实测锚点 · C 类模型路径</span></div>'
                        '<div id="forecast"></div></section>')
            sig_idx, gap_idx = "05", "06"
        else:
            forecast, sig_idx, gap_idx = "", "04", "05"

        hero = ('<div class="rh-bg" style="background-image:url(\'../assets/%s.jpg\')"></div>' % rid)

        html = TPL.format(
            name=r["name"],
            type=TYPE.get(r["type"], r.get("type", "")),
            repo=r["repo"],
            sim=r.get("url", "#"),
            gen=d.get("generated_at", ""),
            hero=hero,
            data=json.dumps(d, ensure_ascii=False, separators=(",", ":")),
            forecast=forecast, sig_idx=sig_idx, gap_idx=gap_idx, aidigest=aidigest,
            fc=json.dumps(fc, ensure_ascii=False, separators=(",", ":")) if fc else "null",
            hist=json.dumps({"window_days": hist.get("window_days", 90),
                             "repo": hist.get("repos", {}).get(rid, {})},
                            ensure_ascii=False, separators=(",", ":"))
        )
        with open(os.path.join(outdir, "index.html"), "w", encoding="utf-8") as f:
            f.write(html)
        print("built", rid, os.path.getsize(os.path.join(outdir, "index.html")), "bytes")


if __name__ == "__main__":
    main()
