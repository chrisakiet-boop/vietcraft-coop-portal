// Encrypted Buyer Profile Vault using Web Crypto API (PBKDF2-SHA256 + AES-256-GCM).
// Strictly browser-local: NEVER stores plaintext phone/address in localStorage and
// NEVER exposes decrypted PII to the Open Agentic Web AI runtime or cross-origin bridge.

const STORAGE_KEY = "vietcraft_buyer_vault_v1";
const PBKDF2_ITERATIONS = 120000;

function toBase64(bytes) {
  let binary = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i += 1) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase, saltBytes) {
  const subtle = globalThis.crypto && globalThis.crypto.subtle;
  if (!subtle) {
    throw new Error("Web Crypto API is unavailable in this browser context.");
  }
  const encoder = new TextEncoder();
  const baseKey = await subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export class BuyerVault {
  constructor() {
    this.sessionEmail = null;
    this.sessionPassphrase = null;
    this.profile = null;
  }

  static isSupported() {
    return Boolean(globalThis.crypto && globalThis.crypto.subtle && globalThis.localStorage);
  }

  getStoredEnvelope() {
    if (!globalThis.localStorage) return null;
    try {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.email || !parsed.ciphertextB64 || !parsed.ivB64 || !parsed.saltB64) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  hasStoredVault() {
    return Boolean(this.getStoredEnvelope());
  }

  isUnlocked() {
    return Boolean(this.sessionEmail && this.profile);
  }

  getCiphertextPreview() {
    const env = this.getStoredEnvelope();
    if (!env) return "";
    return `${env.ciphertextB64.slice(0, 34)}… (${env.alg} · ${env.iterations.toLocaleString()} PBKDF2)`;
  }

  async saveEncryptedProfile({ email, passphrase, fullName, phone, countryCode, address, company = "" }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(passphrase || "");
    if (!cleanEmail || !cleanEmail.includes("@")) {
      throw new Error("Please enter a valid email address.");
    }
    if (cleanPass.length < 4) {
      throw new Error("Passphrase / PIN must be at least 4 characters.");
    }

    const payload = {
      fullName: String(fullName || "").trim(),
      company: String(company || "").trim(),
      phone: String(phone || "").trim(),
      countryCode: String(countryCode || "DE").trim().toUpperCase(),
      address: String(address || "").trim(),
      updatedAt: new Date().toISOString(),
    };

    const salt = new Uint8Array(16);
    const iv = new Uint8Array(12);
    globalThis.crypto.getRandomValues(salt);
    globalThis.crypto.getRandomValues(iv);

    const key = await deriveAesKey(cleanPass, salt);
    const encoded = new TextEncoder().encode(JSON.stringify(payload));
    const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encoded
    );

    const envelope = {
      version: 1,
      email: cleanEmail,
      alg: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations: PBKDF2_ITERATIONS,
      saltB64: toBase64(salt),
      ivB64: toBase64(iv),
      ciphertextB64: toBase64(new Uint8Array(encryptedBuffer)),
      updatedAt: payload.updatedAt,
    };

    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    this.sessionEmail = cleanEmail;
    this.sessionPassphrase = cleanPass;
    this.profile = payload;
    return { email: cleanEmail, profile: { ...payload }, envelope };
  }

  async unlock({ email, passphrase }) {
    const env = this.getStoredEnvelope();
    if (!env) {
      throw new Error("No encrypted buyer profile found on this browser.");
    }
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanEmail && cleanEmail !== env.email) {
      throw new Error(`This browser holds an encrypted vault for ${env.email}. Wipe or use that email to unlock.`);
    }
    const cleanPass = String(passphrase || "");
    if (!cleanPass) {
      throw new Error("Please enter your passphrase / PIN.");
    }

    try {
      const salt = fromBase64(env.saltB64);
      const iv = fromBase64(env.ivB64);
      const ciphertext = fromBase64(env.ciphertextB64);
      const key = await deriveAesKey(cleanPass, salt);
      const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        key,
        ciphertext
      );
      const decoded = JSON.parse(new TextDecoder().decode(decryptedBuffer));
      this.sessionEmail = env.email;
      this.sessionPassphrase = cleanPass;
      this.profile = decoded;
      return { email: env.email, profile: { ...decoded }, envelope: env };
    } catch {
      throw new Error("Incorrect passphrase / PIN — AES-256-GCM authentication failed.");
    }
  }

  lock() {
    this.sessionEmail = null;
    this.sessionPassphrase = null;
    this.profile = null;
  }

  wipe() {
    this.lock();
    if (globalThis.localStorage) {
      globalThis.localStorage.removeItem(STORAGE_KEY);
    }
  }
}
