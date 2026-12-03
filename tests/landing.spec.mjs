import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Keep tests hermetic by blocking external analytics requests.
  await page.route('https://www.googletagmanager.com/**', (route) => route.abort());
});

test('serves expected Caddy security and caching headers', async ({ request }) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);

  const headers = response.headers();
  expect(headers['server']).toBeUndefined();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['content-security-policy']).toBe(
    "frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
  );
  expect(headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
  expect(headers['permissions-policy']).toBe('camera=(), geolocation=(), microphone=()');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['cache-control']).toBe('public, max-age=3600, stale-while-revalidate=86400');
});

test('serves custom 404 page with no-store Cache-Control for unknown paths', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist');
  expect(response.status()).toBe(404);
  expect(response.headers()['cache-control']).toBe('no-store');
  await expect(page).toHaveTitle('404 — Julian V. Modesto');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('404');
  await expect(page.getByRole('link', { name: 'home' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'blog' })).toHaveAttribute('href', '/blog/');
});

test('permanently redirects alternate domains to www.julianvmodesto.com', async ({ request }) => {
  const response = await request.get('/blog/', {
    headers: { Host: 'julianvmodesto.com' },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(301);
  expect(response.headers()['location']).toBe('https://www.julianvmodesto.com/blog/');
});

test('serves robots.txt pointing to blog sitemap', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Sitemap: https://www.julianvmodesto.com/blog/sitemap.xml');
});

test('renders semantic HTML, metadata, and speculation rules', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Julian V. Modesto');
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
    'content',
    'light dark',
  );
  await expect(page.locator('meta[name="text-scale"]')).toHaveAttribute('content', 'scale');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://www.julianvmodesto.com/',
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'Julian V. Modesto',
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');

  const speculationText = await page
    .locator('script[type="speculationrules"]')
    .textContent();
  expect(JSON.parse(speculationText)).toEqual({
    prefetch: [
      {
        where: { href_matches: '/*' },
        eagerness: 'moderate',
      },
    ],
  });

  await expect(page.getByRole('link', { name: 'blog' })).toHaveAttribute('href', '/blog/');
  await expect(page.getByRole('link', { name: 'now' })).toHaveAttribute('href', '/now');

  await expect(page.locator('main')).toMatchAriaSnapshot(`
    - main:
      - heading "hi, i'm julian" [level=1]
      - navigation "Links":
        - list:
          - listitem:
            - link "github"
          - listitem:
            - link "linkedin"
          - listitem:
            - link "instagram"
          - listitem:
            - link "spotify"
          - listitem:
            - link "last.fm"
          - listitem:
            - link "goodreads"
          - listitem:
            - link "blog"
          - listitem:
            - link "now"
          - listitem:
            - link "email"
  `);
});

const viewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 390, height: 844 },
];

const colorSchemes = ['light', 'dark'];

for (const viewport of viewports) {
  for (const colorScheme of colorSchemes) {
    test(`visual snapshot (${viewport.name}, ${colorScheme} mode)`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.emulateMedia({ colorScheme });
      await page.goto('/');

      const rootColorScheme = await page.evaluate(() =>
        getComputedStyle(document.documentElement).colorScheme,
      );
      expect(rootColorScheme).toBe('light dark');

      await expect(page).toHaveScreenshot(`landing-${viewport.name}-${colorScheme}.png`, {
        fullPage: true,
      });
    });
  }
}
