/**
 * Input limits shared by the UI and the server. Characters are a hard cap;
 * the token caps matter for Japanese/Chinese/Korean/Thai, where 1 character
 * is ~1 model token (vs ~0.3 for English). Sized for a 16k-token context.
 */
export const LIMITS = {
  summarize: 40_000,
  // Translations produce about as much text as they take in, so the input
  // has to leave room for the output.
  translate: 20_000,
} as const;

export const TOKEN_LIMITS = {
  summarize: 13_000,
  translate: 7_000,
} as const;
