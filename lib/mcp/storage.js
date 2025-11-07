// Client-side storage helper for persisting MCP node configurations.
// Uses localStorage with JSON payloads and encrypted credential fields.

import { encryptString, decryptString } from "./encryption.js";

const STORAGE_KEY = "mcpNodeConfigs_v1";
const SCHEMA_VERSION = 1;

/**
 * @typedef {Object} SavedCredentials
 * @property {string} ciphertext
 * @property {string} iv
 * @property {string} salt
 */

/**
 * @typedef {Object} SavedMCPNodeConfig
 * @property {string} id
 * @property {string} name
 * @property {string=} description
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {Object} config
 * @property {string} config.serverUrl
 * @property {"stdio"|"sse"|"http"} config.transportType
 * @property {{ apiKey?: SavedCredentials, token?: SavedCredentials }=} config.credentials
 * @property {Array<string>} config.selectedTools
 * @property {number} config.timeoutMs
 * @property {number} config.retryAttempts
 * @property {Object=} metadata
 * @property {Array<string>=} metadata.tags
 * @property {boolean=} metadata.isFavorite
 * @property {number} schemaVersion
 */

function readStore() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function writeStore(configs) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
}

/**
 * @returns {Array<SavedMCPNodeConfig>}
 */
export function listConfigs() {
  return readStore();
}

/**
 * @param {string} id
 * @returns {SavedMCPNodeConfig | undefined}
 */
export function loadConfig(id) {
  return readStore().find((config) => config.id === id);
}

/**
 * @param {SavedMCPNodeConfig} payload
 * @returns {void}
 */
export function saveConfig(payload) {
  const configs = readStore();
  const existingIndex = configs.findIndex((config) => config.id === payload.id);
  const record = {
    ...payload,
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString()
  };
  if (existingIndex >= 0) {
    configs.splice(existingIndex, 1, record);
  } else {
    configs.push({
      ...record,
      createdAt: payload.createdAt || new Date().toISOString()
    });
  }
  writeStore(configs);
}

/**
 * @param {string} id
 */
export function deleteConfig(id) {
  const configs = readStore().filter((config) => config.id !== id);
  writeStore(configs);
}

/**
 * @param {Array<SavedMCPNodeConfig>} configs
 */
export function importConfigs(configs) {
  const current = readStore();
  const merged = [...current];
  configs.forEach((incoming) => {
    const index = merged.findIndex((config) => config.id === incoming.id);
    const record = {
      ...incoming,
      schemaVersion: SCHEMA_VERSION
    };
    if (index >= 0) {
      merged[index] = record;
    } else {
      merged.push(record);
    }
  });
  writeStore(merged);
}

/**
 * @returns {Array<SavedMCPNodeConfig>}
 */
export function exportConfigs() {
  return readStore();
}

/**
 * Encrypt credentials before saving to storage.
 * @param {{ apiKey?: string, token?: string }} credentials
 * @param {string} passphrase
 * @returns {Promise<{ apiKey?: SavedCredentials, token?: SavedCredentials }>}
 */
export async function encryptCredentials(credentials, passphrase) {
  const result = {};
  if (credentials.apiKey) {
    result.apiKey = await encryptString(credentials.apiKey, passphrase);
  }
  if (credentials.token) {
    result.token = await encryptString(credentials.token, passphrase);
  }
  return result;
}

/**
 * @param {{ apiKey?: SavedCredentials, token?: SavedCredentials }} credentials
 * @param {string} passphrase
 * @returns {Promise<{ apiKey?: string, token?: string }>}
 */
export async function decryptCredentials(credentials, passphrase) {
  const result = {};
  if (credentials?.apiKey) {
    result.apiKey = await decryptString(
      credentials.apiKey.ciphertext,
      credentials.apiKey.iv,
      credentials.apiKey.salt,
      passphrase
    );
  }
  if (credentials?.token) {
    result.token = await decryptString(
      credentials.token.ciphertext,
      credentials.token.iv,
      credentials.token.salt,
      passphrase
    );
  }
  return result;
}
