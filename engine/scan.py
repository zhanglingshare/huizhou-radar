#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
惠州八区情报雷达 · 扫描引擎 v1
职责：只读、不估、不改。扫描 9 个模拟器仓库的数据层，输出 data/radar.json。
继承既有规格：artifacts/radar-*/key-signals.json + hot.json + life.json + model.js 参数。

新鲜度口径：现在的状态不是"页面活不活"，是"数据最后一次更新距今多少天"。
"""
import json, os, re, glob, ssl, urllib.request, datetime, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DIR = os.environ.get("RADAR_ROOT", os.path.dirname(ROOT))
OUT = os.path.join(ROOT, "data", "radar.json")
TODAY = datetime.date.today()

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

REGIONS = [
    dict(id="huicheng",  name="惠城区",      type="district",   group="comprehensive", repo="huicheng-simulator",         local=None),
    dict(id="huiyang",   name="惠阳区",      type="district",   group="comprehensive", repo="huiyang-simulator",          local="huiyang-simulator"),
    dict(id="boluo",     name="博罗县",      type="county",     group="eco",           repo="boluo-simulator",            local="boluo-simulator"),
    dict(id="huidong",   name="惠东县",      type="county",     group="eco",           repo="huidong-simulator",          local="huidong-simulator"),
    dict(id="longmen",   name="龙门县",      type="county",     group="eco",           repo="longmen-simulator",          local="longmen-simulator"),
    dict(id="zhongkai",  name="仲恺高新区",   type="functional", group="industrial",    repo="zhongkai-simulator",         local="zhongkai-simulator"),
    dict(id="newzk",     name="仲恺·云实验室",type="functional", group="industrial",    repo="newzk-simulator",            local="newzk-simulator"),
    dict(id="dayawan",   name="大亚湾区",     type="functional", group="industrial",    repo="dayawan-industrial-sandbox", local=None),
    dict(id="huizhou",   name="惠州市（全市）",type="city",      group="all",           repo="huizhou-simulator",          local=None),
    dict(id="lilin",     name="沥林镇",       type="town",       group="town",          repo="lilin-decision-simulator",   local="lilin-decision-simulator"),
]

def read_json(p):
    try:
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None

def remote_json(repo, path):
    for br in ("main", "master"):
        u = f"https://raw.githubusercontent.com/zhanglingshare/{repo}/{br}/{path}"
        try:
            r = urllib.request.urlopen(u, timeout=20, context=ctx)
            return json.loads(r.read().decode("utf-8", "ignore"))
        except Exception:
            continue
    return None


def local_dir(region):
    """本地克隆目录；不存在就返回 None，后续自动走远程。"""
    if not region.get("local"):
        return None
    d = os.path.join(BASE_DIR, region["local"])
    return d if os.path.isdir(d) else None

def remote_text(repo, path):
    for br in ("main", "master"):
        u = f"https://raw.githubusercontent.com/zhanglingshare/{repo}/{br}/{path}"
        try:
            with urllib.request.urlopen(u, timeout=25, context=ctx) as r:
                return r.read().decode("utf-8", "ignore")
        except Exception:
            continue
    return None

def remote_signals(repo):
    """无本地克隆时只读 raw CDN 的固定入口，不用 GitHub API（不限流、不需要 token）。"""
    for path in ("artifacts/radar-current/key-signals.json", "key-signals.json"):
        d = remote_json(repo, path)
        if d and isinstance(d.get("items"), list):
            return dict(ok=True, updated=d.get("updated"), count=len(d["items"]),
                        items=d["items"], path=path, origin="remote")
    return dict(ok=False)

def parse_date(s):
    if not s:
        return None
    s = str(s).strip().replace("/", "-")
    m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if not m:
        return None
    try:
        return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except Exception:
        return None

def days_since(d):
    if not d:
        return None
    return (TODAY - d).days

def color(days, missing=False):
    if missing:
        return "none"
    if days is None:
        return "none"
    if days <= 7:
        return "green"
    if days <= 30:
        return "yellow"
    return "red"

def scan_model_json(region):
    """从 model.js 抽 BASE / TARGET。本地优先，无克隆读远程原文。找不到就返回 None，不猜。"""
    texts = []
    ld = local_dir(region)
    if ld:
        for p in (glob.glob(os.path.join(ld, "model.js")) +
                  glob.glob(os.path.join(ld, "v2", "model.js"))):
            try:
                texts.append((open(p, "r", encoding="utf-8", errors="ignore").read(),
                              os.path.relpath(p, BASE_DIR)))
            except Exception:
                pass
    if region["id"] == "huicheng":
        for p in (os.path.join(BASE_DIR, "boluo-simulator", "huicheng", "model.js"),
                  os.path.join(BASE_DIR, "boluo-simulator", "model.js")):
            if os.path.exists(p):
                texts.append((open(p, "r", encoding="utf-8", errors="ignore").read(),
                              os.path.relpath(p, BASE_DIR)))
                break
    if not texts:
        repo = region["repo"]
        for path in ("model.js", "v2/model.js", "data/model.js"):
            t = remote_text(repo, path)
            if t:
                texts.append((t, f"{repo}/{path}"))
                break
        if region["id"] == "huicheng" and not texts:
            t = remote_text("boluo-simulator", "huicheng/model.js")
            if t:
                texts.append((t, "boluo-simulator/huicheng/model.js"))

    base = target = src = base_year = None
    for t, sp in texts:
        mb = re.search(r"\bBASE\s*(?:=|:)\s*([0-9]+(?:\.[0-9]+)?)", t)
        mt = re.search(r"\bTARGET\s*(?:=|:)\s*([0-9]+(?:\.[0-9]+)?)", t)
        if mb:
            base, src = float(mb.group(1)), sp
            target = float(mt.group(1)) if mt else None
            for rx in (r"BASE\s*[0-9.]+\s*[^\n]{0,40}?(20\d\d)\s*年",
                       r"BASE\s*(?:=|:)\s*[0-9.]+,?\s*[^\n]{0,60}?(20\d\d)\s*年",
                       r"基期\s*(20\d\d)"):
                m2 = re.search(rx, t)
                if m2:
                    base_year = m2.group(1)
                    break
            break
    return dict(base=base, target=target, source=src, base_year=base_year)

def scan_signals(region):
    """本地有克隆就读本地最新的 radar-*/key-signals.json，否则走 GitHub API。"""
    ld = local_dir(region)
    if ld:
        files = glob.glob(os.path.join(ld, "artifacts", "radar-*", "key-signals.json"))
        best = None
        for p in files:
            d = read_json(p)
            if not d or not isinstance(d.get("items"), list):
                continue
            u = parse_date(d.get("updated"))
            if best is None or (u and (best[0] is None or u > best[0])):
                best = (u, p, d)
        if best:
            return dict(ok=True, updated=best[2].get("updated"), count=len(best[2]["items"]),
                        items=best[2]["items"], path=os.path.relpath(best[1], BASE_DIR), origin="local")
    return remote_signals(region["repo"])

def scan_layer_json(region, fname):
    if region["local"]:
        p = os.path.join(BASE_DIR, region["local"], fname)
        if os.path.exists(p):
            d = read_json(p) or {}
            return dict(ok=True, updated=d.get("updated") or d.get("fetched_at"),
                        count=d.get("count") if isinstance(d.get("count"), int) else None,
                        path=fname, origin="local")
    d = remote_json(region["repo"], fname)
    if d:
        return dict(ok=True, updated=d.get("updated") or d.get("fetched_at"),
                    count=d.get("count") if isinstance(d.get("count"), int) else None,
                    path=fname, origin="remote")
    return dict(ok=False)

def main():
    out = []
    for r in REGIONS:
        model = scan_model_json(r)
        sig = scan_signals(r)
        hot = scan_layer_json(r, "hot.json")
        life = scan_layer_json(r, "life.json")

        layers = {}
        for key, obj, upd in (
            ("signals", sig, sig.get("updated")),
            ("hot", hot, hot.get("updated")),
            ("life", life, life.get("updated")),
        ):
            d = parse_date(upd) if obj.get("ok") else None
            n = days_since(d)
            layers[key] = dict(ok=obj.get("ok", False), updated=upd, days=n,
                               color=color(n, missing=not obj.get("ok")),
                               count=obj.get("count"),
                               path=obj.get("path"))

        # 参数层：有 model 参数即 ok，新鲜度跟随最老的业务数据层（参数本身无时间戳）
        biz = [v for v in layers.values() if v["ok"]]
        oldest = max([v["days"] for v in biz if v["days"] is not None], default=None)
        # 模型层的新鲜度按「基期年份」判：基期=今年绿，去年黄，更早红。参数本身没有抓取时间戳。
        by = int(model["base_year"]) if model.get("base_year") else None
        if not model.get("base"):
            m_days, m_color = None, "none"
        elif by is None:
            m_days, m_color = None, "yellow"
        else:
            gap = TODAY.year - by
            m_days = (TODAY - datetime.date(by, 12, 31)).days
            m_color = "green" if gap <= 0 else ("yellow" if gap == 1 else "red")
        layers["model"] = dict(ok=bool(model.get("base")), base=model.get("base"),
                               target=model.get("target"), source=model.get("source"),
                               base_year=model.get("base_year"),
                               days=m_days, color=m_color)

        # 综合状态：有任意红 → red；有任意黄 → yellow；全绿/无数据 → green/none
        cols = [v["color"] for v in layers.values()]
        if all(c == "none" for c in cols):
            status = "none"
        elif "red" in cols:
            status = "red"
        elif "yellow" in cols:
            status = "yellow"
        else:
            status = "green"

        out.append(dict(id=r["id"], name=r["name"], type=r["type"], group=r["group"],
                        repo=r["repo"],
                        url=f"https://zhanglingshare.github.io/{r['repo']}/",
                        layers=layers, status=status,
                        items=sig.get("items") if sig.get("ok") else []))

    # 跨区信号流：按 d 字段倒序（d 可能是 "11-10" 或 "Q1–Q3"）
    flow = []
    for r in out:
        for it in r["items"][:3]:
            flow.append(dict(region=r["name"], region_id=r["id"], v=it.get("v"), t=it.get("t"),
                             d=it.get("d"), k=it.get("k")))
    def dk(x):
        d = str(x.get("d") or "")
        m = re.match(r"(\d{1,2})-(\d{1,2})", d)
        return (m.group(1), m.group(2)) if m else ("0", "0")
    flow.sort(key=dk, reverse=True)

    payload = dict(
        schema="huizhou-radar/v1",
        generated_at=datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        today=str(TODAY),
        meta=dict(regions=len(out),
                  red=sum(1 for x in out if x["status"] == "red"),
                  yellow=sum(1 for x in out if x["status"] == "yellow"),
                  green=sum(1 for x in out if x["status"] == "green"),
                  none=sum(1 for x in out if x["status"] == "none")),
        regions=out,
        flow=flow,
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    # 每个对象再单独出一份，供各自独立的雷达页读取
    rdir = os.path.join(ROOT, "data", "regions")
    os.makedirs(rdir, exist_ok=True)
    for r in out:
        one = dict(schema="huizhou-radar/region/v1",
                   generated_at=payload["generated_at"], today=payload["today"],
                   meta=payload["meta"], region=r)
        with open(os.path.join(rdir, r["id"] + ".json"), "w", encoding="utf-8") as f:
            json.dump(one, f, ensure_ascii=False, indent=2)
    print(f"per-region json: {len(out)} 份")
    print(f"written: {OUT}")
    for x in out:
        ls = " ".join(f"{k}={v['color']}({v['days']})" for k, v in x["layers"].items())
        print(f"{x['name']:<12} {x['status']:<7} {ls}")

if __name__ == "__main__":
    main()
