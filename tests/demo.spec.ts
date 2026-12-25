
import { expect, test } from './fixture';

test('demo plays through real tool actions and debrief shows recorded values', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watch demo' }).click();
  await expect(page.locator('.demo-status')).toBeVisible();
  await expect(page.locator('.checklist li.done').first()).toBeVisible({ timeout: 45000 });
  await expect(page.locator('.checklist li.done').nth(2)).toBeVisible({ timeout: 45000 });
  await page.screenshot({ path: 'shots/simulator.png', animations: 'disabled' });
  const debrief = page.getByRole('dialog', { name: 'Run debrief' });
  await expect(debrief).toBeVisible({ timeout: 60000 });
  const result = await page.evaluate(() => {
    const { clips, sim, state, procedure } = (window as any).__sim;
    return { active: procedure.active, time: sim.time, closure: clips.result.closure,
      ebl: Math.round(sim.ebl) + ' mL', mep: Math.round(sim.lowestMep) + '%',
      events: String(state.roughEvents), rupture: state.ruptured ? 'Yes' : 'No' };
  });
  expect(result.active).toBe(6);
  expect(result.time).toBeGreaterThan(5);
  await expect(debrief.locator('[data-stat="debrief.closure"]')).toHaveText(result.closure + '%');
  await expect(debrief.locator('[data-stat="vital.ebl"]')).toHaveText(result.ebl);
  await expect(debrief.locator('[data-stat="debrief.events"]')).toHaveText(result.events);
  await expect(debrief.locator('[data-stat="debrief.lowest"]')).toHaveText(result.mep);
  await expect(debrief.locator('[data-stat="debrief.rupture"]')).toHaveText(result.rupture);
  await expect(debrief.locator('li')).toHaveCount(3);
  await page.screenshot({ path: 'shots/m6-debrief.png', animations: 'disabled' });
});

test('Japanese covers start, procedure and debrief, and input takes over the demo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '日本語' }).click();
  await expect(page.getByRole('note')).toContainText('教育・デモンストレーション専用');
  await page.getByRole('button', { name: 'デモを見る' }).click();
  const status = page.locator('.demo-status');
  await expect(status).toContainText('デモ実行中');
  await page.locator('.viewport canvas').click({ position: { x: 560, y: 400 } });
  await expect(status).toBeHidden();
  await expect(page.locator('.mentor')).toContainText('シルビウス裂を開放');
  await page.getByRole('button', { name: '手順を終了' }).click();
  const debrief = page.getByRole('dialog', { name: '手順の振り返り' });
  await expect(debrief).toBeVisible();
  const allVisible = await page.locator('body').innerText();
  const englishWords = allVisible.match(/[a-zA-Z]{2,}/g) ?? [];
  expect([...new Set(englishWords)].filter(word => !['IC', 'PC', 'ICG', 'SpO', 'mm', 'mmHg', 'mL', 'bpm', 'Alt'].includes(word))).toEqual([]);
  await page.screenshot({ path: 'shots/m6-ja.png', animations: 'disabled' });

  await page.reload();
  await page.getByRole('button', { name: 'Watch demo' }).click();
  await page.keyboard.press('2');
  await expect(status).toBeHidden();
  await expect(page.locator('[data-tool="scissors"]')).toHaveClass(/active/);
});
