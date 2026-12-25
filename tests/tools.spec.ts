import { expect, test } from '@playwright/test';
import { openField } from './openField';

test('tools respond to keys and advance the first four stages in order', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Begin procedure' }).click();
  await expect(page.locator('[aria-current=step]')).toHaveText('Open the sylvian fissure');
  const order = ['suction','scissors','bipolar','dissector','spatula','clip','icg','doppler','endoscope','tempclip'];
  for (const [i, tool] of order.entries()) {
    await page.keyboard.press(String((i + 1) % 10));
    const active = await page.evaluate(() => {
      const { state, stage, tools } = (window as any).__sim;
      tools.move(560, 380);
      tools.update(1 / 60);
      return [state.tool, stage.scene.getObjectByName('instruments').children.find((child: any) => child.visible)?.uuid];
    });
    expect(active[0]).toBe(tool);
    expect(active[1]).toBeTruthy();
  }

  const run = await openField(page);
  expect(run.stages).toEqual([1, 2, 3]);
  expect(run.ignoredEarlyPcom).toBe(true);
  expect(run.halfway).toBe(50);
  expect(run.active).toBe(4);
  await expect(page.locator('[aria-current=step]')).toHaveText('Clip the aneurysm');
  expect(run.trapped).toBe(run.before);
  expect(run.cut).toBe(5);
  expect(run.tightRetraction).toBeCloseTo(0.5);
  expect(run.drained).toBeLessThan(4);
  expect(run.freed).toBe(6);
  expect(run.coagulations).toBeGreaterThan(0);
  await page.screenshot({ path: 'shots/m2-tools.png', animations: 'disabled' });
});

