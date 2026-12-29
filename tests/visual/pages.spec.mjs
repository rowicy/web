import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { expect, test } from '@playwright/test';

const baseline = 'http://127.0.0.1:4371';
const candidate = 'http://127.0.0.1:4372';
const origins = new Set([baseline, candidate]);
const approvals = JSON.parse(
  await readFile(new URL('./approved-diffs.json', import.meta.url), 'utf8')
);
const pages = {
  home: '/',
  gallery: '/gallery/',
  article: '/blog/centering-input-number/',
};
const screenshotOptions = {
  fullPage: true,
  animations: 'disabled',
  caret: 'hide',
  scale: 'css',
};

async function screenshot(page, origin, path) {
  const response = await page.goto(new URL(path, origin).href, {
    waitUntil: 'load',
  });
  expect(response?.ok()).toBe(true);
  await expect(page.locator('main')).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].flatMap(image => {
        const url = new URL(image.currentSrc || image.src, location.href);
        if (url.origin !== location.origin) return [];
        image.loading = 'eager';
        return [image.decode()];
      })
    );
  });
  return page.screenshot(screenshotOptions);
}

const digest = buffer => createHash('sha256').update(buffer).digest('hex');

for (const [name, path] of Object.entries(pages)) {
  test(name, async ({ context, page }, testInfo) => {
    await context.route('**/*', route =>
      origins.has(new URL(route.request().url()).origin)
        ? route.continue()
        : route.abort()
    );
    const before = await screenshot(page, baseline, path);
    const after = await screenshot(page, candidate, path);
    const key = `${testInfo.project.name}/${name}`;
    const approval = { baseline: digest(before), candidate: digest(after) };

    if (
      approvals[key]?.baseline === approval.baseline &&
      approvals[key]?.candidate === approval.candidate
    ) {
      return;
    }

    const snapshotName = `${name}.png`;
    const expectedPath = testInfo.snapshotPath(snapshotName);
    await mkdir(dirname(expectedPath), { recursive: true });
    await writeFile(expectedPath, before);

    try {
      expect(after).toMatchSnapshot(snapshotName, {
        threshold: 0.1,
        maxDiffPixels: 0,
      });
    } catch (error) {
      await writeFile(
        testInfo.outputPath('approval.json'),
        JSON.stringify({ [key]: approval }, null, 2) + '\n'
      );
      throw error;
    }
  });
}
