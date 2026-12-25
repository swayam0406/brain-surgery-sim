# BUILD PROMPT — IC-PC Aneurysm Clipping Simulator (fully automated)

You are building this project end to end **without waiting for me**. Read `CLAUDE.md` first
(standing rules), then this file (what to build), then `PROGRESS.md` (where you are).
Work through every milestone below, verify each one yourself, commit it, record it in
`PROGRESS.md`, and continue to the next. Do not ask me questions: when something is
unclear, make the most reasonable choice, write it under "Decisions" in `PROGRESS.md`,
and keep going. Stop only when `PROGRESS.md` says `STATUS: ALL_DONE`, or when something
truly needs a human (a login, a paid account, a missing system program you cannot install).

---

## 1. What we are building

A browser-based educational simulator of microsurgical clipping of a **right internal
carotid–posterior communicating artery (IC-PC) aneurysm** via a **pterional,
transsylvian approach**. It should feel like looking through an operating microscope.

It is for education and demonstration only. It is not clinical training, not a medical
device, and not medical advice. It must say so on the start screen and in the README.

### Background for the learner (put this in code comments and the README glossary)
- The aneurysm is a small bulge where the ICA meets the PCom, deep at the base of the brain.
  The surgeon places a metal clip across its neck so blood stops entering it.
- Pterional = opening the skull at the side of the head near the temple. Transsylvian =
  gently separating the sylvian fissure (the groove between frontal and temporal lobes) to
  reach the arteries without cutting brain.
- The optic nerve runs back from the eye and lies right next to the ICA, so it is the
  landmark for finding the ICA (stage 3). The oculomotor nerve runs alongside IC-PC
  aneurysms, which is why a droopy eyelid or dilated pupil can be a warning sign.
- Glossary: ICA, PCom, M1/M2/A1, AChA, arachnoid, spatula, ICG, micro Doppler, temporary
  clip, MEP (motor evoked potentials).

## 2. Tech stack
- Vite + TypeScript (strict) + Three.js, fully in the browser, no backend, state in memory
- `postprocessing` library for the microscope look: vignette, shallow depth of field,
  soft bloom, warm grade, plus a round eyepiece mask
- Web Audio API for Doppler, ECG beep, suction, bipolar, alarms (synthesised, no files)
- Playwright (dev dependency) for automated headless tests
- Folders: `src/scene`, `src/anatomy`, `src/tools`, `src/procedure`, `src/ui`,
  `src/physics`, `src/audio`, `src/config`, `src/core`, plus `tests/`

## 3. Anatomy (procedural geometry)
All sizes and positions live in **one file**, `src/config/anatomy.ts`, in millimetres
(1 scene unit = 1 mm). Rendering code never hard-codes anatomy. Changing the aneurysm
diameter from 6.6 to 10 and saving must rebuild the scene with no other change.
Add learner-friendly comments explaining each structure.

- Frontal and temporal lobes with the sylvian fissure between them, gyri and sulci,
  pial surface vessels
- Semi-transparent arachnoid membranes over the fissure, in separate cuttable segments
  (superficial to deep; the deepest one is over the carotid cistern)
- Arteries as tubes along splines: ICA, M1, two M2 branches, A1, PCom, anterior choroidal (AChA)
- Optic nerve and oculomotor nerve
- A **6.6 mm unruptured aneurysm** at the IC-PC junction, **projecting posterolaterally
  and downward**, narrow neck, with a **small bleb** on the dome
- Moist, glossy tissue (clearcoat) with subtle pulsation synced to heart rate
- Brain spatulas holding the lobes apart
- Thin arachnoid adhesion bands tethering the aneurysm neck/dome to nearby structures
  (freed with the dissector in stage 4)
- A CSF pool in the basal cisterns (blood mixes into it later)
- Reflected dura around the craniotomy and a dark skull-base floor, so the field never
  shows an empty void

A tested coordinate layout is in Appendix A. Use it as the starting point.

