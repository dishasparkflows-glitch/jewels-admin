const DEFAULT_ITERATIONS = 100000;

function ensureWebCrypto() {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Browser Web Crypto API is unavailable (requires HTTPS or localhost).');
  }
  return window.crypto;
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function deriveAesGcmKey(adminSecret, saltBytes, iterations, usages) {
  const cryptoApi = ensureWebCrypto();
  const encoder = new TextEncoder();
  const baseKey = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(String(adminSecret || '').trim()),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: Number(iterations) || DEFAULT_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

/**
 * Decrypts a server-returned PBKDF2 + AES-256-GCM encrypted vault strictly inside the browser.
 */
export async function decryptVaultFromServer(vault, adminSecret) {
  if (!vault || !vault.salt || !vault.iv || !vault.ciphertext) {
    throw new Error('Invalid encrypted vault payload from server.');
  }
  const secret = String(adminSecret || '').trim();
  if (!secret) {
    throw new Error('Admin Secret Key is required to decrypt credentials.');
  }

  const cryptoApi = ensureWebCrypto();
  const saltBytes = hexToBytes(vault.salt);
  const ivBytes = hexToBytes(vault.iv);
  const cipherBytes = hexToBytes(vault.ciphertext);
  const key = await deriveAesGcmKey(secret, saltBytes, vault.iterations, ['decrypt']);

  const plainBuffer = await cryptoApi.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    cipherBytes
  );

  const json = new TextDecoder().decode(plainBuffer);
  return JSON.parse(json);
}

/**
 * Encrypts credential changes inside the browser using Admin Secret Key before sending to the API.
 */
export async function encryptVaultForServer(payload, adminSecret) {
  const secret = String(adminSecret || '').trim();
  if (!secret) {
    throw new Error('Admin Secret Key is required to encrypt credentials.');
  }

  const cryptoApi = ensureWebCrypto();
  const saltBytes = cryptoApi.getRandomValues(new Uint8Array(16));
  const ivBytes = cryptoApi.getRandomValues(new Uint8Array(12));
  const key = await deriveAesGcmKey(secret, saltBytes, DEFAULT_ITERATIONS, ['encrypt']);

  const plainBytes = new TextEncoder().encode(JSON.stringify(payload || {}));
  const cipherBuffer = await cryptoApi.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    plainBytes
  );

  return {
    v: 1,
    iterations: DEFAULT_ITERATIONS,
    salt: bytesToHex(saltBytes),
    iv: bytesToHex(ivBytes),
    ciphertext: bytesToHex(new Uint8Array(cipherBuffer)),
  };
}
