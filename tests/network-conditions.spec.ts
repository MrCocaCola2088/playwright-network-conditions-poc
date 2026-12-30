import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

/**
 * @site Navigation Context
 * -----------------------------------------------
 * Application: Multi-tenant SaaS Analytics Dashboard (demo.humanevolution.online)
 * Entry:       /login
 * Happy path:  /login → /dashboard → /dashboard/metrics → /settings/network
 *
 * Key HTML elements & preferred selectors (prefer data-testid):
 *   - [data-testid="email-input"]              Login email field
 *   - [data-testid="password-input"]           Login password
 *   - [data-testid="submit-login"]             Login button
 *   - [data-testid="offline-banner"]           Offline / degraded connectivity banner
 *   - [data-testid="retry-load"]               Manual retry button in banner
 *   - [data-testid="metrics-table"]            Main data table on dashboard
 *   - [data-testid="loading-skeleton"]         Skeleton loader while fetching
 *   - [data-testid="latency-indicator"]        Optional network quality indicator
 *   - nav[aria-label="Main"] a[href="/dashboard"]
 *
 * API endpoints called by pages:
 *   - POST /api/auth/login
 *   - GET  /api/v1/metrics?tenant=*
 *   - GET  /api/v1/health
 *
 * Known dynamic / flaky regions:
 *   - Offline banner (appears after network change)
 *   - Loading skeletons on table and cards
 *   - Toast notifications (role="status") for retry success/failure
 *   - Auto-retry spinners
 *
 * Agent / MCP notes:
 *   Prefer getByTestId over CSS. Use page.context().setOffline(true) or route emulation.
 *   After network change, wait for banner or specific network event.
 *   This POC focuses on resilience under offline, high latency, and bandwidth constraints.
 * -----------------------------------------------
 */

test.describe('Network Conditions & Resilience', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('email-input').fill('demo@humanevolution.online');
    await page.getByTestId('password-input').fill('demo');
    await page.getByTestId('submit-login').click();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  });

  test('shows offline banner and allows retry when network is lost', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await dashboard.expectDataLoaded();

    // Simulate offline
    await page.context().setOffline(true);
    await page.reload();

    await dashboard.expectOfflineState();

    // Restore and retry
    await page.context().setOffline(false);
    await dashboard.retryButton.click();
    await dashboard.expectDataLoaded();
  });

  test('handles high latency gracefully with loading indicators', async ({ page }) => {
    // Emulate slow network via route delay or CDP (simplified for POC)
    await page.route('**/api/v1/metrics*', async (route) => {
      await new Promise((r) => setTimeout(r, 2500));
      await route.continue();
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.loadingSkeleton).toBeVisible();
    await dashboard.expectDataLoaded();
  });

  test('recovers from intermittent failures', async ({ page }) => {
    let attempts = 0;
    await page.route('**/api/v1/metrics*', async (route) => {
      attempts++;
      if (attempts < 2) {
        await route.fulfill({ status: 503, body: 'Service Unavailable' });
      } else {
        await route.continue();
      }
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await dashboard.expectDataLoaded();
  });
});
