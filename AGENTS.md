# AGENTS.md — Competition Execution Rules

We are low on time and playing to **win 1st place**. Follow every rule below without exception.

## 1. Trophy-Only Competitive Mode (EGO Skill)

- Always activate and follow `.agents/skills/ego/SKILL.md`.
- Second place does not exist. Kill safe, boring, textbook defaults immediately.
- Build the **15-second demo knockout** first. Cut non-essential plumbing (auth, admin panels, settings, vanity polish) unless judges score it.
- Ship a working, undeniable core before touching secondary features.

## 2. Low-Reasoning Model & Subagent Guardrails

All models and spawned subagents run on **LOW reasoning** to maximize speed. Stay inside these rails:

- **Low reasoning only:** Whenever you spawn a subagent, pick a LOW-reasoning / fast lightweight model (e.g., `low` tier, `flash`, or `flash_lite`). Never spawn high-reasoning models or run long deep-think loops.
- **Atomic, bounded tasks:** Scope every task and subagent prompt to **1 concrete deliverable (1–3 files max)** with:
  1. Exact file path(s) to create or edit.
  2. Exact expected behavior / inputs / outputs.
  3. One fast verification command or check.
- **Hard 2-attempt debug cap:** If an error or command fails twice, STOP looping. Simplify the approach, mock the non-critical piece, or cut scope immediately and report the trade-off.
- **Surgical edits & batched calls:** Read only the lines you need, make minimal targeted edits (never rewrite whole files unnecessarily), and batch independent reads, writes, and commands in parallel.
- **Zero over-engineering:** No premature abstractions, no boilerplate factories, no exhaustive test suites. Verify the critical path works and move straight to the next win.

## 3. Direct-to-`main` Continuous Push (No Version Control Ceremony)

- **No branches, no PRs, no review waits.** All teammates and agents commit and push **directly to `main`**.
- **Push every small working feature immediately** — even a single component, route, helper, or UI tweak — so every other teammate and agent sees it live right away.
- **Exact push flow:**
  ```bash
  git add <only-your-files>
  git commit -m "<area>: <concise change>"
  git pull --rebase origin main
  git push origin main
  ```
- **Keep `main` alive:**
  - NEVER run `git push --force`, `git push --force-with-lease`, or `git reset --hard` on shared commits.
  - Only push code that parses/compiles so nobody gets blocked by a broken build.
  - If `git pull --rebase` hits a conflict, keep **both** sides' additions when compatible, resolve cleanly, run `git rebase --continue`, and push.

## 4. Periodic Repo Sync (Mandatory)

Check remote changes **frequently** so you always build on the latest state:

1. At the **start** of every task or turn.
2. **Before editing** any shared hub file (`package.json`, layout, router, entrypoints, global config/CSS).
3. **Periodically** during longer work (every ~5–10 minutes or after each subtask).
4. **Immediately before** committing and pushing.

Run:
```bash
git fetch origin
git log HEAD..origin/main --oneline
git pull --rebase origin main
git log -n 10 --oneline
```
Read the recent commit messages so you see what teammates and parallel agents just shipped and never duplicate or clobber their work.

## 5. Parallel Teammates & Parallel Agents Protocol

Multiple teammates and multiple AI agents are working on this repo **simultaneously in parallel**.

- **Disjoint file ownership:** Put new work in new modular files (`features/<name>/...`, `components/<Name>...`, `api/<name>/...`) instead of piling into one monolith file.
- **Minimal hub edits:** For shared files (`package.json`, routes, app entry, global styles), pull right before editing, make the smallest append-only edit possible (1–5 lines), and push right away.
- **Parallelize independent work:** Whenever a task splits into 2+ independent slices on non-overlapping files, spawn **parallel low-reasoning subagents** with explicit disjoint file lists and instruct each to follow `AGENTS.md`.
- **Do not touch teammates' code:** Never delete, rename, or refactor files owned by someone else's feature unless explicitly asked.
- **Commit messages are the live status board:** Always use `<area>: <what shipped>` (e.g., `ui: add live leaderboard card`, `api: wire scoring endpoint`).
