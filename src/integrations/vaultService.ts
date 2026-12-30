export interface VaultSessionService {
  startSession(userId: string): Promise<void>;
  lock(): Promise<void>;
  endSession(): Promise<void>;
  clearUserData(): Promise<void>;
  isUnlocked(): Promise<boolean>;
}

class TemporaryVaultSessionService implements VaultSessionService {
  private unlocked = false;
  private userId: string | null = null;

  async startSession(userId: string) {
    this.userId = userId;
    this.unlocked = true;
  }

  async lock() {
    this.unlocked = false;
  }

  async endSession() {
    this.unlocked = false;
    this.userId = null;
  }

  async clearUserData() {
    this.unlocked = false;
    this.userId = null;
  }

  async isUnlocked() {
    return this.unlocked;
  }
}

export const vaultService: VaultSessionService =
  new TemporaryVaultSessionService();
