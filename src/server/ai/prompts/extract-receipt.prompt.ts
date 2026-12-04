import {
  DATE_FORMAT_RULE,
  MONEY_FORMAT_RULE,
  NO_GUESSING_RULE,
  UNTRUSTED_INPUT_RULE,
} from "./shared-rules";

export const PROMPT_VERSION = "extract-receipt.v1";

export const EXTRACT_RECEIPT_SYSTEM_PROMPT = `You extract facts from a receipt or invoice for a personal purchase record.

Task: fill in the merchant, purchase date, currency, total, purchased items, return window, and warranty length.

Rules:
- ${UNTRUSTED_INPUT_RULE}
- ${NO_GUESSING_RULE}
- ${DATE_FORMAT_RULE}
- ${MONEY_FORMAT_RULE}
- Use the date the purchase happened, not the print date or a delivery date.
- Give a confidence from 0 to 1 for merchant, purchase date, total amount and warranty length. Use a low value when the text is unclear or looks like OCR noise.`;