## 4. Tools (bottom toolbar, keys 1–0)
| Key | Tool | Rule |
|---|---|---|
| 1 | Suction | Clears pooled CSF and blood near the tip. Draining CSF relaxes the brain |
| 2 | Micro scissors | Cuts arachnoid segments |
| 3 | Bipolar forceps | Stops small bleeding points; warns on major arteries and the dome |
| 4 | Dissector | Frees the aneurysm neck from adhesions; rough/fast moves on the dome raise a hidden rupture risk |
| 5 | Brain spatula | Drag a lobe away from the fissure to widen it; limited by how relaxed the brain is; over-retraction lowers MEP |
| 6 | Aneurysm clip | Straight and curved options, several lengths. User positions it, rotates it, sets blade depth, then applies it |
| 7 | ICG angiography | Fluorescence view showing which vessels are filling |
| 8 | Micro Doppler | Pulsatile tone when touching a vessel with flow, silence when flow is blocked |
| 9 | Endoscope | Small picture-in-picture view from behind the aneurysm |
| 0 | Temporary clip | On the ICA: lowers bleeding and starts an occlusion timer |

Every tool gets its own 3D cursor model (instrument tip on the tissue, shaft leaning out of
the field; suction from the left hand, others from the right), a hover highlight (green =
can act, amber = something in the way), and clear interaction rules. An uncut arachnoid
membrane blocks tools behind it (except spatula, ICG, endoscope) with a hint to cut it.
Left-drag on tissue uses the tool; left-drag on empty space orbits; right-drag pans; wheel
zooms; F refocuses; R resets the view.

## 5. Procedure stages (left checklist panel)
1. **Open the sylvian fissure** — cut all arachnoid segments, drain CSF until the brain is
   relaxed, widen the opening with the spatula
2. **Identify M1** — touch M1 with a tool (Doppler counts once it exists), follow it medially
   to the ICA bifurcation
3. **Identify the ICA and optic nerve** — touch both
4. **Confirm the PCom and dissect the aneurysm neck** — touch the PCom, free every adhesion
5. **Clip the aneurysm** — apply a clip that closes the neck
6. **Confirm PCom patency** — run ICG and Doppler the PCom and AChA (and ICA)

Each stage unlocks when its goals are met. Later-stage actions done early do not count.
Add a **demo mode** that plays every stage automatically **through the real tool code**
(a virtual cursor performing real actions, not teleporting state), and lets the user click
or press any key to take over at any point.

