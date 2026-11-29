#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""拉各仓库最近 90 天的提交节奏，作为「数据心跳」的真实来源。
只用公开仓库的 commit 时间，不读内容。"""
import json, subprocess, datetime, os, sys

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
OWNER = "zhanglingshare"
DAYS = 90
OUT = "/home/user/Doubao/chats/38445304647341314/huizhou-radar/data/history.json"

def gh_commits(repo, since):
    """分页拿全，输出每行一个提交日期。"""
    cmd = ["gh", "api", "--paginate", f"repos/{OWNER}/{repo}/commits",
           "-X", "GET", "-f", f"since={since}", "-f", "per_page=100",
           "--jq", ".[] | .commit.committer.date"]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if r.returncode != 0:
        return None, r.stderr.strip()[:160]
    lines = [x.strip() for x in r.stdout.splitlines() if x.strip()]
    return lines, None

def main():
    today = datetime.date.today()
    since = (today - datetime.timedelta(days=DAYS)).isoformat() + "T00:00:00Z"
    out = {"schema": "huizhou-radar/history/v1",
           "generated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
           "window_days": DAYS, "repos": {}}
    for rid, repo in REPOS.items():
        data, err = gh_commits(repo, since)
        if data is None:
            out["repos"][rid] = {"repo": repo, "ok": False, "err": err}
            print(f"{rid:9s} ERR {err}", flush=True)
            continue
        days = {}
        last = None
        for dt in data:
            d = dt[:10]
            if not d: continue
            days[d] = days.get(d, 0) + 1
            if last is None or d > last: last = d
        out["repos"][rid] = {"repo": repo, "ok": True, "days": days,
                             "total": len(data), "last": last}
        print(f"{rid:9s} ok  {len(data):3d} commits over {DAYS}d, last {last}", flush=True)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("written", OUT)

if __name__ == "__main__":
    main()
