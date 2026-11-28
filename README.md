# Resonance (Re: 重逢) · v2

> 在喧嚣的互联网，找回失落的频率。

[![Live Demo](https://img.shields.io/badge/Demo-Live%20Site-blue?style=for-the-badge)](https://qingjiao12300-commits.github.io/Resonance-v2/)
[![Original](https://img.shields.io/badge/Original-Resonance-lightgrey?style=for-the-badge)](https://github.com/qingjiao12300-commits/Resonance)

**这是 [Resonance](https://github.com/qingjiao12300-commits/Resonance) 的升级版（v2）**：深夜玻璃质感的全新视觉、升级的匹配引擎、可真实接入的 Gemini AI 层、完整的本地持久化。原仓库保持原样，作为存档。

**Resonance 是一款基于 AI 叙事转译的日记社交 App。** 我们在社交网络上表演生活，却只敢在备忘录里记录真实。Resonance 不匹配「发生了什么」，只匹配「感觉像什么」：写一句此刻的心情，它被转译成一个电影感的场景与一个意象词；感觉像的人，会在几天后以「宿命重逢」再次相遇；回响里，你会遇见过去的自己。

## 截图

| 此刻 | 共振 | 回响 |
| --- | --- | --- |
| ![此刻](docs/assets/screenshots/now.png) | ![共振](docs/assets/screenshots/resonance.png) | ![回响](docs/assets/screenshots/echo.png) |

## 怎么玩（核心闭环）

1. **此刻**：看一眼「今夜频率」的每日提示，写一句此刻的心情（社交 / 私密模式可切换）。
2. **棱镜**：AI 已连接时，你的原话会被转译成电影感场景 + 意象词展示在输入下方；未连接时由本地引擎直接完成匹配。
3. **共振**：168 张预置意象卡按引擎评分排序，每张都标了**共振度 %** 和一句「为什么同频」；点开卡片可以读完整叙事，并给对方发**一条**简聊（对方会回你一句）。
4. **收藏意象**：喜欢的意象卡可以收藏进「意象册」，在时刻页随时回看。
5. **回响**：你的往日记录（和演示用的往日样本）会按回响分回到你面前，附一句解释——因为你们都提到了「末班车」。
6. **宿命重逢**：当某种心情在不同日子里再次出现，评分会把最高分的同频卡点亮成金色「宿命重逢」。

所有数据（日记、收藏、设置）都存在本机浏览器 localStorage，刷新不丢失；设置里可以一键清除全部本地数据。遇到问题请到 [Issues](https://github.com/qingjiao12300-commits/Resonance-v2/issues) 反馈。

## AI 架构（诚实说明）

| 模式 | 何时生效 | 实际发生什么 |
| --- | --- | --- |
| 服务端代理 | 构建时设 `VITE_AI_PROXY_URL`，或用户在设置里填代理地址 | 浏览器调用 `server/` 里的 Cloudflare Worker；Worker 用环境变量里的 `GEMINI_API_KEY` 调 Gemini（棱镜/回响用 `gemini-3.5-flash-lite`，匹配用 Decisions API `gemini-decision-1`） |
| BYOK 自带 Key | 用户在「AI 连接」设置里粘贴自己的 Gemini Key | Key 只存本机 localStorage，浏览器直连 Google API 做棱镜与分类 |
| 本地引擎（默认） | 以上都没有 | `src/lib/engine.ts` 加权评分（关键词权重 + 否定处理 + 强度 + 意象亲和），界面明确标注「本地引擎」，结果随输入变化 |

**线上 Demo 默认跑本地引擎**——因为静态 Pages 不能藏 Key。部署代理后（见 [server/README.md](server/README.md)）填上代理地址即切换为真实 AI。匹配设计与三组真实 Decision 测试结果见 [docs/AI-MATCHING.md](docs/AI-MATCHING.md)。产品愿景见 [docs/PRODUCT-VISION.md](docs/PRODUCT-VISION.md)。

## 技术栈

React 18 + TypeScript + Vite + Tailwind CSS + Zustand（persist 本地持久化）。视觉为自研 Liquid Glass 材质层（backdrop blur + 高光边 + 环境光晕，含无 backdrop-filter 时的实色回落）。

## 本地运行

```bash
npm install
npm run dev     # 开发
npm run build   # 构建到 dist/
```

可选：复制 `.env.example` 为 `.env` 并填 `VITE_AI_PROXY_URL`（只放代理地址，永远不要填 API Key）。
