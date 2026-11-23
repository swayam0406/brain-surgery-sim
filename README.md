# IC-PC Aneurysm Clipping — Microsurgery Simulator

> **Educational demonstration only.** Not clinical training, not a medical device, not medical advice.
> Anatomy is simplified procedural geometry.

Browser-based 3D simulator of microsurgical clipping of a right IC-PC aneurysm via a
pterional, transsylvian approach. Vite + TypeScript + Three.js, no backend.

## Run
```bash
npm install   # first time only
npm run dev   # open http://localhost:5173
```

## Controls (M1)
Left-drag orbit · right-drag pan · wheel zoom · **F** refocus · **R** reset view

## Tuning the anatomy
Every size and position lives in `src/config/anatomy.ts` (millimetres, 1 unit = 1 mm).
Change `aneurysm.diameter` from 6.6 to 10, save, and the scene rebuilds.

## Milestones
- [x] M1 scene, camera, microscope look, basic anatomy
- [ ] M2 toolbar and tool interactions
- [ ] M3 stage system, checklist, mentor panel
- [ ] M4 vitals and bleeding
- [ ] M5 clipping, ICG, Doppler, endoscope
- [ ] M6 debrief, demo mode, polish
