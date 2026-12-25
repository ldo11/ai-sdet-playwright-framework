import type { Locator, Page } from '@playwright/test';

export class NavbarComponent {
  readonly greeting: Locator;
  readonly signOutButton: Locator;

  constructor(private readonly page: Page) {
    this.greeting = page.locator('#user-greeting');
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });
  }

  async signOut(): Promise<void> {
    await this.signOutButton.click();
  }
}
