![Simulator showing the microscope field, procedure checklist, instruments and live vitals](docs/simulator.png)

# IC-PC Aneurysm Clipping Simulator

[Try the live simulator](https://simulator-vercel-bay.vercel.app/) in a desktop browser. Click **Watch demo** to see the whole procedure.

**Educational demonstration only. This is not clinical training, a medical device, or medical advice.** Anatomy, instrument contact, flow and physiology are simplified. The simulated case uses a 6.6 mm right internal carotid–posterior communicating artery aneurysm.

The first four stages open the sylvian fissure, trace M1 to the ICA, identify the optic nerve and ICA, and release the bands around the aneurysm neck. The final two stages close the neck and confirm simulated flow with fluorescence and Doppler. The mentor panel shows the next action. **Watch demo** plays the same actions with a virtual instrument cursor. Any click or keypress returns control to you.

## Run locally

Use Node.js 24 LTS and a browser with WebGL 2. In the project directory:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Start a procedure or watch the demo to enable audio.

```sh
npm run build
npm test
```

Tests build the app in test mode, serve it through Vite Preview on an ephemeral port, and run Playwright in installed Chrome with SwiftShader. To use downloaded Playwright Chromium, run `npx playwright install chromium` and set `PLAYWRIGHT_CHROMIUM=1` before `npm test`. Test screenshots are written to `shots/`. The production build omits the test debug handle.

Share the [first-time user guide](docs/quick-start.md) with anyone trying the simulator. The [operating guide](docs/operating-guide.md) covers all six stages.

## Controls

| Input | Action |
| --- | --- |
| Left click or drag on tissue | Use the selected instrument |
| Left drag in empty space or Alt + left drag | Orbit the microscope |
| Right drag / wheel | Pan / zoom |
| F / R | Refocus / reset the view |
| 1 / 2 / 3 / 4 / 5 | Suction / scissors / bipolar / dissector / spatula |
| 6 / 7 / 8 / 9 / 0 | Definitive clip / ICG / Doppler / endoscope / temporary clip |
| Q / E · W / S | Rotate the definitive clip · adjust blade depth |
| C / L / X | Toggle clip shape / cycle lengths / remove the clip |

For suction, hold over the exposed fluid. With the clip selected, align its blades with the green neck guide and click to close. Click the field with ICG or the endoscope selected to toggle the view. Hold the Doppler tip against a vessel to hear simulated flow. Click the ICA again with the temporary clip selected to release it. Use **End run** to view a debrief at any stage.

## Tuning the case

All case coordinates are in [src/config/anatomy.ts](src/config/anatomy.ts), in millimetres. Positive X is lateral, positive Y superficial, and positive Z anterior. Change `aneurysm.diameter` from `6.6` to `10` and save to see a larger dome in Vite. `neckCenter`, `neckWidth`, `direction` and `bleb` set the shape and attachment. Vessel and nerve paths are spline control points. Arachnoid segments are ordered from superficial to deep. Run `npm test` after changing the layout to check clearances and tool reach.

## Glossary

| Term | Meaning |
| --- | --- |
| Aneurysm | A bulge at the ICA–PCom junction in this case. A clip across the neck separates it from the circulating blood. |
| Pterional | An opening at the temple side of the skull. |
| Transsylvian | A route through the fissure between the frontal and temporal lobes. |
| ICA | Internal carotid artery. The parent artery modeled in this case. |
| PCom | Posterior communicating artery. It links the anterior and posterior circulations. |
| M1, M2 and A1 | M1 and M2 are segments of the middle cerebral artery. A1 is the first segment of the anterior cerebral artery. |
| AChA | Anterior choroidal artery. A small ICA branch near the clip site. |
| Optic nerve | The nerve carrying visual signals from the eye. It lies beside the ICA and serves as a landmark. |
| Oculomotor nerve | A nerve for several eye movements, eyelid lift and pupil constriction. It runs near IC-PC aneurysms. Compression can cause a drooping eyelid or a dilated pupil. |
| Arachnoid | A thin membrane that lines the space containing cerebrospinal fluid (CSF). The model presents it as five sections and six adhesion bands. |
| Brain spatula | A retractor that holds tissue aside to expose the field. |
| ICG | Indocyanine green fluorescence angiography. In the model, bright vessels are filling with simulated blood. |
| Micro Doppler | A small ultrasound probe. The model uses a pulsatile tone for flow at the tip. |
| Temporary clip | An instrument that temporarily interrupts flow through the ICA in the model. |
| MEP | Motor evoked potentials, a signal used to monitor the motor pathways. The model reports it as a percentage of baseline. |

Anatomy and monitoring background. [ICA–PCom anatomy study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3578643/), [Microsurgical anterior circulation anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC8073207/), [ICG and evoked potential monitoring](https://pmc.ncbi.nlm.nih.gov/articles/PMC6516038/).

## Deploy to Vercel

In your Vercel dashboard, import the repository and select the directory containing `package.json`. Choose the Vite preset, use `npm run build` as the build command, and publish `dist`. [Vercel’s Vite guide](https://vercel.com/docs/frameworks/frontend/vite).

## What I would do differently

_Write this section in your own words after trying the simulator._
