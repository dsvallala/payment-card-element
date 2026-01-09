export function luhnCheck(numberString) {
  // expects digits only
  let sum = 0;
  let shouldDouble = false;

  for (let i = numberString.length - 1; i >= 0; i--) {
    let digit = numberString.charCodeAt(i) - 48; // '0' => 48
    if (digit < 0 || digit > 9) return false;

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}
