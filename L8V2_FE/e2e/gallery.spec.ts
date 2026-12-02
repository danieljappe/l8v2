import { test, expect } from '@playwright/test';
import { seedConsent } from './helpers/consent';

const image = (n: number, eventId: string | null) => ({
  id: `00000000-0000-4000-8000-00000000010${n}`,
  filename: `photo${n}.jpg`,
  // Data URI so the test needs no uploaded files.
  url: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  eventId,
  category: 'event',
  isPublished: true,
  createdAt: '2030-01-01T00:00:00.000Z',
  updatedAt: '2030-01-01T00:00:00.000Z',
});

test.describe('Gallery — a plain photo stream', () => {
  test.beforeEach(async ({ page }) => {
    await seedConsent(page);
    await page.route(/\/api\/gallery(\?|$)/, (route) =>
      route.fulfill({ json: [image(1, '11111111-1111-4111-8111-111111111111'), image(2, null), image(3, null)] }),
    );
  });

  test('renders every photo once in the visible layout', async ({ page }) => {
    await page.goto('/gallery');
    await expect(page.getByTestId('gallery-stream')).toBeVisible();
    await expect(page.locator('[data-testid="gallery-photo"]:visible')).toHaveCount(3);
  });

  test('photos are not linked or categorised, even when tied to an event', async ({ page }) => {
    await page.goto('/gallery');
    await expect(page.locator('[data-testid="gallery-photo"]:visible').first()).toBeVisible();
    await expect(page.getByTestId('gallery-stream').locator('a')).toHaveCount(0);
    await expect(page.getByText(/^Event$/)).toHaveCount(0);
  });
});
