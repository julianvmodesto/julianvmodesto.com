import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', (route) => route.abort());
});

test('serves blog, now rewrite, and RSS feed with security headers', async ({ request }) => {
  for (const path of ['/blog/', '/now', '/now/']) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['content-security-policy']).toBe(
      "frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    );
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  }

  const rss = await request.get('/blog/index.xml');
  expect(rss.status()).toBe(200);
  const rssBody = await rss.text();
  expect(rssBody).toContain('<rss');
  expect(rssBody).toContain('<link>https://www.julianvmodesto.com/blog/now/</link>');
  expect(rssBody).toContain('What I&#39;m doing /now');
});

test('renders semantic HTML and navigation on /blog/', async ({ page }) => {
  await page.goto('/blog/');

  await expect(page).toHaveTitle('Blog — Julian V. Modesto');
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
    'content',
    'light dark',
  );
  await expect(page.locator('meta[name="text-scale"]')).toHaveAttribute('content', 'scale');
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    'href',
    '/blog/index.xml',
  );

  await expect(page.locator('header')).toMatchAriaSnapshot(`
    - banner:
      - navigation "Site":
        - list:
          - listitem:
            - link "home"
          - listitem:
            - link "blog"
          - listitem:
            - link "now"
          - listitem:
            - link "rss"
  `);
  await expect(page.getByRole('link', { name: 'blog' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: 'rss' })).toHaveAttribute('href', '/blog/index.xml');

  await expect(page.locator('main')).toMatchAriaSnapshot(`
    - main:
      - heading "blog" [level=1]
      - list:
        - listitem:
          - link "What I'm doing /now"
  `);
});

test('renders semantic HTML on /now', async ({ page }) => {
  await page.goto('/now');

  await expect(page).toHaveTitle("What I'm doing /now — Julian V. Modesto");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://www.julianvmodesto.com/blog/now/',
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("What I'm doing /now");
  await expect(page.locator('article time')).toHaveAttribute('datetime', '2021-06-08');
  await expect(page.getByRole('link', { name: 'home' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'now', exact: true }).first()).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('reflows without horizontal overflow at 320px viewport width (WCAG 1.4.10)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/', '/blog/', '/now']) {
    await page.goto(path);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `unexpected horizontal overflow on ${path}`).toBe(false);
  }
});

const routes = [
  { slug: 'blog', path: '/blog/' },
  { slug: 'now', path: '/now' },
];

const viewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 390, height: 844 },
];

const colorSchemes = ['light', 'dark'];

for (const route of routes) {
  for (const viewport of viewports) {
    for (const colorScheme of colorSchemes) {
      test(`visual snapshot (${route.slug}, ${viewport.name}, ${colorScheme} mode)`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.emulateMedia({ colorScheme });
        await page.goto(route.path);

        const rootColorScheme = await page.evaluate(() =>
          getComputedStyle(document.documentElement).colorScheme,
        );
        expect(rootColorScheme).toBe('light dark');

        await expect(page).toHaveScreenshot(
          `${route.slug}-${viewport.name}-${colorScheme}.png`,
          { fullPage: true },
        );
      });
    }
  }
}
