class TemporaryVaultSessionService {
  unlocked = false;
  userId = null;

  async startSession(userId) {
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

export const vaultService = new TemporaryVaultSessionService();
