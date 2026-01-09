import { luhnCheck } from "./luhn.js";
import { detectCardType } from "./cardTypes.js";

export function normalizeDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

export function validatePan(panInput) {
  const digits = normalizeDigits(panInput);
  if (!digits) return { valid: false, error: "Card number is required." };
  if (digits.length < 12 || digits.length > 19) return { valid: false, error: "Card number length is invalid." };
  if (!luhnCheck(digits)) return { valid: false, error: "Card number is invalid." };
  return { valid: true, error: "" };
}

export function validateExpiry(expiryInput, now = new Date()) {
  const raw = String(expiryInput || "").trim();
  if (!raw) return { valid: false, error: "Expiry date is required." };

  // Accept MM/YY or MM / YY
  const m = raw.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m) return { valid: false, error: "Expiry must be in MM/YY format." };

  const mm = Number(m[1]);
  const yy = Number(m[2]);

  if (!(mm >= 1 && mm <= 12)) return { valid: false, error: "Expiry month must be 01–12." };

  // Interpret YY as 2000-2099
  const fullYear = 2000 + yy;

  // Expire at end of month
  const expEnd = new Date(fullYear, mm, 0, 23, 59, 59, 999);
  if (expEnd < now) return { valid: false, error: "Card has expired." };

  return { valid: true, error: "" };
}

export function validateCvc(cvcInput, panInput) {
  const digits = normalizeDigits(cvcInput);
  if (!digits) return { valid: false, error: "CVC is required." };

  const panDigits = normalizeDigits(panInput);
  const { cvcLength } = detectCardType(panDigits);

  if (!cvcLength.includes(digits.length)) {
    const expected = cvcLength.join(" or ");
    return { valid: false, error: `CVC must be ${expected} digits.` };
  }
  return { valid: true, error: "" };
}

export function validatePostal(postalInput) {
  const raw = String(postalInput || "").trim();
  if (!raw) return { valid: false, error: "Postal code is required." };

  // Simple: accept US 5 or 9 digits, otherwise allow 3-10 alphanum/hyphen/space.
  const us = raw.replace(/\s/g, "");
  if (/^\d{5}(\d{4})?$/.test(us)) return { valid: true, error: "" };

  if (/^[A-Za-z0-9][A-Za-z0-9 \-]{1,9}$/.test(raw)) return { valid: true, error: "" };

  return { valid: false, error: "Postal code format is invalid." };
}
