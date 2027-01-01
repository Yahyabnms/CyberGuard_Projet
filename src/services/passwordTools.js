import * as Crypto from 'expo-crypto';
import core from './passwordCore';

export const DEFAULT_OPTIONS = core.DEFAULT_OPTIONS;
export const scorePassword = core.scorePassword;

export function generatePassword(options = {}) {
  return core.generate(options, size => Crypto.getRandomBytesAsync(size));
}

// Adapter seam for Othmane's client. Require a plain-text response with no session headers.
async function requestText(url, options) {
  const response = await fetch(url, { ...options, credentials: 'omit' });
  if (!response.ok) throw new Error('Range lookup failed');
  return response.text();
}

export async function checkBreach(password, { signal, request = requestText } = {}) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  const timeout = setTimeout(cancel, 10000);
  try {
    // SHA-1 is required only for the external range protocol.
    return await core.lookup(password,
      value => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA1, value),
      request, controller.signal);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
}
