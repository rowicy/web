import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const [baseline, candidate] = process.argv
  .slice(2)
  .map(value => new URL(value));
for (const origin of [baseline, candidate]) {
  assert.equal(
    origin?.hostname,
    '127.0.0.1',
    'Supply two loopback preview URLs'
  );
}

const pages = [
  ['/', {}],
  ['/gallery/', { galleryCard: 'main a.group' }],
  [
    '/blog/astro-rss-improvements/',
    { linkCard: '[data-regression-link-card]' },
  ],
];
const viewports = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

async function measure(page, origin, path, extraSelectors) {
  const response = await page.goto(new URL(path, origin).href, {
    waitUntil: 'load',
  });
  assert.ok(
    response?.ok(),
    `${origin.href} ${path} returned ${response?.status()}`
  );
  return page.evaluate(async extra => {
    await document.fonts.ready;

    if (extra.linkCard) {
      // Use fixed markup so a remote Open Graph response cannot affect the comparison.
      const card = document.createElement('a');
      card.className = 'remark-link-card-plus__card';
      card.setAttribute('data-regression-link-card', '');
      card.href = '#';
      card.textContent = 'Link card';
      document.querySelector('.blog-body').append(card);
    }

    const selectors = {
      header: 'header',
      headerContainer: 'header > div',
      main: 'main',
      footerContainer: 'footer > div',
      ...extra,
    };
    const elements = Object.fromEntries(
      Object.entries(selectors).map(([name, selector]) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing element: ${selector}`);
        const style = getComputedStyle(element);
        const { x, width } = element.getBoundingClientRect();
        // v4 emits extra transparent shadows for composable ring utilities.
        const visibleShadows = style.boxShadow
          .split(/,\s*(?=(?:rgba?|color)\()/)
          .filter(shadow => !shadow.startsWith('rgba(0, 0, 0, 0)'));
        return [
          name,
          {
            x,
            width,
            display: style.display,
            position: style.position,
            paddingStart: style.paddingInlineStart,
            paddingEnd: style.paddingInlineEnd,
            maxWidth: style.maxWidth,
            fontFamily: style.fontFamily,
            background: style.backgroundColor,
            color: style.color,
            radius: style.borderRadius,
            visibleShadows,
            ...(name === 'linkCard' && {
              height: style.height,
              textDecoration: style.textDecorationLine,
            }),
          },
        ];
      })
    );
    return {
      elements,
      horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  }, extraSelectors);
}

const browser = await chromium.launch();
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    const origins = new Set([baseline.origin, candidate.origin]);
    await context.route('**/*', route =>
      origins.has(new URL(route.request().url()).origin)
        ? route.continue()
        : route.abort()
    );
    const page = await context.newPage();
    for (const [path, extraSelectors] of pages) {
      const before = await measure(page, baseline, path, extraSelectors);
      const after = await measure(page, candidate, path, extraSelectors);
      assert.deepEqual(after, before, `${viewport.width}px ${path}`);
      console.log(`PASS ${viewport.width}px ${path}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
