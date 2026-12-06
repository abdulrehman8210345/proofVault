const NUMBER_PATTERN = /\d[\d.,]*\d/g;
const MIN_DIGITS_TO_CHECK = 3;

function digitsOnly(text: string): string {
  return text.replace(/\D/g, "");
}

export function findUnsupportedFigures(letterBody: string, allowedText: string): string[] {
  const allowedDigits = digitsOnly(allowedText);
  const unsupported = new Set<string>();

  for (const figure of letterBody.match(NUMBER_PATTERN) ?? []) {
    const digits = digitsOnly(figure);
    if (digits.length >= MIN_DIGITS_TO_CHECK && !allowedDigits.includes(digits)) {
      unsupported.add(figure);
    }
  }

  return [...unsupported];
}
