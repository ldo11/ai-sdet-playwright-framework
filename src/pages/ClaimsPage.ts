import type { Locator, Page } from '@playwright/test';
import { NavbarComponent } from '../components/NavbarComponent.js';
import { ClaimFormComponent } from '../components/ClaimFormComponent.js';

export class ClaimsPage {
  readonly navbar: NavbarComponent;
  readonly form: ClaimFormComponent;
  readonly statusFilter: Locator;
  readonly searchInput: Locator;
  readonly refreshButton: Locator;
  readonly rows: Locator;
  readonly emptyMessage: Locator;
  readonly loadingIndicator: Locator;
  readonly errorAlert: Locator;
  readonly statusBanner: Locator;

  constructor(private readonly page: Page) {
    this.navbar = new NavbarComponent(page);
    this.form = new ClaimFormComponent(page);
    this.statusFilter = page.getByLabel('Status');
    this.searchInput = page.getByLabel('Search');
    this.refreshButton = page.getByRole('button', { name: 'Refresh' });
    this.rows = page.locator('#claims-tbody tr');
    this.emptyMessage = page.locator('#claims-empty');
    this.loadingIndicator = page.locator('#claims-loading');
    this.errorAlert = page.getByRole('alert');
    this.statusBanner = page.getByRole('status');
  }

  async goto(): Promise<void> {
    await this.page.goto('/claims');
  }

  rowByText(text: string): Locator {
    return this.rows.filter({ hasText: text });
  }

  async approveClaim(claimantOrRef: string): Promise<void> {
    await this.rowByText(claimantOrRef).getByRole('button', { name: /Approve/ }).click();
  }

  async rejectClaim(claimantOrRef: string): Promise<void> {
    await this.rowByText(claimantOrRef).getByRole('button', { name: /Reject/ }).click();
  }
}
