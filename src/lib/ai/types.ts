import type { ModelRequest } from "@/features/server/types";

/** "fast" favours speed, "quality" favours accuracy. Providers map these to models. */
export type Mode = "fast" | "quality";
export const MODES: Mode[] = ["fast", "quality"];

/** Why generation ended. "refusal" and "length" are shown to the user as errors. */
export type FinishReason = "done" | "refusal" | "length";

export type Provider = {
  name: string;
  stream: (req: ModelRequest, mode: Mode, signal: AbortSignal) => AsyncGenerator<string, FinishReason>;
  /** Loads the model ahead of time so the first real request starts instantly. */
  warm: (mode: Mode) => Promise<void>;
  describeError: (err: unknown) => string;
};

/** Thrown for input the model can't take; the message is shown to the user. */
export class InputTooLongError extends Error {}
