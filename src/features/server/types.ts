import type { z } from "zod";

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export type ModelRequest = {
  system: string;
  user: string;
  /** Used by the Claude provider only. */
  effort: Effort;
  /** Upper bound on output tokens. */
  maxTokens: number;
};

/**
 * A server-side feature: validates its own input and turns it into a model
 * request. The generic /api/run route handles streaming, errors and refusals.
 */
export type ServerFeature<S extends z.ZodType = z.ZodType> = {
  id: string;
  schema: S;
  build: (input: z.infer<S>) => ModelRequest;
  /** Optional extra text appended after the model finishes (e.g. romanization). */
  after?: (input: z.infer<S>, output: string) => Promise<string | null>;
};

export function defineFeature<S extends z.ZodType>(f: ServerFeature<S>): ServerFeature<S> {
  return f;
}
