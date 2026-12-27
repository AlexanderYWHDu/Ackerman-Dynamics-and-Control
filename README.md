# Ackermann Car: Dynamics, Control and SLAM

A notes site built with [VitePress](https://vitepress.dev/), covering Ackermann modeling, control, planning and SLAM with full derivations and an interactive simulator. The content is Markdown under `docs/`, with LaTeX math and full-text search.

Live site: https://ackerman-dynamics-and-control.vercel.app

## Run locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open the address shown in the terminal (http://localhost:5173 by default). `npm run build` generates the static site, and `npm test` tests the simulator, game, SLAM and search code.

## Add content

1. Create a `.md` file in the matching directory, for example `docs/control/adaptive.md`.
2. Add a line to `sidebar` in `docs/.vitepress/config.mjs`.

Write inline math as `$...$` and display math as `$$...$$`. Pushing to `main` updates the live site.

## Layout

| Path | Content |
| --- | --- |
| `docs/background/` | The math that several pages share |
| `docs/modeling/` | Kinematics and dynamics |
| `docs/control/` | Speed control, geometric steering, LQR, MPC and interactive simulator |
| `docs/slam/` | Odometry, Kalman filter, scan matching, maps and localization, SLAM |
| `docs/planning/` | Shortest paths, search around obstacles, lanes and speed |
| `docs/reference/` | Notation and references |
| `docs/game.md` | Racing game, driven by keyboard or by player code |
| `docs/.vitepress/sim/` | Simulator, game and home page algorithms: physics, race rules, scan matching, pose graph, Hybrid A* (plain JS, tested) |
| `docs/.vitepress/demos/` | Figures and interactive demos of the notes, all SVG |
| `docs/.vitepress/home/` | Home page drawing: the title map and the four chapter figures |
| `docs/.vitepress/game/` | Game drawing, saved laps and code runner |
| `docs/.vitepress/components/` | Interactive page components |
| `docs/.vitepress/search.js` | Search tokenizer |
