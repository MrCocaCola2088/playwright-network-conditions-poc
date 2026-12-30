import { Page, Locator, expect } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly offlineBanner: Locator;
  readonly retryButton: Locator;
  readonly dataTable: Locator;
  readonly loadingSkeleton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.offlineBanner = page.getByTestId('offline-banner');
    this.retryButton = page.getByTestId('retry-load');
    this.dataTable = page.getByTestId('metrics-table');
    this.loadingSkeleton = page.getByTestId('loading-skeleton');
  }

  async goto() {
    await this.page.goto('/dashboard');
  }

  async expectOfflineState() {
    await expect(this.offlineBanner).toBeVisible();
    await expect(this.retryButton).toBeVisible();
  }

  async expectDataLoaded() {
    await expect(this.dataTable).toBeVisible();
    await expect(this.loadingSkeleton).toBeHidden();
  }
}
