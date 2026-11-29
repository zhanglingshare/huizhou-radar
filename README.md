# 惠州产业决策模拟器 · 情报雷达总控台

惠州是 **5 县区（惠城、惠阳、惠东、博罗、龙门）+ 2 功能区（仲恺高新区、大亚湾开发区）**，外加全市、镇域与云实验室，共 10 个决策对象。

本页是这 10 个对象的数据新鲜度总控。不估数、不补数，只照出现状。

## 页面看什么

1. **数据生命线**：每个对象一层代表数据（硬信号 / 话题）的时间轴，横轴 0–60 天，绿 7 天内、黄 8–30 天、红超 30 天、灰为不存在。
2. **硬信号流**：只收「产能真变 / 钱的方向变 / 县级新动作」三类硬事件，会议与规划口径不计。
3. **参数轨道**：每个区 `model.js` 里写死的 BASE → TARGET 达成率与基期年份。
4. **断点清单**：按「补了之后能解锁什么」排序。

## 怎么更新

```
python3 engine/scan.py
```

引擎只读仓库，不改任何数据。跑完覆盖 `data/radar.json`，页面自动读新数据。

### 每天自动刷新

`.github/workflows/radar.yml` 每天北京时间 05:30 跑一次，也可在 Actions 页手动触发：

1. 用 `--filter=blob:none --no-checkout` 克隆 10 个仓库，只取 commit 元数据，拿到全量 `git log` 又不下载文件；
2. `engine/history.py` 写 90 天提交心跳；
3. `engine/scan.py` 全走 raw CDN 读各仓库数据层，写 `data/radar.json` 与 `data/regions/*.json`；
4. `engine/digest.py`（可选，见下）；
5. `engine/gen_regions.py` 重建 10 个区页；
6. 有变化就 commit + push。

全程不调用任何 GitHub API。

### 可选：让豆包写每日读数

雷达的数据源只能是 GitHub（仓库在那儿），但「把数据压成判断」这步可以交给豆包。
`engine/digest.py` 会把 10 个对象的四层状态和信号条目发给方舟，产出 `data/digest.json`。

在仓库 Settings 里配两个值即可启用，不配则整步自动跳过、页面不受影响：

- Secret `ARK_API_KEY`：方舟控制台「API Key 管理」里新建的**标准** Key（不是 Plan 套餐那把，那把打 `/api/v3` 会 401）
- Variable `ARK_MODEL`：控制台里开通的模型 ID，例如 `doubao-seed-1-6-250615`

## 口径

- 行政区（惠城、惠阳、惠东、博罗、龙门）与功能区（仲恺、大亚湾）是两套统计体系，不做加总。
- 仲恺·云实验室的 BASE 为规上工业总产值，非 GDP，不可与其他区横向比。
- 数据来源与时效以各仓库 `hot.json` / `life.json` / `artifacts/radar-*/key-signals.json` / `model.js` 为准。

## 页面结构：一区一雷达

雷达按对象拆成独立页面，各自只读自己的数据，互不依赖。总控台只做索引与横向缺口清单。

| 入口 | 对象 | 类型 |
| --- | --- | --- |
| `/huicheng/` | 惠城区 | 县区 |
| `/huiyang/` | 惠阳区 | 县区 |
| `/huidong/` | 惠东县 | 县区 |
| `/boluo/` | 博罗县 | 县区 |
| `/longmen/` | 龙门县 | 县区 |
| `/zhongkai/` | 仲恺高新区 | 功能区 |
| `/dayawan/` | 大亚湾区 | 功能区 |
| `/newzk/` `/huizhou/` `/lilin/` | 云实验室 / 全市 / 沥林镇 | 扩展 |

每个区页固定四块：四层状态（硬信号 / 话题 / 生活 / 模型）→ 模型参数（BASE→TARGET）→ 本区硬信号 → 本区缺口。

页头背景图由火山引擎 Seedream 5.5 按各区产业与地理特征生成，走套餐内图片额度，不占用推理额度。

## 构建流程

```bash
python3 engine/scan.py        # 扫 9 个仓库 → data/radar.json + data/regions/*.json
python3 engine/gen_regions.py # 每区数据 → /{id}/index.html（数据内联，页面不联网）
```

## 视觉与「变化」

- `theme.css` 是独立主题层，在 `radar.css` 之后加载：macOS 毛玻璃（backdrop-filter 26px + 饱和度）+ HarmonyOS 圆角卡片（22px）+ 去网格底纹的柔光背景。不改布局，只覆盖观感，方便以后整体换肤。
- 「数据心跳」不是猜的：`engine/history.py` 用 `gh api --paginate` 拉每个仓库近 90 天真实提交时间，按天聚合。柱高 = 当天提交次数的对数，柱子只表示「这天生没生过火」，不评价质量。
- 「指标变化」只画信号里真实带百分号的同比项，目前只有博罗三项（GDP +4.1%、规上工业 +8.9%、工业投资 −44.7%）。条长用平方根压缩，页面里已写明不是等比例尺。

## 动效

`motion.js` 负责编排，`theme.css` 末段是动效层。原则：**进入视口才播，不在首屏抢跑**。

- 文字：主标题从左揭开（clip-path），下方一条绿渐变扫光；副标题与 chips 随后上浮。
- 入口：所有面板、节点卡、信号条按同类错峰 55ms 上浮 + 去模糊，最多 6 档，不会让最后一张等太久。
- 图表：心跳柱逐根从底部起（每根 3.2ms，90 根约 0.3s 内依次点亮，像心电图扫过）；指标条从轴线推开；健康环旋转缩放入场；BASE→TARGET 轨道从 0 涨出；节点小进度条同步。
- 冲击：首屏一条雷达扫描光带从顶部扫到底部，只播一次。
- 降级：`prefers-reduced-motion: reduce` 时全部关掉；IntersectionObserver 失效则 3.5s 兜底全部显示，不留空白。
