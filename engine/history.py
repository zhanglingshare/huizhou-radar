#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""拉各仓库近 90 天的提交节奏，作为「数据心跳」的真实来源。

两条路，都不碰 GitHub API：
  1. 本地有克隆 → git log（全量、精确）
  2. 无克隆 → 仓库 commits 的 atom feed（最近 20 条，够看出最近动没动）
"""
import json, os, re, ssl, subprocess, datetime, urllib.request

OWNER = "zhanglingshare"
DAYS = 90
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "history.json")

REPOS = {
    "huicheng": "huicheng-simulator",
    "huiyang":  "huiyang-simulator",
    "huidong":  "huidong-simulator",
    "boluo":    "boluo-simulator",
    "longmen":  "longmen-simulator",
    "zhongkai": "zhongkai-simulator",
    "dayawan":  "dayawan-industrial-sandbox",
    "newzk":    "newzk-simulator",
    "huizhou":  "huizhou-simulator",
    "lilin":    "lilin-decision-simulator",
}

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE


def local_commits(repo):
    """有本地克隆就读 git log，全量。"""
    root = os.environ.get("RADAR_ROOT", os.path.dirname(ROOT))
    d = os.path.join(root, repo)
    if not os.path.isdir(os.path.join(d, ".git")):
        return None
    since = (datetime.date.today() - datetime.timedelta(days=DAYS)).isoformat()
    try:
        r = subprocess.run(["git", "-C", d, "log", "--since", since, "--pretty=%cI"],
                           capture_output=True, text=True, timeout=90)
        if r.returncode != 0:
            return None
        return [x.strip() for x in r.stdout.splitlines() if x.strip()]
    except Exception:
        return None


def atom_commits(repo):
    """无克隆读提交 atom feed，不碰 API。最多 20 条。"""
    for br in ("main", "master"):
        u = f"https://github.com/{OWNER}/{repo}/commits/{br}.atom"
        try:
            with urllib.request.urlopen(u, timeout=25, context=ctx) as r:
                txt = r.read().decode("utf-8", "ignore")
        except Exception:
            continue
        ups = re.findall(r"<updated>([^<]+)</updated>", txt)
        return ups[1:] if len(ups) > 1 else []
    return None


def main():
    today = datetime.date.today()
    since_date = today - datetime.timedelta(days=DAYS)
    out = {"schema": "huizhou-radar/history/v1",
           "generated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
           "window_days": DAYS, "repos": {}}

    for rid, repo in REPOS.items():
        lines = local_commits(repo)
        if lines is not None:
            source, capped = "git", False
        else:
            lines = atom_commits(repo)
            if lines is None:
                out["repos"][rid] = {"repo": repo, "ok": False, "err": "no local clone / atom unreachable"}
                print(f"{rid:9s} ERR", flush=True)
                continue
            source, capped = "atom", True

        days_map, last = {}, None
        for dt in lines:
            d = dt[:10]
            if not d:
                continue
            try:
                if datetime.date(int(d[:4]), int(d[5:7]), int(d[8:10])) < since_date:
                    continue
            except Exception:
                pass
            days_map[d] = days_map.get(d, 0) + 1
            if last is None or d > last:
                last = d

        out["repos"][rid] = {"repo": repo, "ok": True, "days": days_map,
                             "total": len(lines), "last": last,
                             "source": source, "capped": capped}
        print(f"{rid:9s} {source:4s} {len(lines):4d} commits, last {last}", flush=True)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("written", OUT)


if __name__ == "__main__":
    main()
