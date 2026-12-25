import { expect, test } from '@playwright/test';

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

  const run = await page.evaluate(() => {
    const { state, stage, anatomyScene: A, tools, pool, procedure } = (window as any).__sim;
    const center = A.aneurysm.neckWorld.clone();
    const point = (x: number, y: number, z: number) => center.clone().set(x, y, z);
    const go = (pos: { x: number; y: number }) => {
      tools.move(pos.x, pos.y);
      return tools.press();
    };
    const hold = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        tools.update(1 / 60);
        pool.update(1 / 60, i / 60);
      }
      tools.release();
    };
    tools.select('suction');
    const before = state.csfLevel;
    pool.aspirate(1);
    const trapped = state.csfLevel;
    tools.select('scissors');
    for (const membrane of A.arachnoid.segments) {
      const points = [-3, 0, 3].flatMap(x => [-2, 0, 2].map(z => membrane.position.clone().add(point(x, 0, z))));
      const target = tools.locate(points, (hit: any) => hit.kind === 'arachnoid');
      if (target && go(target)) hold(1);
    }
    tools.select('spatula');
    const frontal = A.brain.frontal.position;
    const lobe = tools.locate([frontal], (hit: any) => hit.kind === 'lobe' && hit.id === 'frontal');
    if (lobe && go(lobe)) {
      const edge = point(frontal.x, -1, 0).project(stage.camera);
      const a = frontal.clone().project(stage.camera);
      const away = point(a.x - edge.x, edge.y - a.y, 0).normalize();
      tools.move(lobe.x + away.x * 500, lobe.y + away.y * 500);
      hold(1);
    }
    const tightRetraction = state.retraction;
    tools.select('suction');
    const suction = tools.locate([-10,-5,0,5,10,15].flatMap(x => [-4,-2,0,2,4].map(z => point(x, pool.mesh.position.y, z))), (hit: any) => hit.kind === 'pool');
    if (suction && go(suction)) hold(180);
    tools.select('spatula');
    if (lobe && go(lobe)) {
      const edge = point(frontal.x, -1, 0).project(stage.camera);
      const a = frontal.clone().project(stage.camera);
      const away = point(a.x - edge.x, edge.y - a.y, 0).normalize();
      tools.move(lobe.x + away.x * 100, lobe.y + away.y * 100);
      hold(1);
    }
    const stages = [procedure.active];
    tools.select('dissector');
    function touch(id: string, accept: (hit: any) => boolean = () => true) {
      const structure = [...A.vessels.vessels, ...A.nerves.nerves].find((item: any) => item.id === id);
      const target = tools.locate(structure.curve.getSpacedPoints(50), (hit: any) => hit.id === id && accept(hit));
      if (target && go(target)) tools.release();
    }
    const junction = A.vessels.vessels.find((v: any) => v.id === 'M1').curve.getPointAt(0);
    touch('PCom');
    const ignoredEarlyPcom = !procedure.checked.has('task.pcom');
    touch('M1', h => h.point.distanceTo(junction) > 5);
    const halfway = procedure.percent;
    touch('M1', h => h.point.distanceTo(junction) <= 5);
    stages.push(procedure.active);
    touch('ICA');
    touch('optic');
    stages.push(procedure.active);
    touch('PCom');
    for (const strand of A.adhesions.strands) {
      const target = tools.locate(strand.points, (hit: any, ray: any) => hit.kind !== 'lobe' &&
        strand.points.some((p: any) => p.distanceTo(hit.point) < 2.9 && ray.distanceSqToPoint(p) < 1));
      if (target && go(target)) hold(1);
    }
    tools.select('bipolar');
    if (lobe && go(lobe)) hold(1);

    return { stages, active: procedure.active, halfway, ignoredEarlyPcom, before, trapped, cut: state.arachnoidCut.size, tightRetraction,
      drained: state.csfLevel, freed: state.adhesionsFreed.size, coagulations: state.coagulations };
  });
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

