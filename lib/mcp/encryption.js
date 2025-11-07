// Lightweight browser-side encryption helpers for securing MCP credentials.
// Uses Web Crypto (AES-GCM) with PBKDF2 key derivation.

const SALT_BYTE_LENGTH = 16;
const IV_BYTE_LENGTH = 12;
const PBKDF2_ITERATIONS = 150000;
const PBKDF2_HASH = "SHA-256";
const KEY_ALGO = "AES-GCM";

/**
 * @param {string} passphrase
 * @returns {Promise<CryptoKey>}
 */
async function deriveKey(passphrase, salt) {
  const encoder = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: PBKDF2_HASH
    },
    baseKey,
    { name: KEY_ALGO, length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function getRandomBytes(length) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

/**
 * @param {string} plaintext
 * @param {string} passphrase
 * @returns {Promise<{ciphertext: string, iv: string, salt: string}>}
 */
export async function encryptString(plaintext, passphrase) {
  if (typeof window === "undefined") {
    throw new Error("Encryption is only supported in the browser runtime.");
  }

  const encoder = new TextEncoder();
  const ivBytes = getRandomBytes(IV_BYTE_LENGTH);
  const saltBytes = getRandomBytes(SALT_BYTE_LENGTH);
  const key = await deriveKey(passphrase, saltBytes);

  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    {
      name: KEY_ALGO,
      iv: ivBytes
    },
    key,
    encoder.encode(plaintext)
  );

  return {
    ciphertext: bufferToBase64(cipherBuffer),
    iv: bufferToBase64(ivBytes.buffer),
    salt: bufferToBase64(saltBytes.buffer)
  };
}

/**
 * @param {string} ciphertext
 * @param {string} iv
 * @param {string} salt
 * @param {string} passphrase
 * @returns {Promise<string>}
 */
export async function decryptString(ciphertext, iv, salt, passphrase) {
  if (typeof window === "undefined") {
    throw new Error("Decryption is only supported in the browser runtime.");
  }

  const cipherBytes = base64ToArrayBuffer(ciphertext);
  const ivBytes = new Uint8Array(base64ToArrayBuffer(iv));
  const saltBytes = new Uint8Array(base64ToArrayBuffer(salt));
  const key = await deriveKey(passphrase, saltBytes);

  const decrypted = await globalThis.crypto.subtle.decrypt(
    {
      name: KEY_ALGO,
      iv: ivBytes
    },
    key,
    cipherBytes
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
