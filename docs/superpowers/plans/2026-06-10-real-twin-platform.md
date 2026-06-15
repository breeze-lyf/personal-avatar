# Real Twin Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace static showcase data with real project, twin, task, Agent, and memory data while preserving the existing ontology and Hermes capabilities.

**Architecture:** `projects/*/project.json` and `twins/*/twin.json` are the source of truth. The server exposes registries plus asynchronous task records; each task reports actual runtime transitions and writes a real activity record scoped to its twin and project. The frontend renders the selected twin's configured Agent team and the selected project's parsed assets.

**Tech Stack:** TypeScript, Express, React, Vitest, Hermes CLI, MiniMax.

---

### Task 1: Real registries

- [ ] Add failing tests for project discovery, derived DBML statistics, and configured twin Agents.
- [ ] Implement project and twin schema validation.
- [ ] Register the existing Xiwu DBML as the only real project.

### Task 2: Real task execution

- [ ] Add failing tests for task creation, status transitions, completion, and failure.
- [ ] Implement in-memory asynchronous tasks with polling endpoints.
- [ ] Reduce Hermes waiting and publish actual Hermes/fallback stages.

### Task 3: Unified memory

- [ ] Add failing tests for task activity persistence.
- [ ] Persist twin, project, skill, mode, duration, summary, and timestamp.
- [ ] Return the latest real activity to the frontend.

### Task 4: Frontend information architecture

- [ ] Render Agents from the selected twin configuration.
- [ ] Render project cards and metrics from the project registry.
- [ ] Replace simulated progress with polled backend stages.
- [ ] Remove maturity scores and unregistered projects.

### Task 5: Documentation and verification

- [ ] Document how to add a twin and project.
- [ ] Run all tests and production build.
- [ ] Verify twin switching, project data, task progress, and latest memory in Browser.
