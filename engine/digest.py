#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""可选一步：让豆包给每个对象写「一句话判断 + 要盯的点」。

只在环境里有标准方舟 API Key 时才跑：
    ARK_API_KEY  方舟控制台建的「标准」API Key（不是 Plan 套餐那把）
    ARK_MODEL    模型 ID，默认 doubao-seed-2-1-lite-260915
    ARK_BASE     默认 https://ark.cn-beijing.volces.com/api/v3

为什么一个区一次调用：网关对单次请求有 30 秒硬超时，十个区塞一条消息里
中文一长就会被切断（503 upstream connect error）。拆开逐区问，每次几百字，
几秒就回，慢了还能单区重试。

没配 Key 就直接退出，不写文件、不影响主流程。产出 data/digest.json。
"""
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CST = timezone(timedelta(hours=8))

KEY = os.environ.get("ARK_API_KEY", "").strip()
if not KEY:
    print("skip: 未配置 ARK_API_KEY，豆包这一步不跑")
    sys.exit(0)

MODEL = (os.environ.get("ARK_MODEL") or "doubao-seed-2-1-lite-260915").strip()
BASE = os.environ.get("ARK_BASE", "https://ark.cn-beijing.volces.com/api/v3").rstrip("/")

with open(os.path.join(ROOT, "data", "radar.json"), encoding="utf-8") as f:
    radar = json.load(f)

SYSTEM = (
    "你在读惠州产业决策雷达里一个对象的数据。只做判断，不描述、不写形容词、不补背景。\n"
    "输出两行纯文本，不要 JSON、不要标题、不要序号：\n"
    "第一行：这个对象现在最要紧的矛盾，必须点出两个指标怎么打架，带数字，30 字以内；\n"
    "第二行：下一个可验证的观察点，25 字以内。\n"
    "不许只复述一个指标；不许拿远期目标倒推当年任务；不许猜、不许编数字。"
)


def brief(r):
    L = r["layers"]
    hot = ("话题 %s 天前更新" % L["hot"]["days"]) if L["hot"]["ok"] else "无话题层"
    sig = [
        "· %s｜%s｜%s" % (it.get("v") or "", it.get("t") or "", it.get("d") or "")
        for it in (r.get("items") or [])
    ]
    m = L["model"]
    # 只给基期实测值：TARGET 是十五五远期目标，喂进去模型会拿它倒推年度任务
    model = ("模型基期 %s，实测 GDP %s 亿" % (m.get("base_year"), m.get("base"))) \
        if m["ok"] else "无模型参数"
    return "对象：%s（%s，%s）\n%s；%s\n硬信号：\n%s" % (
        r["name"], r["type"], r["repo"], hot, model, "\n".join(sig),
    )


def ask(text):
    body = json.dumps({
        "model": MODEL,
        "messages": [{"role": "system", "content": SYSTEM},
                     {"role": "user", "content": text}],
        "temperature": 0.2,
        "max_tokens": 220, "stream": True,
    }).encode("utf-8")
    req = urllib.request.Request(
        BASE + "/chat/completions", data=body,
        headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"},
    )
    # 流式：网关对「30 秒内没有响应字节」会直接掐断，非流式长回答经常撞上。
    # 流式后模型一开口就有数据回来，不会再被当成超时。
    with urllib.request.urlopen(req, timeout=60) as resp:
        buf = []
        for raw in resp:
            line = raw.decode("utf-8", "ignore").strip()
            if not line.startswith("data:"):
                continue
            chunk = line[5:].strip()
            if chunk in ("", "[DONE]"):
                continue
            try:
                obj = json.loads(chunk)
            except Exception:
                continue
            for ch in obj.get("choices") or []:
                piece = (ch.get("delta") or {}).get("content")
                if piece:
                    buf.append(piece)
    txt = "".join(buf).strip()
    lines = [x.strip() for x in txt.splitlines() if x.strip()]
    if len(lines) < 2:
        return None
    return {"line": lines[0][:60], "watch": lines[1][:50]}


out = {}
fail = []
# 只给真有硬信号的对象写判断：没探测器的区，模型只会吐「数据不足」，
# 那种句子对这个站的用处是负的，不如留白。
targets = [r for r in radar["regions"] if r.get("items")]
print("有硬信号的对象：%d 个" % len(targets))
for r in targets:
    for attempt in (1, 2, 3):
        try:
            got = ask(brief(r))
            if got:
                out[r["id"]] = got
                print("  %-10s %s" % (r["id"], got["line"]))
                break
        except Exception as e:
            msg = str(e)[:90]
            if attempt == 3:
                fail.append(r["id"])
                print("  %-10s 放弃：%s" % (r["id"], msg))
            else:
                time.sleep(2)

if not out:
    print("全部失败，不写文件")
    sys.exit(0)

path = os.path.join(ROOT, "data", "digest.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump({
        "generated_at": datetime.now(CST).strftime("%Y-%m-%d %H:%M"),
        "model": MODEL,
        "regions": out,
        "failed": fail,
    }, f, ensure_ascii=False, indent=1)
print("written %s（%d 成功 / %d 失败）" % (path, len(out), len(fail)))
