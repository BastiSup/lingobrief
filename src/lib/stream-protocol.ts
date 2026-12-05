/**
 * The /api/run response body is plain UTF-8 text streamed as it's generated.
 * If something fails after streaming has started, the server appends this
 * marker followed by a user-facing error message.
 */
export const ERROR_MARKER = "\u0000ERR:";
