// Lightweight card type detection (enough for this challenge)
export function detectCardType(panDigits) {
  // panDigits: digits only
  if (!panDigits) return { brand: "unknown", cvcLength: [3, 4] };

  // Visa
  if (/^4/.test(panDigits)) return { brand: "visa", cvcLength: [3] };

  // MasterCard (51-55, 2221-2720)
  if (
    /^(5[1-5])/.test(panDigits) ||
    /^(222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(panDigits)
  ) {
    return { brand: "mastercard", cvcLength: [3] };
  }

  // AmEx
  if (/^(34|37)/.test(panDigits)) return { brand: "amex", cvcLength: [4] };

  // Discover (rough)
  if (/^(6011|65|64[4-9])/.test(panDigits)) return { brand: "discover", cvcLength: [3] };

  return { brand: "unknown", cvcLength: [3, 4] };
}

export function formatPanForDisplay(panDigits) {
  // Simple grouping: 4-4-4-4, with AmEx 4-6-5
  const { brand } = detectCardType(panDigits);
  if (brand === "amex") {
    const a = panDigits.slice(0, 4);
    const b = panDigits.slice(4, 10);
    const c = panDigits.slice(10, 15);
    return [a, b, c].filter(Boolean).join(" ");
  }
  return panDigits.replace(/(\d{4})(?=\d)/g, "$1 ");
}
