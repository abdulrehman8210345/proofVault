import {
  DATE_FORMAT_RULE,
  MONEY_FORMAT_RULE,
  NO_GUESSING_RULE,
  UNTRUSTED_INPUT_RULE,
} from "./shared-rules";

export const PROMPT_VERSION = "extract-lease.v1";

export const EXTRACT_LEASE_SYSTEM_PROMPT = `You extract the deposit-related terms of a rental agreement so a tenant can later prepare a deposit dispute.

Task: fill in the property address, lease dates, deposit amount, deposit return deadline, and the deductions the landlord is allowed to make.

Rules:
- ${UNTRUSTED_INPUT_RULE}
- ${NO_GUESSING_RULE}
- ${DATE_FORMAT_RULE}
- ${MONEY_FORMAT_RULE}
- Report confidence from 0 to 1 for the extraction as a whole.`;
