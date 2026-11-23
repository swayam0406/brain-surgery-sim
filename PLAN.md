# PLAN — IC-PC Aneurysm Clipping Simulator (educational demo)

> Educational demonstration only. Not clinical training, not a medical device, not medical advice.
> Anatomy is simplified, procedural geometry.

## Stack
- Vite + TypeScript + Three.js (v0.18x), `postprocessing` for the microscope look
- Web Audio API for Doppler tone, ECG beep and alarms (synthesized, no audio files)
- No backend; all state in memory. Builds to a static `dist/` (can also be bundled to one HTML file for sharing)

## Folder layout
```
src/
  main.ts                 boot, start screen, game loop
  config/anatomy.ts       ALL anatomy sizes/positions (aneurysm 6.6 mm, vessel splines, nerves)
  config/i18n.ts          EN / JA strings
  scene/                  renderer, camera + orbit/zoom controls, lights, postprocessing (vignette, DoF, bloom, warm grade)
  anatomy/                lobes, arachnoid segments, vessels (TubeGeometry on CatmullRom splines), nerves, aneurysm + bleb, spatulas, tissue materials, pulsation
  tools/                  Tool interface + 10 tools, cursor models, raycast hover highlight
  procedure/              stage machine (6 stages), sub-task goals, demo-mode scripts
  physics/                hemodynamics model (HR, BP, SpO2, MEP, EBL), rupture risk, bleeding sources, blood particles + pooling layer, clip geometry evaluation
  audio/                  Doppler, ECG beep, alarms
  ui/                     toolbar, checklist, mentor panel, vitals + ECG canvas, endoscope PiP, debrief, language toggle
```

## Key design decisions
- **One config file** (`config/anatomy.ts`) drives every anatomical size and position, in millimetres; scene scale 1 unit = 1 mm. Changing aneurysm diameter 6.6 → 10 rebuilds without touching rendering code.
- **Event bus** (tiny typed emitter): tools emit events (`arachnoidCut`, `bleedStopped`, `clipApplied`…); stage system, vitals and mentor panel subscribe. Keeps modules decoupled and testable.
- **Simulation tick** at fixed 60 Hz separate from render, so vitals/bleeding behave the same regardless of frame rate.
- **Clip evaluation is geometric**: blade segment vs. neck plane / ICA / PCom / AChA positions → neck closure %, residual neck, parent-vessel stenosis, branch patency. Results drive vessel flow flags, which ICG and Doppler read — so results are *shown*, not just told.

## Tools (keys 1–0)
1 Suction (clears pooled blood) · 2 Micro scissors (cuts arachnoid segments) · 3 Bipolar (stops ooze points) · 4 Dissector (frees neck; rough moves on dome raise hidden rupture risk) · 5 Brain spatula (retract lobes; over-retraction lowers MEP) · 6 Clip (straight/curved; mouse to position, wheel/Q-E to rotate, W-S blade depth, click to apply) · 7 ICG (fluorescence view of filling vessels) · 8 Micro Doppler (pulsatile tone on flowing vessels) · 9 Endoscope (PiP from behind aneurysm) · 0 Temporary clip (on ICA: reduces bleeding, starts occlusion timer, MEP falls if long)

## Stages
1 Open sylvian fissure (cut N arachnoid segments, place spatulas) → 2 Identify M1 (touch/Doppler M1) → 3 Identify ICA + optic nerve → 4 Confirm PCom, dissect neck (dissector on neck points) → 5 Clip aneurysm → 6 Confirm PCom patency (ICG + Doppler on PCom/AChA).
Demo mode: scripted actions per stage; any click takes over.

## Milestones (each runnable, test before next)
- **M1** scene, camera controls, microscope look, basic anatomy, start screen + disclaimer
- **M2** toolbar, cursors, hover highlight, tool interactions (cut, suction, bipolar, dissect, retract)
- **M3** stage system, checklist, mentor panel with sub-tasks and %
- **M4** vitals + ECG, bleeding/ooze/rupture, particles + pooling
- **M5** clip placement + evaluation, ICG, Doppler, endoscope, temporary clip
- **M6** debrief, demo mode, EN/JA toggle, polish

After each milestone: `npm run build` + headless browser check (no console errors, screenshot), then report what to test.

## Delivery
Project folder (zip) + a published, shareable single-page build so it can be opened from a link.
