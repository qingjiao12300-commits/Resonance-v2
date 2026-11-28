# Resonance AI 匹配设计与真实测试记录

## 三层架构

| 层 | 做什么 | 实现 |
| --- | --- | --- |
| Prism 棱镜 | 一句原始心情 → 电影感第一人称场景 + 意象词 | `src/lib/ai/client.ts` `prism()` → 代理 `/api/prism` 或 BYOK 直连 `gemini-3.5-flash-lite` |
| Match 匹配 | 情绪分类 + 强度 + 是否需要陪伴 → 卡片排序与共振度 | AI 模式：`gemini-decision-1`（Decisions API）；本地模式：`src/lib/engine.ts` 加权评分 |
| Echo 回响 | 今天的心情 × 往日记录 → 回响分与解释 | `echoScore()` / 本地引擎（同类别 0.42 + 意象重叠 + 关键词 + 时间衰减） |

传输优先级：服务端代理（`VITE_AI_PROXY_URL` 或设置中填写）→ BYOK（访客自带 Key，仅存 localStorage）→ 本地引擎（界面明确标注「本地引擎」）。
AI 调用失败时自动回落本地引擎并给出重试入口，不中断记录流程。

## 本地引擎（升级版，engine.ts）

- 关键词**加权**（核心词 3 / 强信号 2 / 一般 1），不再是首命中即分类；
- **否定处理**：关键词前 2 字内出现 不/没/别/无/非/未 时反向计分（「不开心」不再算 SPARK，并轻微加到 VOID）；
- **情绪强度**：由总分与强度词（整夜、崩溃、喘不过气…）共同决定；
- **意象亲和**：意象词库（末班车、便利店、冰美式、晚霞…）与卡片 `visualTag`/正文做亲和计算；
- 卡片排序：同类别 46 + 触发词重叠（≤24）+ 意象亲和（≤18）+ 正文关键词（≤12），输出共振度 % 与一句解释；
- **宿命重逢（评分触发）**：`emotionHistory` 记录每天的主导情绪；若此前某天出现过同类别且本次置信度 ≥ 0.34，最高分同频卡被点亮为金色「宿命重逢」。原脚本弧（凉透的水 → 便利店关东煮）保留为首跑保证体验。

## 真实测试（2026-11-28，Gemini Decisions API / gemini-decision-1 实测）

问题集：`dominant_emotion`(choice, 6 类) / `intensity_band`(choice) / `needs_comfort`(noul) / `same_frequency_lonely_night`(noul)。
注：实测发现 score 题型的 `criteria` 需为对象/字符串的特定结构，本轮改用 choice 做强度分档，已验证可用。

### 例 1 · 末班地铁（预期 VOID）
输入：「凌晨一点，末班地铁空得能听见自己的呼吸。加班改完最后一版方案，手机里没有一条消息，连外卖都打烊了。」
- dominant_emotion = **VOID 0.722**（次位 BURNOUT 0.248）✓
- intensity_band = MEDIUM 0.591
- needs_comfort = **0.931**，same_frequency_lonely_night = **0.965**
- 用量：339 input tokens / 0 output

### 例 2 · 桌角的冰美式（预期 CRUSH）
输入：「今天他路过我工位时，把我爱喝的冰美式放在桌角，什么都没说。我一整个下午都在偷偷笑，工作都变轻了。」
- dominant_emotion = **CRUSH 0.554**（次位 SPARK 0.429）✓
- needs_comfort = 0.066，same_frequency_lonely_night = 0.126（与例 1 形成鲜明对照）✓
- 用量：342 input tokens / 0 output

### 例 3 · 便利店关东煮（预期 SPARK/MIRROR）
输入：「下着大雨没带伞，躲进便利店买了关东煮，热气糊满了玻璃，突然觉得狼狈也没那么难熬。」
- dominant_emotion = **SPARK 0.712**（次位 MIRROR 0.226）✓
- same_frequency_lonely_night = 0.854，needs_comfort = 0.365
- 用量：336 input tokens / 0 output

### Prism 实测（gemini-3.5-flash-lite，例 1 输入）
返回 JSON：`{"scene":"末班地铁沉闷地滑行在深夜的地下，车厢空得只听见我疲惫的喘息。屏幕黑得像深渊，没有一条消息，连外卖软件也早早打烊了。","imagery":"深夜空轨"}`，用量 160 tokens。

## 阈值与回落规则
- Decision 置信度 < 0.34 时不触发宿命重逢、不覆盖本地分类；
- 代理/BYOK 任一端点失败 → 该能力单独回落本地引擎，其余能力不受影响；
- 输入在客户端与代理端都截断为 500 字。
