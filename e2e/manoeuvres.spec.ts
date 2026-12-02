import { test, expect, type Page } from '@playwright/test';

// ============================================================================
// Manoeuvres (/manoeuvres) and the radio phonetic drill (/radio/alfabet).
// Contract: a fresh device sees the exercise list with only the first exercise
// of each track open; the briefing starts a live attempt; the engine lever beside
// the helm wheel (the shared ThrottleLever) moves the boat (HUD speed and the scene's
// speed rise from zero); the trainer's
// controls open on the helm wheel, and in slider mode holding the helm button or
// the rudder slider turns the rudder; the 3D harbour switches camera, turns under
// a drag and resets the view (or the plan shows without WebGL); a sailed course opens in turn and names its legs; no page
// error and no console error.
// On a phone an attempt is the same game screen as the trainers (docs/design/UNIFIED-STANDARD.md,
// rule E-1): the scene under the whole screen, the wheels and the lever on the water, upright
// and turned, with the sliders behind the same menu and settings.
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

  // One lever, as in every motor module: a key steps one detent, a finger picks the detent under it.
  const lever = page.getByTestId('throttle-lever');
  await expect(lever).toHaveAttribute('data-value', '0');
  await lever.focus();
  await page.keyboard.press('ArrowDown');
  await expect(lever).toHaveAttribute('data-value', '-0.4');
  await expect(lever).toHaveAttribute('aria-valuetext', 'Slow astern');
  const track = (await lever.locator('[data-lever-track]').boundingBox())!;
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.08);
  await expect(lever).toHaveAttribute('data-value', '1');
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

test('Manoeuvres on a phone: the game screen, the lever on the water and the sliders behind the menu', async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/manoeuvres?lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  await expect(page.getByTestId('scene')).toHaveAttribute('data-status', 'running');

  // The trainers' shell: the scene under the whole workspace, the dock on the water, nothing to scroll.
  const workspace = (await page.getByTestId('trainer-workspace').boundingBox())!;
  // The 3D harbour, or the plan where WebGL is missing, is painted under the bar and the dock alike.
  const view = page.getByTestId((await page.getByTestId('scene-3d').count()) ? 'scene-3d' : 'scene');
  const painted = (await view.boundingBox())!;
  expect(painted.height).toBeGreaterThan(workspace.height * 0.85);
  expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
  await expect(page.getByTestId('control-dock')).toHaveAttribute('data-mode', 'wheels');

  // The helm and the engine lever side by side, inside the screen, apart, each a real target.
  const deck = (await page.getByTestId('wheel-deck').boundingBox())!;
  const helm = (await page.getByTestId('wheel-helm').boundingBox())!;
  const lever = page.getByTestId('throttle-lever');
  const leverBox = (await lever.boundingBox())!;
  expect(deck.x).toBeGreaterThanOrEqual(0);
  expect(deck.x + deck.width).toBeLessThanOrEqual(390);
  expect(leverBox.x + leverBox.width).toBeLessThanOrEqual(390);
  expect(helm.x + helm.width).toBeLessThanOrEqual(leverBox.x);
  expect(leverBox.height).toBeGreaterThanOrEqual(5 * 24);
  const track = (await lever.locator('[data-lever-track]').boundingBox())!;
  expect(track.width).toBeGreaterThanOrEqual(44);
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.92);
  await expect(lever).toHaveAttribute('data-value', '-1');

  // The sliders live where they live in every trainer: menu, settings, Sliders.
  await page.getByTestId('control-menu-open').click();
  await page.getByTestId('control-settings-open').click();
  const settings = page.getByTestId('control-settings');
  await settings.getByRole('radio', { name: 'Sliders', exact: true }).click();
  await settings.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByTestId('control-dock')).toHaveAttribute('data-mode', 'sliders');
  for (const id of ['helm-port', 'helm-centre', 'helm-starboard', 'throttle-0']) {
    const control = page.getByTestId(id);
    await control.scrollIntoViewIfNeeded();
    const box = (await control.boundingBox())!;
    expect(box.height, id).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width, id).toBeLessThanOrEqual(390);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

// Split from the upright case: every 3D frame is slow on a runner without a GPU (see AGENTS.md).
test('Manoeuvres on a turned phone: the helm under the left thumb, the lever under the right', async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/manoeuvres?embed=1&lang=en');
  await page.getByTestId('exercise-alongside-onshore').click();
  await page.getByTestId('start').click();
  await expect(page.getByTestId('scene')).toHaveAttribute('data-status', 'running');
  await expect(page.locator('[data-corners="true"]')).toHaveCount(1);
  const helm = (await page.getByTestId('wheel-helm').boundingBox())!;
  const lever = (await page.getByTestId('throttle-lever').boundingBox())!;
  const menu = (await page.getByTestId('control-menu-open').boundingBox())!;
  expect(helm.x + helm.width).toBeLessThan(844 / 3);
  expect(lever.x).toBeGreaterThan(844 * 2 / 3);
  expect(lever.x + lever.width).toBeLessThanOrEqual(844);
  expect(lever.y + lever.height).toBeLessThanOrEqual(390);
  // The menu button and the lever never cover each other.
  expect(menu.x + menu.width <= lever.x || lever.x + lever.width <= menu.x || menu.y + menu.height <= lever.y || lever.y + lever.height <= menu.y).toBe(true);
  expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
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
