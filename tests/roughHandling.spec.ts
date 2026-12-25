import { expect, test } from './fixture';
import { openField } from './openField';

test('a rough dissector sweep can rupture the dome and raise blood loss', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Begin procedure' }).click();
  expect((await openField(page)).active).toBe(4);
  const result = await page.evaluate(() => {
    const { anatomyScene: A, tools, state, step } = (window as any).__sim;
    const dome = A.aneurysm.sac;
    const vertices = dome.geometry.attributes.position;
    const points = [];
    for (let i = 0; i < vertices.count; i += 9) {
      points.push(dome.localToWorld(dome.position.clone().fromBufferAttribute(vertices, i)));
    }
    tools.select('dissector');
    const first = tools.locate(points, (hit: any) => hit.id === 'dome');
    if (!first) throw new Error('Dome hidden from the microscope');
    tools.move(first.x, first.y);
    tools.press();
    const from = tools.hover.point.clone();
    const second = tools.locate(points, (hit: any) => hit.id === 'dome' && hit.point.distanceTo(from) >= 1.8);
    if (!second) throw new Error('No second point on the dome');
    for (let i = 0; i < 240 && !state.activeRupture; i++) {
      const point = i % 2 === 0 ? second : first;
      tools.move(point.x, point.y);
      tools.update(1 / 60);
      step(1);
    }
    tools.release();
    step(300);
    const blood = state.vitals.ebl;
    state.neckClosed = true;
    step(1);
    const closed = !state.activeRupture;
    state.neckClosed = false;
    step(1);
    return { ruptured: state.ruptured, blood, rough: state.roughEvents, closed, reopened: state.activeRupture };
  });
  expect(result.ruptured).toBe(true);
  expect(result.closed).toBe(true);
  expect(result.reopened).toBe(true);
  expect(result.blood).toBeGreaterThan(80);
  expect(result.rough).toBeGreaterThan(0);
});
