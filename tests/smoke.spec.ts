import { expect, test } from '@playwright/test';

test('microscope renders and the configured anatomy clears the dome', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByRole('note')).toContainText('Educational demonstration only');
  await page.getByRole('button', { name: 'Begin procedure' }).click();

  const scene = await page.evaluate(() => {
    const { stage, anatomyScene: A } = (window as any).__sim;
    const { aneurysm } = A;
    const home = stage.camera.position.toArray();
    const gl = stage.renderer.getContext();
    stage.render(0);
    const pixel = new Uint8Array(4);
    gl.readPixels(gl.drawingBufferWidth / 2, gl.drawingBufferHeight / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    aneurysm.sac.geometry.computeBoundingBox();
    const box = aneurysm.sac.geometry.boundingBox;
    const clearances = [...A.vessels.vessels, ...A.nerves.nerves]
      .filter(({ id }) => id !== 'ICA')
      .map(({ id, mesh }) => {
        const vertices = mesh.geometry.attributes.position;
        const point = aneurysm.domeCenterWorld.clone();
        let clearance = Infinity;
        for (let i = 0; i < vertices.count; i++) {
          point.fromBufferAttribute(vertices, i);
          if (id === 'PCom' && i < 9 * 21) continue;
          clearance = Math.min(clearance, point.distanceTo(aneurysm.domeCenterWorld) - aneurysm.radius);
        }
        return { id, clearance };
      });
    stage.camera.position.x += 20;
    stage.controls.update();
    return { home, pixel: Array.from(pixel), size: box.max.x - box.min.x, diameter: aneurysm.radius * 2, clearances };
  });
  expect(scene.pixel.slice(0, 3).some((value) => value > 12)).toBe(true);
  expect(Math.abs(scene.size - scene.diameter)).toBeLessThan(0.3);
  for (const { id, clearance } of scene.clearances) expect(clearance, id).toBeGreaterThan(0);
  await page.keyboard.press('r');
  await expect.poll(() => page.evaluate(() => (window as any).__sim.stage.camera.position.toArray()
    .map((value: number) => Math.round(value * 100)))).toEqual(scene.home.map((value: number) => Math.round(value * 100)));
  await page.screenshot({ path: 'shots/m1-microscope.png', animations: 'disabled' });
  expect(errors).toEqual([]);
});


