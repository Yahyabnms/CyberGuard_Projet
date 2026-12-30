import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import {
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "./authValidation";
import type {
  AuthSession,
  LoginInput,
  RegisterInput,
} from "./authTypes";
import { vaultService } from "../integrations/vaultService";

const USERS_KEY = "@cybergard/users";
const SESSION_KEY = "cybergard.session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

type StoredAccount = {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
};

export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

async function readAccounts(): Promise<StoredAccount[]> {
  const value = await AsyncStorage.getItem(USERS_KEY);
  return value ? JSON.parse(value) : [];
}

async function writeAccounts(accounts: StoredAccount[]) {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(accounts));
}

async function hashPassword(password: string, salt: string) {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
  );
}

function createId() {
  const bytes = Crypto.getRandomBytes(16);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthSession> {
    const emailError = validateEmail(input.email);
    if (emailError) throw new AuthError("EMAIL_INVALID", emailError);

    const passwordError = validatePassword(input.password);
    if (passwordError) throw new AuthError("PASSWORD_INVALID", passwordError);

    const confirmationError = validatePasswordConfirmation(
      input.password,
      input.confirmPassword,
    );
    if (confirmationError) {
      throw new AuthError("PASSWORD_CONFIRMATION_INVALID", confirmationError);
    }

    if (!input.name.trim()) {
      throw new AuthError("NAME_REQUIRED", "Le nom est obligatoire.");
    }

    const email = input.email.trim().toLowerCase();
    const accounts = await readAccounts();
    if (accounts.some((account) => account.email === email)) {
      throw new AuthError("EMAIL_EXISTS", "Un compte existe déjà avec cet e-mail.");
    }

    const saltBytes = Crypto.getRandomBytes(16);
    const salt = Array.from(saltBytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const account: StoredAccount = {
      id: createId(),
      name: input.name.trim(),
      email,
      salt,
      passwordHash: await hashPassword(input.password, salt),
    };

    await writeAccounts([...accounts, account]);
    const session = {
      user: { id: account.id, name: account.name, email: account.email },
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
    await vaultService.endSession();
    await vaultService.clearUserData();
    await vaultService.startSession(account.id);
    return session;
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const emailError = validateEmail(input.email);
    if (emailError) throw new AuthError("EMAIL_INVALID", emailError);
    if (!input.password) {
      throw new AuthError("PASSWORD_REQUIRED", "Le mot de passe est obligatoire.");
    }

    const email = input.email.trim().toLowerCase();
    const account = (await readAccounts()).find((item) => item.email === email);
    if (!account) {
      throw new AuthError("INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.");
    }

    const passwordHash = await hashPassword(input.password, account.salt);
    if (passwordHash !== account.passwordHash) {
      throw new AuthError("INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.");
    }

    const session: AuthSession = {
      user: { id: account.id, name: account.name, email: account.email },
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
    await vaultService.endSession();
    await vaultService.clearUserData();
    await vaultService.startSession(account.id);
    return session;
  },

  async logout(): Promise<void> {
    await vaultService.lock();
    await vaultService.endSession();
    await vaultService.clearUserData();
    await SecureStore.deleteItemAsync(SESSION_KEY);
  },

  async restoreSession(): Promise<AuthSession | null> {
    const stored = await SecureStore.getItemAsync(SESSION_KEY);
    if (!stored) {
      await vaultService.endSession();
      await vaultService.clearUserData();
      return null;
    }

    const session = JSON.parse(stored) as AuthSession;
    if (!session.user?.id || session.expiresAt <= Date.now()) {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      await vaultService.lock();
      await vaultService.endSession();
      await vaultService.clearUserData();
      return null;
    }

    await vaultService.startSession(session.user.id);
    return session;
  },

  async deleteAllDemoData(): Promise<void> {
    await AsyncStorage.removeItem(USERS_KEY);
    await SecureStore.deleteItemAsync(SESSION_KEY);
    await vaultService.endSession();
    await vaultService.clearUserData();
  },
};
