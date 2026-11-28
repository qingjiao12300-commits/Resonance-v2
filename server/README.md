# Resonance AI 代理

为什么需要代理：GitHub Pages 是纯静态站点，把 Gemini API Key 写进前端等于公开。
本 Worker 在服务端读 `GEMINI_API_KEY` 环境变量，对外提供三个端点：

| 端点 | 能力 | 模型 |
| --- | --- | --- |
| `POST /api/prism` | 叙事转译（场景 + 意象词） | gemini-3.5-flash-lite (generateContent) |
| `POST /api/match` | 情绪分类 + 强度 + 是否需要陪伴 | gemini-decision-1 (Decisions API) |
| `POST /api/echo` | 两条记录的回响分 | gemini-3.5-flash-lite |

部署（Cloudflare）：`npx wrangler secret put GEMINI_API_KEY` 后 `npx wrangler deploy server/worker.ts --name resonance-ai-proxy`。
等价的 Vercel/Node 实现：把 worker.ts 的三个分支搬进一个 `(req,res)` 处理函数、从 `process.env.GEMINI_API_KEY` 读 key 即可，端点与 JSON 约定不变。
前端：构建时设 `VITE_AI_PROXY_URL`，或用户在 App 的「AI 连接」设置里填代理地址 / 自带 Key（BYOK，仅存 localStorage）。
