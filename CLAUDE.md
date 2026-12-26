# Instructions for AI assistants

Read and strictly follow all rules in `AGENTS.md` before taking any action.
Always activate and follow the competitive skill in `.agents/skills/ego/SKILL.md`.

**MANDATORY FOR ALL TEAMMATE AGENTS (Git Sync & Continuous Push):**
- Before starting or editing any shared file: `git fetch origin && git pull --rebase origin main`.
- After EVERY small working change: `git add <your-files> && git commit -m "<area>: <change>" && git pull --rebase origin main && git push origin main`.
- Never hold uncommitted work locally — push straight to `main` so all parallel agents stay synced.

Single-page planner for AI Baithak sessions. The core is `index.html`; newer features live in `features/<name>/`. Plain HTML, CSS and JavaScript, no build step.

Read `docs/CONTEXT.md` for purpose and rules, and `docs/DATA.md` before touching data or scoring.

- Run: `python -m http.server 8765`, then open http://localhost:8765. For the server, run `node server/index.mjs`. Test it with `node tests/smoke.mjs`; check the page using the list in `CONTRIBUTING.md`.
- State is in `mem`. Change it only through `put`, `setP` or `remove`, which save and call `render()`.
- `render()` rebuilds the lists, so keep stable `id`s on controls to preserve focus.
- Pass every user, database or AI value through `esc()` before putting it in HTML. Link only `http(s)` URLs.
- Feature files use `window.Planner`: push a draw function to `Planner.views` and it runs after every render. Never call `setP` inside it.
- `window.claude` is optional. The app must work fully without it, apart from the AI buttons.
- Keep topic and venue `id`s and the order of `must` and `BASICS`, because saved data depends on them.
- Never invent venue facts, speakers or numbers. Unknown stays unknown.
- Never commit candidate names or assessments. The repository is public.
- Update the docs when behaviour or data fields change.
