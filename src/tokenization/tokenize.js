import { normalizeDigits } from "../validation/rules.js";

/**
 * Tokenization approach for the challenge:
 * - Generates a single-use token via random UUID + SHA-256 digest of the card payload + nonce.
 * - The host app only receives the token (never PAN/CVC).
 * - In a real system, you'd use a payment provider vault / hosted fields / iframe isolation.
 */
export async function createSingleUseToken({ pan, expiry, cvc, postal }) {
  const panDigits = normalizeDigits(pan);
  const cvcDigits = normalizeDigits(cvc);
  const nonce = crypto.randomUUID();

  const payload = JSON.stringify({
    pan: panDigits,
    expiry: String(expiry || "").trim(),
    cvc: cvcDigits,
    postal: String(postal || "").trim(),
    nonce
  });

  const enc = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-256", enc);

  const token = base64UrlEncode(new Uint8Array(digest)) + "." + nonce;
  return token;
}

function base64UrlEncode(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = btoa(bin);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
