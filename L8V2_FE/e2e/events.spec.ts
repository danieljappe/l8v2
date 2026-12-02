import { test, expect, type Page } from '@playwright/test';
import { seedConsent } from './helpers/consent';

/**
 * The events page lists admin-curated Instagram posts (placement "events").
 * The API is mocked for /api/instagram-posts so each partition — no posts,
 * one post, several posts — can be tested without database fixtures.
 */

const post = (n: number) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  url: `https://www.instagram.com/p/E2Epost000${n}/`,
  shortcode: `E2Epost000${n}`,
  kind: 'p',
  placement: 'events',
  sortOrder: n,
  isPublished: true,
  eventId: null,
  createdAt: '2030-01-01T00:00:00.000Z',
  updatedAt: '2030-01-01T00:00:00.000Z',
});

async function mockPosts(page: Page, posts: unknown[]) {
  await page.route(/\/api\/instagram-posts(\?|$)/, (route) => route.fulfill({ json: posts }));
  // Never reach the real Instagram from tests.
  await page.route(/^https:\/\/www\.instagram\.com\//, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html><body>instagram stub</body></html>' }),
  );
}

test.describe('Events page — Instagram announcements', () => {
  test('shows the "Kommende events" heading', async ({ page }) => {
    await seedConsent(page);
    await mockPosts(page, []);
    await page.goto('/events');
    await expect(page.getByRole('heading', { level: 1, name: 'Kommende events' })).toBeVisible();
  });

  test('no posts (EQ: empty) shows the follow-us state', async ({ page }) => {
    await seedConsent(page);
    await mockPosts(page, []);
    await page.goto('/events');
    await expect(page.getByTestId('events-empty')).toBeVisible();
    await expect(page.getByTestId('events-empty').getByRole('link', { name: /@aldrigl8/ })).toBeVisible();
  });

  test('before consent each post is a placeholder and no iframe loads', async ({ page }) => {
    await seedConsent(page); // reject all
    await mockPosts(page, [post(1), post(2)]);
    await page.goto('/events');
    await expect(page.getByTestId('embed-placeholder-instagram')).toHaveCount(2);
    await expect(page.locator('iframe')).toHaveCount(0);
    // The placeholder still offers a plain link to the post.
    await expect(page.getByRole('link', { name: 'Se opslaget på Instagram' }).first())
      .toHaveAttribute('href', 'https://www.instagram.com/p/E2Epost0001/');
  });

  test('with consent, posts render as Instagram embeds in admin order', async ({ page }) => {
    await seedConsent(page, { externalMedia: true });
    await mockPosts(page, [post(1), post(2), post(3)]);
    await page.goto('/events');
    const frames = page.locator('[data-testid="events-posts"] iframe');
    await expect(frames).toHaveCount(3);
    await expect(frames.nth(0)).toHaveAttribute('src', 'https://www.instagram.com/p/E2Epost0001/embed/');
    await expect(frames.nth(2)).toHaveAttribute('src', 'https://www.instagram.com/p/E2Epost0003/embed/');
  });

  test('lists no past events', async ({ page }) => {
    await seedConsent(page);
    await mockPosts(page, []);
    await page.goto('/events');
    await expect(page.getByText(/Afsluttet|Se Opsummering/)).toHaveCount(0);
  });

  test('navigates from home to /events', async ({ page }) => {
    await seedConsent(page);
    await page.goto('/home');
    await page.locator('a[href="/events"]').first().click();
    await expect(page).toHaveURL(/\/events$/);
  });
});
