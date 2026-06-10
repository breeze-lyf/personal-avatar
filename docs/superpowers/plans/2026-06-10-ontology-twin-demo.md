# 罗宇锋本体专家数字分身 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个明日可稳定展示的罗宇锋个人数字分身工作台，使用内置希屋 ER 模型、MiniMax API、本体图谱和本地回灌形成真实闭环。

**Architecture:** 单仓库包含 React/Vite 前端与 Express 本地服务。服务端解析 DBML、保护 MiniMax 密钥、返回结构化本体分析并写入 Markdown 记忆；前端用 G6 展示图谱，通过三栏工作台呈现个人身份、Agent 协作与 AI 对话。API 异常时服务端返回确定性的演示保障结果。

**Tech Stack:** TypeScript, React, Vite, Express, Vitest, Supertest, AntV G6, MiniMax OpenAI-compatible API

---

## File Structure

```text
luoyufeng-ontology-twin/
├── data/xiwu-er-model.dbml
├── memory/conversation-memory.md
├── memory/context-sync-log.md
├── server/
│   ├── app.ts
│   ├── config.ts
│   ├── dbml.ts
│   ├── fallback.ts
│   ├── memory.ts
│   ├── minimax.ts
│   └── prompt.ts
├── src/
│   ├── api.ts
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   ├── types.ts
│   └── components/
│       ├── AgentRail.tsx
│       ├── ChatPanel.tsx
│       ├── GraphWorkspace.tsx
│       ├── Header.tsx
│       └── NodeDrawer.tsx
├── tests/
│   ├── api.test.ts
│   ├── dbml.test.ts
│   ├── memory.test.ts
│   └── minimax.test.ts
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Task 1: Project foundation and DBML parser

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `.env.example`
- Create: `data/xiwu-er-model.dbml`
- Test: `tests/dbml.test.ts`
- Create: `server/dbml.ts`

- [ ] Write a failing test asserting that `parseDbml()` extracts the 38 tables, relationship references, Chinese labels and `production_order` as the core object.
- [ ] Run `npm test -- tests/dbml.test.ts` and confirm failure because `server/dbml.ts` does not exist.
- [ ] Implement `parseDbml()` with table, field and `Ref` parsing and graph-node/link conversion.
- [ ] Run the test and confirm it passes.
- [ ] Commit the foundation and parser.

### Task 2: MiniMax client and deterministic fallback

**Files:**
- Test: `tests/minimax.test.ts`
- Create: `server/config.ts`, `server/prompt.ts`, `server/fallback.ts`, `server/minimax.ts`

- [ ] Write failing tests for OpenAI-compatible MiniMax request formatting, structured JSON extraction and fallback on timeout/auth/invalid JSON.
- [ ] Run `npm test -- tests/minimax.test.ts` and confirm the expected failures.
- [ ] Implement environment loading, prompt construction, timeout handling, response parsing and `createFallbackAnalysis()`.
- [ ] Run the tests and confirm they pass.
- [ ] Commit the MiniMax integration.

### Task 3: Markdown memory writer

**Files:**
- Test: `tests/memory.test.ts`
- Create: `server/memory.ts`
- Create: `memory/conversation-memory.md`, `memory/context-sync-log.md`

- [ ] Write a failing test proving one analysis appends user input, summary, entities, Agent names and source mode to both Markdown logs.
- [ ] Run `npm test -- tests/memory.test.ts` and confirm failure.
- [ ] Implement append-only memory writes and latest-sync metadata.
- [ ] Run the test and confirm it passes.
- [ ] Commit the memory service.

### Task 4: Express API

**Files:**
- Test: `tests/api.test.ts`
- Create: `server/app.ts`, `server/index.ts`

- [ ] Write failing Supertest cases for `GET /api/project`, `POST /api/analyze`, input validation and fallback responses.
- [ ] Run `npm test -- tests/api.test.ts` and confirm failure.
- [ ] Implement the API routes, DBML context wiring, MiniMax client injection and memory write.
- [ ] Run all server tests and confirm they pass.
- [ ] Commit the API.

### Task 5: Personal twin workspace

**Files:**
- Create: `index.html`
- Create: `src/main.tsx`, `src/App.tsx`, `src/api.ts`, `src/types.ts`, `src/styles.css`
- Create: `src/components/Header.tsx`, `src/components/AgentRail.tsx`, `src/components/GraphWorkspace.tsx`, `src/components/ChatPanel.tsx`, `src/components/NodeDrawer.tsx`

- [ ] Create the Vite entry and three-column shell matching the approved mixed layout.
- [ ] Implement identity, memory status, Chief Agent and three specialist Agent cards.
- [ ] Implement G6 graph rendering, type filters, node selection, relationship highlighting and node detail drawer.
- [ ] Implement preset prompts, free-form chat, Agent progress states, structured result cards and graph focus.
- [ ] Add responsive behavior suitable for a 1440px presentation screen.
- [ ] Run `npm run build` and fix all TypeScript/build errors.
- [ ] Commit the frontend.

### Task 6: Integration and demo hardening

**Files:**
- Modify: `.env.example`, `README.md`, relevant server/frontend files

- [ ] Configure local MiniMax variables without committing a real key.
- [ ] Start the application and call `GET /api/project`.
- [ ] Execute one real MiniMax analysis when credentials are valid.
- [ ] Disable credentials and verify the same flow returns `mode: fallback`.
- [ ] Confirm both flows append to the memory Markdown files.
- [ ] Add concise startup and 8-minute demo instructions to `README.md`.
- [ ] Run `npm test` and `npm run build`.
- [ ] Open the app in the in-app browser, verify the presentation viewport, click the graph and complete one analysis flow.
- [ ] Commit integration hardening.

