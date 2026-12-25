
import { expect, test } from './fixture';
import { openField } from './openField';

test('clip placement changes fluorescence and Doppler, then all stages can complete', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Begin procedure' }).click();
  expect((await openField(page)).active).toBe(4);
  await page.keyboard.press('6');
  await page.keyboard.press('e');
  await page.keyboard.press('w');
  await page.keyboard.press('c');
  const settings = await page.evaluate(() => (window as any).__sim.clips.settings);
  expect(settings).toMatchObject({ curved: true, depth: 0.25 });
  expect(settings.angle).toBeGreaterThan(0);
  await page.keyboard.press('q');
  await page.keyboard.press('s');
  await page.keyboard.press('c');

  const exam = await page.evaluate(() => {
    const { stage, tools, clips, adjustClip, procedure, anatomyScene: A, audio, inspection, state } = (window as any).__sim;
    function clickProjection(point: any) {
      const ndc = point.clone().project(stage.camera);
      const canvas = stage.renderer.domElement;
      tools.move((1 + ndc.x) * canvas.clientWidth / 2, (1 - ndc.y) * canvas.clientHeight / 2);
      tools.press();
      tools.release();
    }

    function touch(id: string, release = true) {
      const vessel = A.vessels.vessels.find((item: any) => item.id === id);
      const target = tools.locate(vessel.curve.getSpacedPoints(60), (hit: any) => hit.id === id);
      if (!target) throw new Error('Cannot reach ' + id);
      tools.move(target.x, target.y);
      tools.press();
      if (release) tools.release();
    }
    const pcom = A.vessels.vessels.find((item: any) => item.id === 'PCom');
    const pcomContact = pcom.curve.getPointAt(0.09);
    const dir = A.aneurysm.dir;
    const depth = pcomContact.clone().sub(clips.center).dot(dir);
    const count = Math.round(depth / 0.25);
    for (let i = 0; i < Math.abs(count); i++) clips.adjust(count > 0 ? 'w' : 's');
    clickProjection(pcomContact.clone().addScaledVector(dir, -depth));
    for (let i = 0; i < Math.abs(count); i++) clips.adjust(count > 0 ? 's' : 'w');
    const bad = clips.result;
    tools.select('doppler');
    touch('PCom', false);
    const badDoppler = audio.dopplerActive;
    tools.release();

    tools.select('icg');
    tools.press();
    inspection.update(1, 0);
    const filling = A.aneurysm.sac.material.color.g;
    tools.press();

    tools.select('clip');
    adjustClip('x');
    const removed = clips.result === null;
    clickProjection(clips.center);
    const good = clips.result;
    tools.select('icg');
    tools.press();
    inspection.update(1, 0);
    const closed = A.aneurysm.sac.material.color.g;

    tools.select('tempclip');
    touch('ICA');
    const temporary = state.temporary;
    touch('ICA');

    tools.select('endoscope');
    tools.press();
    inspection.update(0, 1);
    const pipFrames = inspection.pipFrames;

    tools.select('doppler');
    touch('ICA', false);
    const openDoppler = audio.dopplerActive;
    tools.release();
    touch('PCom');
    return { bad, removed, badDoppler, filling, good, closed, pipFrames, temporary, openDoppler,
      active: procedure.active };
  });
  expect(exam.bad.flow.PCom, JSON.stringify(exam)).toBeLessThan(0.08);
  expect(exam.removed).toBe(true);
  expect(exam.badDoppler).toBe(false);
  expect(exam.filling).toBeGreaterThan(0.8);
  expect(exam.good, JSON.stringify(exam)).toEqual({ closure: 100, residual: 0, flow: { ICA: 1, PCom: 1, AChA: 1 } });
  expect(exam.closed).toBeLessThan(0.02);
  expect(exam.pipFrames).toBeGreaterThan(0);
  expect(exam.temporary).toBe(true);
  expect(exam.openDoppler).toBe(true);
  expect(exam.active).toBe(5);
  await page.screenshot({ path: 'shots/m5-inspection.png', animations: 'disabled' });
  const final = await page.evaluate(() => {
    const { tools, procedure, anatomyScene: A } = (window as any).__sim;
    const artery = A.vessels.vessels.find((v: any) => v.id === 'AChA');
    const target = tools.locate(artery.curve.getSpacedPoints(65), (hit: any) => hit.id === 'AChA');
    tools.move(target.x, target.y);
    tools.press();
    tools.release();
    return procedure.active;
  });
  expect(final).toBe(6);
});
