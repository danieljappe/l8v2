import { test, expect } from '@playwright/test';
import { seedConsent } from './helpers/consent';

// Record a reject-all choice so the consent banner doesn't cover elements
// (and nothing third-party loads during unrelated tests).
test.beforeEach(async ({ page }) => {
  await seedConsent(page);
});

// ─── Smoke tests: all public pages render without crashing ────────────────────
//
// EQ class covered: "valid route" — each page belongs to the partition of routes
// that should render successfully without authentication.

// `/` is not a page in its own right: with Booking disabled it redirects to
// /home, and with Booking enabled it is the platform-choice screen. So assert
// where each path is expected to *land* rather than assuming it stays put.
const publicRoutes = [
  { path: '/', landsOn: '/home', name: 'Home' },
  { path: '/events', landsOn: '/events', name: 'Events' },
  { path: '/gallery', landsOn: '/gallery', name: 'Gallery' },
  { path: '/about', landsOn: '/about', name: 'About' },
  { path: '/contact', landsOn: '/contact', name: 'Contact' },
];

for (const { path, landsOn, name } of publicRoutes) {
  test(`${name} page (${path}) renders without an error boundary`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${landsOn}$`));
    await expect(page.locator('body')).not.toContainText('Something went wrong');
    await expect(page.locator('body')).not.toContainText('Cannot read properties');
  });
}

// ─── Booking feature flag ─────────────────────────────────────────────────────
//
// Booking ships disabled (VITE_BOOKING_ENABLED unset). Previously-shared and
// still-indexed /booking links must land on /home rather than a blank page.

test('booking links redirect to /home while the Booking flag is off', async ({ page }) => {
  await page.goto('/booking/artists');
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator('body')).not.toContainText('Something went wrong');
});

// ─── Retired routes — redirect instead of 404 ────────────────────────────────
//
// The artists page and event detail pages were removed in the site
// simplification. Old and indexed links must land on a live page.

test('/artists redirects to /home', async ({ page }) => {
  await page.goto('/artists');
  await expect(page).toHaveURL(/\/home$/);
});

test('an old event detail link redirects to /events', async ({ page }) => {
  await page.goto('/events/some-old-event-slug');
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.getByRole('heading', { name: 'Kommende events' })).toBeVisible();
});

test('the header has no link to the artists page', async ({ page }) => {
  await page.goto('/home');
  await expect(page.locator('header a[href="/artists"]')).toHaveCount(0);
});

// ─── Home page — simplified content ──────────────────────────────────────────

test.describe('Home page — simplified content', () => {
  test('shows the "L8 siden 2023" badge and no booking slide or stats', async ({ page }) => {
    // Navigate to /home (not /) to bypass the PlatformChoice screen shown at root
    await page.goto('/home');
    await expect(page.getByText('L8 siden 2023')).toBeVisible();
    await expect(page.getByText('Events Platform')).toHaveCount(0);
    await expect(page.getByText(/Næste Artist/i)).toHaveCount(0);
    await expect(page.getByText(/Events Afholdt|Bookbare Kunstnere|Team Medlemmer/i)).toHaveCount(0);
  });
});

// ─── About and Contact — removed sections ────────────────────────────────────

test('About page has no stats or team section', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: 'Om Os' })).toBeVisible();
  await expect(page.getByText(/Holdet bag/i)).toHaveCount(0);
  await expect(page.getByText(/Team Medlemmer|Glade gæster|Års Erfaring/i)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /@aldrigl8/ })).toHaveAttribute('href', /instagram\.com\/aldrigl8/);
});

test('Contact page shows the phone number without a personal name', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.getByText('+45 50 52 22 93', { exact: true })).toBeVisible();
});

// ─── /login renders the login form ───────────────────────────────────────────

test('Login page renders the auth form', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /admin login/i })).toBeVisible();
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /login/i })).toBeVisible();
});

// ─── Unknown route — BVA: invalid path partition ─────────────────────────────

test('navigating to a completely unknown route does not show a JS crash', async ({ page }) => {
  await page.goto('/this-route-does-not-exist-at-all-xyz');
  await expect(page.locator('body')).not.toContainText('Cannot read properties');
  await expect(page.locator('body')).not.toContainText('Uncaught');
});