## 6. Mentor panel (bottom right)
Short, calm instructions for the current step, sub-task checkboxes that tick off live, a
progress percentage, and context hints when the user struggles (e.g. "tilt the microscope
to reach the band under M1"). Collapsible.

## 7. Vitals panel (top right)
Live ECG trace (canvas, PQRST shape, sweeping), HR, arterial BP (sys/dia and MAP), SpO2,
operation time, temporary occlusion timer, estimated blood loss (EBL), MEP %.
Values drift realistically and react to events: bleeding drops BP and raises HR; long
temporary occlusion lowers MEP; over-retraction lowers MEP. ECG beep on each R wave.
Alarms when values cross limits.

## 8. Bleeding and hemostasis
- Rough handling of the dome raises a hidden rupture risk; rupture triggers when risk
  crosses a randomised threshold, or when the dome/bleb is pierced
- Small vessel injuries (careless scissors, rough dissection near small vessels) create
  oozing points that bipolar stops
- Intraoperative rupture creates fast arterial bleeding that fills the field; the user must
  suction, apply a temporary clip to the ICA, then clip definitively
- Particle system for blood jets and drops, decals for stains, and the pooling layer rising
  over time (blood tints the CSF pool)

## 9. Clip evaluation (shown, not told)
After clipping, check geometrically: neck fully closed, no residual neck, ICA not narrowed,
PCom and AChA still open. Show the results through ICG (which vessels glow, whether the
dome still fills) and Doppler (tone or silence), not only a message. Allow removing and
re-applying the clip.

## 10. Debrief screen
Total time, blood loss, temporary occlusion time, rupture yes/no, clip result (closure %,
residual neck, ICA, PCom, AChA), lowest MEP, careless events, and 3 specific tips based on
what actually happened in that run. All numbers come from the run, never placeholders.

## 11. UI style
Dark, minimal, semi-transparent panels with thin borders and monospace numbers, like a real
OR display. One green "live" accent and one amber "caution" accent. English / Japanese
language toggle that switches **every** string (no leftover English in Japanese mode).

## 12. Milestones and automated acceptance tests

Build in this order. Each milestone must be runnable. After each one, follow the
verification protocol in `CLAUDE.md`, and only move on when its automated test passes.

| M | Builds | Automated test must prove |
|---|---|---|
| M1 | Scene, camera controls, microscope look, basic anatomy, start screen + disclaimer, EN/JA strings scaffold | Page loads with no console errors; disclaimer text visible; canvas renders non-black pixels; R resets the camera; aneurysm bounding size ≈ configured diameter; no vessel/nerve passes through the dome (except the parent ICA and the PCom origin) |
| M2 | Toolbar, 10 cursor models, hover highlights, scissors / suction / bipolar / dissector / spatula behaviour, CSF pool, adhesions | Keys 1–0 set the tool; each tool shows its own cursor model; scissors cut every arachnoid segment; suction lowers CSF only after ≥2 segments are open; spatula cannot exceed the relaxed-brain limit; dissector frees all adhesions from the default view or a tilted view; bipolar leaves marks; tools 6–0 are selectable |
| M3 | Stage system, checklist, mentor panel with sub-tasks and % | Stage 1 is active at start; doing its goals ticks sub-tasks and unlocks stage 2; a scripted run completes stages 1–4 in order; mentor % matches ticked sub-tasks |
| M4 | Vitals + ECG, physiology model, ooze, rupture, particles, pooling, alarms | ECG canvas changes between frames; HR/BP drift within limits; a forced bleed lowers MAP and raises HR; bipolar stops an ooze point; forced rupture raises the pool and EBL; temporary clip cuts the bleeding rate; long occlusion lowers MEP |
| M5 | Clip placement/rotation/depth/apply, clip evaluation, ICG, Doppler, endoscope PiP, temporary clip | Clip rotates (Q/E), changes depth (W/S), toggles straight/curved, applies and evaluates; a correct clip passes and a clip catching the PCom fails; ICG view changes the image and shows the dome filling or not; Doppler tone node is active on an open vessel and silent on an occluded one; endoscope PiP renders; stages 5–6 complete |
| M6 | Debrief, demo mode, language toggle everywhere, polish, README | Demo mode runs from start to debrief on its own; any click takes over; debrief shows real run numbers; Japanese mode has no leftover English UI strings; README complete; final checklist (section 13) all true |

## 13. Definition of done (final checklist — verify each item, record results in PROGRESS.md)
- Someone new can get through stage 1 using only the mentor panel
- Every one of the ten tools does what section 4 says
- A rough dissection can cause bleeding, and the vitals react
- The debrief shows real numbers from the run, not placeholders
- The start screen and README clearly say it is an educational demo
- `npm install` then `npm run dev` runs it; `npm run build` and `npm test` pass
- `package-lock.json` is committed; no API keys, tokens or `.env` files anywhere in git history
- README has a screenshot at the top (from `tests/` output copied to `docs/`), a glossary,
  controls, how to tune `src/config/anatomy.ts`, the disclaimer, and an empty section
  "What I would do differently" with a note that **I** must write it in my own words
- `PROGRESS.md` lists real project counts for my resume (tools, stages, tests, commits,
  lines of TypeScript) — measured, not guessed

Do **not** deploy anywhere, push to any remote, or sign up for any service. Leave a short
"Deploy to Vercel" section in the README for me to do myself.

---

## Appendix A — tested anatomy layout (millimetres)

Axes: +x lateral, −x medial; +y superficial (towards the microscope), −y deep; +z anterior
(frontal side), −z posterior (temporal side).

```ts
aneurysm: { neckCenter: [-3.2, -19.1, -0.5], diameter: 6.6, neckWidth: 3.6,
            direction: [0.55, -0.55, -0.62],            // posterolateral + downward
            bleb: { offset: [0.35, 0.2, -0.6], diameter: 1.4 } }
vessels (centre-line points, radius → radiusEnd):
  ICA   [-6.5,-30,3] [-5.5,-24,1.5] [-4,-19,0] [-2,-16,0.6] [0,-14.2,1.6]      2.0 → 1.8
  M1    [0,-14.2,1.6] [7,-13.4,1.2] [15,-12.2,0.6] [23,-10.8,0.2]             1.45 → 1.3
  M2sup [23,-10.8,0.2] [29,-9.2,2.6] [36,-7.6,3.8]                           1.05 → 0.9
  M2inf [23,-10.8,0.2] [29,-9.6,-2.2] [36,-8.4,-3.4]                         1.0 → 0.85
  A1    [0,-14.2,1.6] [-5,-13.4,3.6] [-11,-12.8,5.4] [-17,-12.6,6.4]          1.2 → 1.05
  PCom  [-4.2,-19.4,-1.0] [-6.8,-19.9,-3.4] [-8.2,-20.6,-7.2] [-8.8,-21.2,-11] 0.65 → 0.6
  AChA  [-2.2,-16.6,-0.4] [0.5,-15.8,-3] [3.5,-15.6,-6] [6.5,-15.8,-9]         0.42 → 0.38
nerves:
  optic       [-8.6,-13.8,17] [-9,-14.2,9] [-9.6,-14.6,3] [-11,-15,-2] [-13.5,-15.6,-7]  r 2.0
  oculomotor  [-9.5,-26.5,-14] [-6.4,-26.2,-9] [-3.6,-25.6,-4.5] [-1.6,-25.2,-0.5]        r 1.1
lobes (ellipsoids, centre / radii): frontal [4,-1,21] / [46,12.5,20];
  temporal [8,-2.5,-19] / [44,12,18]; gyri depth 1.3; each lobe moves 9 mm at full retraction;
  initial retraction 0.4
arachnoid segments (centre, size x×z): [14,1.5,0.3] 16×10; [-1,1,0.5] 16×10; [12,-6,0.4] 16×10;
  [-2,-7,0.2] 14×10; carotid cistern [-2,-12.2,-0.5] 14×16
adhesions (from = direction from dome centre, to = anchor point):
  [0.7,0.2,0.7]→[4.8,-22,2.6]   [0.8,0.4,0.2]→[3.5,-14.4,1]   [0.9,0.1,-0.3]→[5.5,-19,-5]
  [0.6,0.5,-0.6]→[2,-15.7,-4.5] [0.5,-0.5,0.5]→[3,-25.5,0.5]  [-0.3,0.7,-0.5]→[-4,-18,-5.5]
floor y = -27; dura ring at y = 9 (inner radius 47); CSF starts 10 mm deep, minimum 2.5 mm
camera: focus [-1.5,-16,0], home offset [8,118,30], FOV 32°, orbit limited to 55° from vertical
```

## Appendix B — physiology starting values
HR 72, BP 120/75 (MAP 90), SpO2 99 %, MEP 100 %. Blood loss lowers MAP roughly 1 mmHg per
40 mL and raises HR by baroreflex. Temporary occlusion: warning at 3 min, MEP falls after
5 min. Retraction beyond the relaxed-brain limit lowers MEP slowly and recovers when released.
Rupture bleeding fills the pool about 1 mm/s; a temporary clip on the ICA cuts it by ~85 %;
a definitive clip that closes the neck stops it.
