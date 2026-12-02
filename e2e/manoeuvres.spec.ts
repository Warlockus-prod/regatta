import { test, expect, type Page } from '@playwright/test';

// ============================================================================
// Manoeuvres (/manoeuvres) and the radio phonetic drill (/radio/alfabet).
// Contract: a fresh device sees the exercise list with only the first exercise
// of each track open (and no ghost until a best attempt exists); the briefing starts a live attempt; a throttle detent
// moves the boat (HUD speed and the scene's speed rise from zero); the trainer's
// controls open on the helm wheel, and in slider mode holding the helm button or
// the rudder slider turns the rudder; the 3D harbour switches camera, turns under
// a drag and resets the view (or the plan shows without WebGL); a sailed course opens in turn and names its legs; no page
// error and no console error.
// The drill page answers a recognition question and gives feedback.
// ============================================================================

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  return errors;
}

test('Manoeuvres: list, briefing, start and the throttle change the HUD', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/manoeuvres?lang=en');

  const first = page.getByTestId('exercise-alongside-onshore');
  await expect(first).toBeEnabled();
  // The second engine exercise opens only after a star on the first.
  await expect(page.getByTestId('exercise-alongside-offshore')).toBeDisabled();

  await first.click();
  const start = page.getByTestId('start');
  await expect(start).toBeVisible();
  await start.click();

  const scene = page.getByTestId('scene');
  await expect(scene).toHaveAttribute('data-status', 'running');
  const speed = page.getByTestId('hud-speed');
  const before = await speed.textContent();
  // At rest: the wind may drift the yacht a few millimetres a second before the first read.
  expect(Number(await scene.getAttribute('data-speed'))).toBeLessThan(0.05);

  await page.getByTestId('throttle-1').click();
  await expect(page.getByTestId('throttle-1')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => Number(await scene.getAttribute('data-speed'))).toBeGreaterThan(0.2);
  await expect(speed).not.toHaveText(before ?? '');
  expect(errors).toEqual([]);
});

// Split from the throttle case (slow 3D frames on a runner without a GPU, see AGENTS.md).
test('Manoeuvres: the trainer controls, the helm wheel and the slider mode turn the rudder', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/manoeuvres?lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  const scene = page.getByTestId('scene');
  await expect(scene).toHaveAttribute('data-status', 'running');

  // The trainer's controls: the helm wheel first, then sliders with the arrows.
  await expect(page.getByTestId('controls')).toHaveAttribute('data-mode', 'wheels');
  await expect(page.getByTestId('wheel-deck')).toBeVisible();
  // A quarter turn of the wheel clockwise puts the rudder to starboard.
  const wheel = (await page.getByTestId('wheel-helm').boundingBox())!;
  const [cx, cy, r] = [wheel.x + wheel.width / 2, wheel.y + wheel.height / 2, wheel.width * 0.4];
  await page.mouse.move(cx, cy - r);
  await page.mouse.down();
  for (const a of [20, 45, 70, 90]) await page.mouse.move(cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180));
  await page.mouse.up();
  await expect.poll(async () => Number(await scene.getAttribute('data-helm'))).toBeGreaterThan(0.1);

  await page.getByTestId('mode-sliders').click();
  await expect(page.getByTestId('controls')).toHaveAttribute('data-mode', 'sliders');
  await page.getByTestId('helm-centre').click();
  await expect.poll(async () => Number(await scene.getAttribute('data-helm'))).toBe(0);

  const helm = page.getByTestId('helm-starboard');
  const box = (await helm.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(async () => Number(await scene.getAttribute('data-helm'))).toBeGreaterThan(0.1);
  await page.mouse.up();
  const held = Number(await scene.getAttribute('data-helm'));

  await page.getByTestId('helm-centre').click();
  await expect.poll(async () => Number(await scene.getAttribute('data-helm'))).toBe(0);
  expect(held).toBeGreaterThan(0.1);

  await page.getByTestId('rudder-slider').fill('-20');
  await expect.poll(async () => Number(await scene.getAttribute('data-helm'))).toBeLessThan(-0.3);

  expect(errors).toEqual([]);
});

// The prediction line (owner decision 2026-12-01): on by default, a look-ahead of
// about 12 s reaches the scene, switching it off clears it and the choice
// survives a reload (it is stored with the stars).
test('Manoeuvres: the prediction line is on by default and stays off once switched off', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/manoeuvres?lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  const scene = page.getByTestId('scene');
  const toggle = page.getByTestId('prediction');
  await expect(toggle).toBeChecked();
  // A fresh device has no best attempt yet, so no ghost switch.
  await expect(page.getByTestId('ghost')).toHaveCount(0);
  await expect(scene).toHaveAttribute('data-ghost', 'off');
  await expect(scene).toHaveAttribute('data-prediction', 'on');
  await expect.poll(async () => Number(await scene.getAttribute('data-ahead')), { timeout: 15_000 }).toBeGreaterThan(1);

  await toggle.uncheck();
  await expect(scene).toHaveAttribute('data-prediction', 'off');
  await expect.poll(async () => await scene.getAttribute('data-ahead')).toBe('');

  await page.reload();
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  await expect(page.getByTestId('prediction')).not.toBeChecked();
  await expect(page.getByTestId('scene')).toHaveAttribute('data-prediction', 'off');
  expect(errors).toEqual([]);
});

