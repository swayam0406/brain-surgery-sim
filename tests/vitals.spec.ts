
import { expect, test } from '@playwright/test';

test('vitals trace changes and responds to bleeding, coagulation and occlusion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Begin procedure' }).click();
  const trace = page.locator('.vitals canvas');
  const first = await trace.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect.poll(() => trace.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(first);

  const outcome = await page.evaluate(() => {
    const { step, state, tools, anatomyScene: A, bleeding } = (window as any).__sim;
    const v = state.vitals;
    step(600);
    const baseline = { hr: v.hr, map: v.map };
    tools.select('bipolar');
    const target = tools.locate([A.brain.frontal.position], (hit: any) => hit.kind === 'lobe');
    if (!target) throw new Error('Frontal surface unavailable');
    tools.move(target.x, target.y);
    tools.update(1 / 60);
    const hit = tools.hover;
    bleeding.ooze(hit.object, hit.point, hit.normal);
    const hasWound = bleeding.wounds === 1;
    tools.press();
    tools.release();
    const coagulated = bleeding.wounds === 0;
    bleeding.rupture();
    step(1800);
    const injury = { hr: v.hr, map: v.map, ebl: v.ebl, pool: state.bloodDepth, rate: bleeding.rate };
    state.temporary = true;
    step(60 * 320);
    return { baseline, hasWound, coagulated, injury, clippedRate: bleeding.rate, occlusion: v.occlusion, mep: v.mep };
  });
  expect(outcome.baseline.hr).toBeGreaterThan(70);
  expect(outcome.baseline.map).toBeGreaterThan(88);
  expect(outcome.hasWound).toBe(true);
  expect(outcome.coagulated).toBe(true);
  expect(outcome.injury.hr).toBeGreaterThan(outcome.baseline.hr + 10);
  expect(outcome.injury.map).toBeLessThan(outcome.baseline.map - 10);
  expect(outcome.injury.ebl).toBeGreaterThan(500);
  expect(outcome.injury.pool).toBeGreaterThan(10);
  expect(outcome.clippedRate).toBeLessThan(outcome.injury.rate * 0.4);
  expect(outcome.occlusion).toBeGreaterThan(300);
  expect(outcome.mep).toBeLessThan(95);
  await page.screenshot({ path: 'shots/m4-vitals.png', animations: 'disabled' });
});

