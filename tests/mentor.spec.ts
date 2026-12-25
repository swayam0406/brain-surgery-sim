
import { expect, test } from './fixture';

test('stage one can be completed with the mentor and real mouse gestures', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Begin procedure' }).click();
  const mentor = page.locator('.mentor');
  await expect(mentor).toContainText('Cut all five');
  await page.keyboard.press('2');
  for (let index = 0; index < 5; index++) {
    const target = await page.evaluate((i) => {
      const { tools, anatomyScene: A } = (window as any).__sim;
      const membrane = A.arachnoid.segments[i];
      const candidates = [-4, 0, 4].flatMap(x => [-2, 0, 2].map(z => {
        const p = membrane.position.clone();
        p.x += x;
        p.z += z;
        return p;
      }));
      return tools.locate(candidates, (hit: any) => hit.object === membrane);
    }, index);
    expect(target).toBeTruthy();
    await page.mouse.click(target.x, target.y);
  }
  await expect(mentor.locator('[data-mentor-progress]')).toHaveText('33%');
  await expect(mentor.locator('input:checked')).toHaveCount(1);

  await page.keyboard.press('1');
  const pool = await page.evaluate(() => {
    const { tools, pool, anatomyScene: A } = (window as any).__sim;
    const candidates = [-10, -5, 0, 5, 10, 15].flatMap(x => [-4, -2, 0, 2, 4].map(z =>
      A.aneurysm.neckWorld.clone().set(x, pool.mesh.position.y, z)));
    return tools.locate(candidates, (hit: any) => hit.kind === 'pool');
  });
  expect(pool).toBeTruthy();
  await page.mouse.move(pool.x, pool.y);
  await page.mouse.down();
  await expect(mentor.locator('[data-mentor-progress]')).toHaveText('67%');
  await page.mouse.up();

  await page.keyboard.press('5');
  const lobe = await page.evaluate(() => {
    const { tools, stage, anatomyScene: A } = (window as any).__sim;
    const frontal = A.brain.frontal.position;
    const points = [-12, -9, -6, -3, 0].map(z => frontal.clone().add(frontal.clone().set(0, 0, z)));
    const from = tools.locate(points, (hit: any) => hit.kind === 'lobe' && hit.id === 'frontal');
    const edge = frontal.clone().set(frontal.x, -1, 0).project(stage.camera);
    const a = frontal.clone().project(stage.camera);
    const away = frontal.clone().set(a.x - edge.x, edge.y - a.y, 0).normalize().multiplyScalar(145);
    return { from, to: { x: from.x + away.x, y: from.y + away.y } };
  });
  await page.mouse.move(lobe.from.x, lobe.from.y);
  await page.mouse.down();
  expect(await page.evaluate(() => (window as any).__sim.tools.active), JSON.stringify(lobe)).toBe(true);
  await page.mouse.move(lobe.to.x, lobe.to.y, { steps: 8 });
  await expect.poll(() => page.evaluate(() => (window as any).__sim.state.retraction)).toBeGreaterThanOrEqual(0.68);
  await expect(page.locator('[aria-current=step]')).toHaveText('Identify M1');
  await page.mouse.up();
});
