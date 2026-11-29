#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""可选一步：让豆包把 10 个对象的当日数据压成「一句话判断 + 要盯的点」。

只在环境里有标准方舟 API Key 时才跑：
    ARK_API_KEY  方舟控制台建的「标准」API Key（不是 Plan 套餐那把）
    ARK_MODEL    模型 ID，默认 doubao-seed-1-6-250615，按控制台里开通的那个填
    ARK_BASE     默认 https://ark.cn-beijing.volces.com/api/v3

没配 Key 就直接退出，不写文件、不影响主流程。产出 data/digest.json。
"""
import json
import os
import sys
import urllib.request
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CST = timezone(timedelta(hours=8))

KEY = os.environ.get("ARK_API_KEY", "").strip()
if not KEY:
    print("skip: 未配置 ARK_API_KEY，豆包这一步不跑")
    sys.exit(0)

MODEL = os.environ.get("ARK_MODEL", "doubao-seed-1-6-250615")
BASE = os.environ.get("ARK_BASE", "https://ark.cn-beijing.volces.com/api/v3").rstrip("/")

with open(os.path.join(ROOT, "data", "radar.json"), encoding="utf-8") as f:
    radar = json.load(f)

# 只喂有信息量的东西：每区四层状态 + 信号条目，不带页面文案
payload = []
for r in radar["regions"]:
    L = r["layers"]
    payload.append({
        "id": r["id"],
        "名称": r["name"],
        "类型": r["type"],
        "话题层": "有，%s 天前更新" % L["hot"]["days"] if L["hot"]["ok"] else "无",
        "硬信号": [
            {"值": it.get("v"), "事件": it.get("t"), "依据": it.get("d")}
            for it in (r.get("items") or [])
        ] or "无探测器",
        "模型基期": L["model"].get("base_year") if L["model"]["ok"] else "无参数",
    })

SYSTEM = (
    "你在读一个惠州产业决策雷达的当日快照。只做判断，不做描述，不写形容词。\n"
    "对每个对象给两行：\n"
    "line：一句话说清它现在最要紧的一件事，必须带具体数字或方向变化，30 字以内。\n"
    "watch：下一件值得盯的具体事，必须是可验证的动作或数字，25 字以内。\n"
    "数据里没有的就写「数据不足」，不许猜、不许补故事。只输出 JSON。"
)

USER = (
    "下面是 %d 个对象的当日数据：\n%s\n\n"
    "按 {\"regions\":{\"<id>\":{\"line\":\"…\",\"watch\":\"…\"}}} 输出，id 原样用。"
    % (len(payload), json.dumps(payload, ensure_ascii=False))
)

body = json.dumps({
    "model": MODEL,
    "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": USER}],
    "temperature": 0.2,
    "max_tokens": 1600,
}).encode("utf-8")

req = urllib.request.Request(
    BASE + "/chat/completions",
    data=body,
    headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"},
)

try:
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["choices"][0]["message"]["content"]
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        text = text[4:] if text.lower().startswith("json") else text
    digest = json.loads(text)
except Exception as e:                       # 失败不阻断主流程
    print("豆包这一步失败，跳过：%s" % str(e)[:160])
    sys.exit(0)

out = {
    "generated_at": datetime.now(CST).strftime("%Y-%m-%d %H:%M"),
    "model": MODEL,
    "regions": digest.get("regions", {}),
}
path = os.path.join(ROOT, "data", "digest.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print("written %s（%d 个对象）" % (path, len(out["regions"])))