// The ghost of the best attempt (owner decision 2026-12-01): a stored best
// attempt sails along, its switch turns it off and the choice survives a reload.
// The row is the shape src/features/manoeuvres/replay.ts stores (model 1: ADR-0024).
test('Manoeuvres: the ghost of the best attempt sails along and stays off once switched off', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('regatta.manoeuvres.ghost.v1.alongside-onshore',
      JSON.stringify({ version: 1, model: 1, stars: 3, time: 60, dt: 0.2, track: [-450, -85, 900, -440, -85, 900, -430, -85, 900] }));
  });
  await page.goto('/manoeuvres?lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  const scene = page.getByTestId('scene');
  const toggle = page.getByTestId('ghost');
  await expect(toggle).toBeChecked();
  await expect(scene).toHaveAttribute('data-ghost', 'on');
  await toggle.uncheck();
  await expect(scene).toHaveAttribute('data-ghost', 'off');

  await page.reload();
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  await expect(page.getByTestId('ghost')).not.toBeChecked();
  await expect(page.getByTestId('scene')).toHaveAttribute('data-ghost', 'off');
  expect(errors).toEqual([]);
});

// A case of its own: on a runner without a GPU every 3D frame is slow (see AGENTS.md, do not raise the limit, split).
test('Manoeuvres in 3D: the harbour view and the view from astern', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/manoeuvres?lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  const scene = page.getByTestId('scene');
  await expect(scene).toHaveAttribute('data-status', 'running');
  // The attempt is the 3D harbour wherever WebGL exists; a browser without it gets the plan.
  if (!(await page.getByTestId('scene-3d').count())) {
    await expect(scene.locator('canvas')).toBeVisible();
    expect(errors).toEqual([]);
    return;
  }
  await expect(scene.locator('canvas')).toBeVisible();
  const camera = page.getByTestId('camera');
  await expect(camera).toHaveText('Behind the yacht');
  await camera.click();
  await expect(camera).toHaveText('Harbour view');
  expect(errors).toEqual([]);
});

// Split from the camera switch for the same reason: a free view, a drag turns and tilts the scene
// and offers to reset it (owner, 2026-12-02: "turn the 3D as I like, zoom in").
test('Manoeuvres in 3D: a drag turns the harbour and the view resets', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/manoeuvres?lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  const scene = page.getByTestId('scene');
  await expect(scene).toHaveAttribute('data-status', 'running');
  if (!(await page.getByTestId('scene-3d').count())) { expect(errors).toEqual([]); return; }
  const canvas = scene.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(page.getByTestId('view-reset')).toHaveCount(0);
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 30);
  await page.mouse.up();
  await expect(page.getByTestId('view-reset')).toBeVisible();
  await page.getByTestId('view-reset').click();
  await expect(page.getByTestId('view-reset')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// The three sailed courses (the old mark missions): they follow the sail track, the briefing
// draws each mark's arc on the side to leave it, and the HUD names the leg under way.
test('Manoeuvres: a sailed course opens after the sail track and shows its legs', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    window.localStorage.setItem('regatta.manoeuvres.v1', JSON.stringify({ version: 1, stars: { 'gates-sail': 2, 'station-sail': 1, 'beam-run': 1 } }));
  });
  await page.goto('/manoeuvres?lang=en');
  const course = page.getByTestId('exercise-windward-return');
  await expect(course).toBeEnabled();
  await expect(page.getByTestId('exercise-tack-twice')).toBeDisabled();

  await course.click();
  await expect(page.getByText('round each mark on the side shown')).toBeVisible();
  await expect(page.locator('figure svg polyline[marker-end="url(#round-windward-return)"]')).toHaveCount(1);

  await page.getByTestId('start').click();
  await expect(page.getByTestId('scene')).toHaveAttribute('data-status', 'running');
  await expect(page.getByTestId('hud-target')).toHaveText(/^1\/3, /);
  await expect(page.getByTestId('hud-target').locator('xpath=preceding-sibling::dt')).toHaveText('Gate');
  expect(errors).toEqual([]);
});

test('Manoeuvres on a phone: the controls stay reachable without horizontal scroll', async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/manoeuvres?lang=ru');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  await expect(page.getByTestId('scene')).toHaveAttribute('data-status', 'running');
  await expect(page.getByTestId('wheel-deck')).toBeVisible();
  const deck = (await page.getByTestId('wheel-deck').boundingBox())!;
  expect(deck.x).toBeGreaterThanOrEqual(0);
  expect(deck.x + deck.width).toBeLessThanOrEqual(390);
  await page.getByTestId('mode-sliders').click();
  for (const id of ['mode-wheels', 'helm-port', 'helm-centre', 'helm-starboard', 'throttle-0']) {
    const control = page.getByTestId(id);
    await control.scrollIntoViewIfNeeded();
    const box = (await control.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('Radio phonetic drill: learn table and a recognition answer', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/radio/alfabet?lang=en');
  await expect(page.getByTestId('phonetic-table')).toBeVisible();
  await expect(page.getByTestId('phonetic-A')).toContainText('Alfa');

  await page.getByTestId('tab-recognise').click();
  const option = page.getByTestId('recognise-option').first();
  await expect(option).toBeEnabled();
  await option.click();
  await expect(page.getByTestId('recognise-feedback')).toBeVisible();
  await page.getByTestId('recognise-next').click();
  await expect(page.getByTestId('recognise-option').first()).toBeEnabled();

  expect(errors).toEqual([]);
});
