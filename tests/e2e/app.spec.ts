import { expect, test, type Page } from '@playwright/test';

const event = (e: unknown) => `data: ${JSON.stringify(e)}\n\n`, line = (emotion: string, text: string, index: number) => event({ type: 'sentence', sentence: { emotion, text, turn: 1, index, sig: 'x' } });
const reply = (...lines: [string, string][]) => lines.map(([e, t], i) => line(e, t, i)).join('') + event({ type: 'done', ttftMs: 200, model: 'recorded', failover: false });

/** Answers the app with a recorded reply and counts the questions. Also fails the test on any page error. */
async function answer(page: Page, body: string) {
  const seen = { asked: 0, errors: [] as string[] }; page.on('pageerror', (e) => seen.errors.push(e.message));
  await page.route('**/api/chat', (r) => { if (r.request().method() !== 'POST') return r.fulfill({ status: 204 }); seen.asked++; return r.fulfill({ status: 200, contentType: 'text/event-stream', body }); }); return seen;
}
const agree = (page: Page) => page.addInitScript(() => localStorage.setItem('pobbo.agreed.v1', 'yes'));
const say = async (page: Page, words: string) => { const box = page.locator('input[name=words]'); if (!(await box.isVisible())) await page.getByLabel('Type instead').click(); await box.fill(words); await box.press('Enter'); };

test('nothing is sent before a grown-up agrees', async ({ page }) => {
  const seen = await answer(page, reply(['surprised', 'Ooh, a frog!'], ['love', 'I love frogs.'])); await page.goto('/play/pobbo');
  await say(page, 'I saw a frog'); await page.getByText('Not now').click(); await expect(page.locator('dialog')).toHaveCount(0); expect(seen.asked).toBe(0);
  await say(page, 'I saw a frog'); await page.getByText('Yes, let’s talk').click(); await expect(page.locator('main[data-replies="1"]')).toBeVisible({ timeout: 20_000 }); expect(seen).toEqual({ asked: 1, errors: [] });
});

test('Ziggy changes colour without asking a model', async ({ page }) => {
  const seen = await answer(page, reply(['happy', 'This must not be needed.'])); await agree(page); await page.goto('/play/ziggy');
  await say(page, 'Ziggy, turn blue!'); await expect(page.getByText(/blue/i).first()).toBeVisible(); await expect(page.locator('main[data-phase="speaking"]')).toBeVisible(); expect(seen).toEqual({ asked: 0, errors: [] });
});

test('a story waits for the child to choose', async ({ page }) => {
  const seen = await answer(page, reply(['happy', 'The moon has one cold foot.'], ['thinking', 'Where shall we look?'])); await agree(page); await page.goto('/play/snoozle/story');
  await page.getByText('The moon’s lost sock').click(); await page.getByText('Look under the sea').click({ timeout: 20_000 }); await expect(page.locator('main[data-replies="2"]')).toBeVisible({ timeout: 20_000 }); expect(seen).toEqual({ asked: 2, errors: [] });
});

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900]] as const) test(`every page fits ${width} x ${height}`, async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage(), errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  for (const path of ['/', '/film', '/grown-ups', '/play/pobbo', '/play/ziggy', '/play/snoozle/story', '/play/pobbo/copy']) { await page.goto(path); await page.waitForTimeout(200); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0); }
  expect(errors).toEqual([]); await page.context().close();
});

test('the video plays with subtitles, and the slides are there', async ({ page }) => {
  for (const path of ['/#how', '/film']) { await page.goto(path); expect(await page.locator('video').count()).toBe(0); await page.getByRole('button', { name: 'Play the video' }).click();
    const film = page.locator('video'); await film.evaluate(async (v: HTMLVideoElement) => { v.muted = true; await v.play(); }); await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.3); expect(await film.evaluate((v: HTMLVideoElement) => v.textTracks.length)).toBe(1); }
  for (const name of ['Slides', 'PowerPoint']) expect((await page.request.head((await page.getByRole('link', { name }).getAttribute('href'))!)).status()).toBe(200);
});
