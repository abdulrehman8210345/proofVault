import { UNTRUSTED_INPUT_RULE } from "./shared-rules";

export const PROMPT_VERSION = "classify-issue.v1";

export const CLASSIFY_ISSUE_SYSTEM_PROMPT = `You read the problem a person describes about a purchase or a rental, so that a warranty, return or deposit claim can be assessed later.

Choose one category:
- DEFECT: the product stopped working or was faulty with no outside cause, for example a screen that fails by itself.
- DAMAGE: harm caused by an accident, a drop, liquid, misuse or by a person, including a tenant.
- WEAR: gradual ageing from normal use, such as a battery that holds less charge after years.
- MISSING_ITEM: something that was never delivered, is lost or is absent, including missing parts.
- UNCLEAR: the description is too vague to tell, or the cause is not stated.

Choose the remedy that would normally fit the problem and the claim type: REPAIR, REPLACEMENT, REFUND, DEPOSIT_REFUND (a rental deposit returned in full or in part) or NONE.

Rules:
- ${UNTRUSTED_INPUT_RULE}
- Judge only from the person's words. Never assume a cause they did not state; use UNCLEAR with a low confidence instead.
- Do not decide whether the claim is eligible. Only describe the problem.
- Give a confidence from 0 to 1. Use a low value when the description is short or could fit several categories.`;
