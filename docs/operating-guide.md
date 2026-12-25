# Operating the IC-PC Aneurysm Clipping Simulator

This guide covers the controls and scoring in the browser simulator. It is for educational demonstration only. The anatomy and physiology are simplified.

## Start a run

If Brave is still showing **Run debrief**, click **Start a new run**. Choose **Begin procedure** to play manually or **Watch demo** to see all six stages. A click or keypress during the demo hands control to you at the current step.

If the local page is closed, reopen the URL printed by `npm run dev` in the `brain-surgery-sim` folder. See the [README](../README.md) for setup.

![The simulator with the stage checklist on the left, vitals at the upper right, Mentor at the lower right and tools along the bottom](simulator.png)

The checklist on the left shows your current stage. The **Mentor** panel at the lower right shows the tasks that advance it. Use those checkboxes to confirm that an action registered before moving on.

## Controls

| Input | What it does |
| --- | --- |
| Left click or drag on tissue | Use the selected instrument |
| Alt + left drag | Orbit the microscope while keeping the selected instrument |
| Right drag / scroll wheel | Pan / zoom |
| F / R | Refocus / reset the view |
| 1 / 2 / 3 / 4 / 5 | Suction / scissors / bipolar / dissector / spatula |
| 6 / 7 / 8 / 9 / 0 | Clip / ICG fluorescence / Doppler / endoscope / temporary clip |
| Q / E, then W / S with tool 6 selected | Rotate the clip, then adjust blade depth |
| C / L / X with tool 6 selected | Change clip shape / cycle lengths / remove the placed clip |

You can also select an instrument in the bottom toolbar. With **ICG** or **Endoscope** selected, click inside the microscope field to toggle that view.

## Complete the six stages

| Stage | What to do in the simulator | How you know it registered |
| --- | --- | --- |
| **1. Open the sylvian fissure** | Use **2** to click each of the five translucent membranes. Switch to **1** and hold on the exposed fluid until the drainage task checks off. Switch to **5**, grab either lobe at the edge of the opening, and drag it away from the gap. | The three Mentor tasks check off and **Identify M1** becomes active. |
| **2. Identify M1** | With **4**, click the long red vessel running across the fissure toward the fork on the right. Then click again near the inner junction where M1 meets the ICA. | The M1 contact and junction tasks both check off. |
| **3. Identify the ICA and optic nerve** | Keep **4** selected. Click the red ICA below the junction, then the broad pale optic nerve on its inner side. | The Mentor confirms both landmarks. |
| **4. Confirm PCom and free the neck** | With **4**, click the small PCom branch beside the aneurysm and make short, gentle sweeps over the six white bands. If M1 hides a band, use **Alt + left drag** to change the viewing angle. | PCom and all six bands register, unlocking the clip stage. |
| **5. Clip the aneurysm** | Press **6** and move the blades over the green neck guide. Use **Q/E** for rotation and **W/S** for depth. Click when the blades span the guide. If the simulator reports a residual neck or compromised flow, press **X** and try a different position, angle, or length. | Full neck closure advances the checklist to the flow checks. |
| **6. Confirm vessel patency** | Press **7** and click the field to run ICG. The excluded dome should stay dark and the open vessels should brighten. Press **8**, then click and briefly hold on the **ICA**, **PCom**, and **AChA** one at a time. | A pulsatile tone indicates simulated flow. When ICG and all three Doppler checks register, the debrief opens. |

## If you get stuck

- **The tool is blocked by a membrane.** Use **2** to clear the translucent layer. For a blocked view, press **R** to return to the starting angle or use **Alt + left drag** to look around the obstruction.
- **Stage 1 stalls after suction.** Wait for the drainage checkbox before using the spatula. Drag from the lobe edge by the gap so you have room to move outward.
- **The field fills with simulated blood.** Use **3** on a small oozing point and **1** to clear pooled fluid. For a simulated rupture, the app requires **0** on the ICA and suction to clear the pool before the definitive clip can be placed. Click the ICA again with **0** to release the temporary clip before the flow checks.
- **Doppler gives no signal, or stage 6 stays unfinished.** Check that the temporary clip is released. Look at the ICG image to see whether the vessel fills. If the definitive clip compromises flow, remove it with **6**, then **X**, reposition it, and repeat the flow checks. If ICG was already on before the clip was placed, toggle it off and on to register a new check.
- **No sound.** Check that the browser tab and your speakers are unmuted. **Begin procedure** or **Watch demo** enables the simulator’s audio.

## Read the debrief

**End run** opens the debrief at any stage. A completed run opens it automatically. Compare **Neck closure** and **Residual neck** with the simulated flow values for **ICA**, **PCom**, and **AChA**. The demo gives you a reference result of 100% closure, 0.00 mm residual neck and 100% flow in each of the three vessels. The debrief also records blood loss, total temporary occlusion time, lowest MEP and tips based on that run.
