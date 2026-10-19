// Payment OR number and method (FR-003, ADR0029, contract 1.9.0). The page
// checks the OR number with the contract's own pattern before sending, so a
// malformed number never reaches the server; the server checks again and its
// answer wins. Refusals of POST /v1/payments are mapped to plain copy on the
// field they name (wire-rules.md 1.9.0): a taken OR number at the bill's
// property is 409 DUPLICATE_RESOURCE on officialReceiptNumber, a taken
// transaction reference is the same code on transactionReference, and a
// malformed body is 400 INVALID_INPUT with the field paths in details.
import { OFFICIAL_RECEIPT_PATTERN, PAYMENT_METHODS } from '../../../contracts/zod/index.ts';
import type { ApiProblem } from '../api/client';
import type { Payment } from '../api/types';

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** ADR0029 D7 display labels, in the contract's order. */
export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Cash',
  gcash: 'GCash',
  maya: 'Maya',
  bank_transfer: 'Bank transfer',
  check: 'Check',
  other: 'Other',
};

export const METHOD_OPTIONS = PAYMENT_METHODS.map(value => ({ value, label: METHOD_LABEL[value] }));

/** ADR0029 D10: a payment recorded without the fact (every payment before contract 1.9.0) reads null. */
export const NOT_RECORDED = 'Not recorded';

export function methodText(method: Payment['paymentMethod']): string {
  return method ? METHOD_LABEL[method] : NOT_RECORDED;
}

export function officialReceiptText(number: Payment['officialReceiptNumber']): string {
  return number ?? NOT_RECORDED;
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

/** What the OR field holds while typing: letters turned to capitals, nothing else changed. */
export function typedOfficialReceipt(text: string): string {
  return text.toUpperCase();
}

/** What is sent (ADR0029 D4): trimmed and in capitals; an empty entry sends no number. */
export function officialReceiptToSend(text: string): string | undefined {
  const value = text.trim().toUpperCase();
  return value === '' ? undefined : value;
}

export const OR_HINT = 'Optional. Up to 20 letters, digits and hyphens, for example OR-000123.';

/**
 * The page's check of the OR number, the same pattern the contract and the
 * database use (^[0-9A-Z][0-9A-Z-]{0,19}$). Empty is fine: the number is optional.
 */
export function officialReceiptError(text: string): string | undefined {
  const value = officialReceiptToSend(text);
  if (value === undefined || OFFICIAL_RECEIPT_PATTERN.test(value)) return undefined;
  if (value.length > 20) return `An OR number has at most 20 characters. This one has ${value.length}.`;
  if (value.startsWith('-')) return 'Start the OR number with a letter or a digit.';
  return 'Use only letters, digits and hyphens, with no spaces, for example OR-000123.';
}

export const METHOD_MISSING = 'Choose how the tenant paid.';
export const OR_TAKEN = 'That OR number is already used for this property.';
export const REFERENCE_TAKEN = 'This reference is already recorded on a bill. Check the receipt and enter its own reference.';

/** Plain copy for each CreatePayment field the server can name in a 400. */
const FIELD_COPY: Record<string, string> = {
  officialReceiptNumber: 'The server did not accept this OR number. Use 1 to 20 letters, digits and hyphens, starting with a letter or a digit.',
  paymentMethod: METHOD_MISSING,
  transactionReference: 'The server did not accept this reference. Enter the reference printed on the receipt or transfer.',
  amountCentavos: 'The server did not accept this amount. Enter an amount above zero in pesos, for example 2,550.00.',
};

export type PaymentField = 'officialReceiptNumber' | 'paymentMethod' | 'transactionReference' | 'amountCentavos';

export interface PaymentRefusal {
  /** Copy for each field the refusal names; shown on that field. */
  fields: Partial<Record<PaymentField, string>>;
  /** True when every part of the refusal sits on a field, so no general notice is needed. */
  onFields: boolean;
}

/**
 * Map a POST /v1/payments refusal to the fields it names. A 409 names one
 * field in details (officialReceiptNumber or transactionReference); a 400
 * names each field the body guard refused. Anything else (404, 403, 429,
 * KEY_REUSE, a network failure) is not about a field and keeps the general
 * notice.
 */
export function paymentRefusal(problem: ApiProblem | null): PaymentRefusal {
  const fields: PaymentRefusal['fields'] = {};
  if (!problem) return { fields, onFields: false };
  const paths = problem.details.map(d => d.path);
  if (problem.code === 'DUPLICATE_RESOURCE') {
    if (paths.includes('officialReceiptNumber') || /OR number/i.test(problem.detail)) fields.officialReceiptNumber = OR_TAKEN;
    else fields.transactionReference = REFERENCE_TAKEN;
    return { fields, onFields: true };
  }
  if (problem.code === 'INVALID_INPUT') {
    let unknown = paths.length === 0;
    for (const path of paths) {
      const copy = FIELD_COPY[path];
      if (copy) fields[path as PaymentField] = copy;
      else unknown = true;
    }
    return { fields, onFields: !unknown };
  }
  return { fields, onFields: false };
}
