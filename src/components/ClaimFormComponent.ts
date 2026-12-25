import type { Locator, Page } from '@playwright/test';
import type { NewClaimPayload } from '../factories/claimFactory.js';

export class ClaimFormComponent {
  readonly claimantInput: Locator;
  readonly categorySelect: Locator;
  readonly amountInput: Locator;
  readonly notesInput: Locator;
  readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.claimantInput = page.getByLabel('Claimant name');
    this.categorySelect = page.getByLabel('Category');
    this.amountInput = page.getByLabel('Amount (USD)');
    this.notesInput = page.getByLabel('Notes');
    this.submitButton = page.getByRole('button', { name: 'Create claim' });
  }

  async submitClaim(payload: NewClaimPayload): Promise<void> {
    await this.claimantInput.fill(payload.claimant);
    await this.categorySelect.selectOption(payload.category);
    await this.amountInput.fill(String(payload.amount));
    await this.notesInput.fill(payload.notes ?? '');
    await this.submitButton.click();
  }
}
