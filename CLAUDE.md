# CLAUDE.md — standing rules for this project

This project is built **autonomously**. The full spec is in `BUILD_PROMPT.md`; live status is
in `PROGRESS.md`. Read both at the start of every session before doing anything else.

## The loop (repeat until PROGRESS.md says `STATUS: ALL_DONE`)
1. Read `PROGRESS.md`. Pick the first unfinished item. If `PLAN.md` does not exist, write it
   first (short: stack, folders, key design decisions, milestones), commit it, and continue
   **without waiting for approval**.
2. Build that milestone in small steps. Type-check often (`npx tsc --noEmit`).
3. Run the **verification protocol** below. Fix everything it finds. Repeat until green.
4. Commit: `git add -A` then `git commit -m "Mx working: <one-line summary>"`.
5. Update `PROGRESS.md`: tick the milestone, list what a human should try by hand,
   decisions made, known issues. Commit that too.
6. Go straight to the next milestone. Never ask the user a question; decide, log the
   decision in `PROGRESS.md`, continue.

If a session is told to do "one milestone", stop after step 5.
If the same problem survives 5 fix attempts, log it under "Known issues" with what you
tried, and move on. Never leave the build or tests broken at a commit.

## Verification protocol (every milestone)
1. `npx tsc --noEmit` and `npm run build` pass with zero errors.
2. `npm test` passes. It runs `tests/smoke.spec.ts` (and per-milestone specs) with
   Playwright against `vite preview`:
   - fails on any `console.error` or `pageerror`
   - drives the app through the milestone's acceptance test from `BUILD_PROMPT.md` §12
   - asserts on **state**, read through the debug handle `window.__sim`
     (`{ state, stage, anatomy, tools, ... }`), never on timing alone
   - saves screenshots to `shots/` (gitignored)
3. Open every new screenshot with the Read tool and **look at it**. Check: nothing
   floating or intersecting (instruments through tissue, vessels through the dome),
   no empty void at the edge of the field, text readable and not cut off, panels not
   overlapping, the right tool cursor visible, Japanese mode fully translated.
   Fix what looks wrong and re-run.
4. Keep the previous milestones' tests passing (regression).

### Headless testing notes
- Launch Chromium with `--use-angle=swiftshader --enable-unsafe-swiftshader
  --ignore-gpu-blocklist` so WebGL works without a GPU. Frames are slow: wait on state.
- Click HTML buttons through `page.evaluate(() => el.click())` if normal clicks time out.
- For 3D clicks, project a world point to screen inside the page:
  `new THREE.Vector3(x,y,z).project(camera)` → pixel coords, then `page.mouse`.
- Expose test-only debug helpers on `window.__sim` (e.g. `forceBleed()`, `forceRupture()`,
  `setCamera()`), clearly marked as debug.
- Install the browser once with `npx playwright install chromium`.

## Code rules
- Vite + TypeScript strict + Three.js + `postprocessing`. No backend.
- All anatomy numbers only in `src/config/anatomy.ts` (mm). All UI strings only in
  `src/config/i18n.ts` (EN + JA, every key in both).
- Modules talk through a small typed event bus (`src/core/events.ts`) and one shared state
  object (`src/core/state.ts`). Simulation runs on a fixed 60 Hz tick, separate from rendering.
- Comment anatomy for a learner. Keep files focused; split when a file passes ~400 lines.
- Never commit `.env`, keys or tokens. Never `git push`, deploy, or sign up for anything.
- Keep `package-lock.json` committed.

## Pitfalls already found (avoid them)
- **Pulsing shaders via `onBeforeCompile`**: give each material a unique
  `customProgramCacheKey`, or three.js reuses the first compiled shader for all of them.
  `Material.clone()` does not copy `onBeforeCompile`.
- **postprocessing**: two convolution effects (DepthOfField, Bloom) cannot share one
  `EffectPass`. Use: RenderPass → DoF pass → Outline pass → Bloom+grade+tone+vignette pass.
- **Tool vs camera**: register the tool's `pointerdown` in the capture phase and set
  `controls.enabled = false` while a tool acts, so OrbitControls doesn't also rotate.
- **Raycasting**: skip invisible meshes, cut membranes and freed adhesions; treat an uncut
  membrane as blocking (except spatula/ICG/endoscope). The CSF pool plane is only a target
  for suction.
- **Hover outline on a transparent plane** shows its rectangle. For membranes, glow the
  material (emissive) instead.
- **Lobes from spheres**: rotate the sphere so its UV poles point laterally (off-screen);
  darken sulci with vertex colours.
- **Spatulas**: straight boxes cut through the lobes. Build a ribbon that follows the lobe's
  surface and parent it to the lobe, so it moves with retraction.
- **Adhesions**: put them on sides of the neck reachable through the corridor; test from the
  default view and one tilted view. Free a band when it lies within ~1.3 mm of the view ray
  and no more than ~3 mm behind the touched surface.
- **Clearance**: numerically check that no vessel or nerve passes through the dome
  (parent ICA and PCom origin excepted) whenever the config changes.
- **Suction** works anywhere within ~6 mm above the pool surface; CSF only drains after ≥2
  membranes are cut; max safe retraction = 0.5 + 0.5 × brain slack.
- **Sphere caps at vessel junctions**: the tube texture stretches on spheres; give caps a
  plain material.
- **Audio** starts only after a user gesture: unlock it from the "Begin" click.
- **TypeScript + CSS imports**: add `src/vite-env.d.ts` with
  `/// <reference types="vite/client" />`.
- **Windows**: use npm scripts (not bash-only commands) so everything runs in PowerShell too.
