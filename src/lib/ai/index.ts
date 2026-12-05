import "server-only";
import { MODES, type Mode, type Provider } from "./types";
import { ollama } from "./ollama";
import { claude } from "./claude";

/** Free local Ollama by default. Set AI_PROVIDER=claude to use the paid Claude API. */
export function getProvider(): Provider {
  return process.env.AI_PROVIDER === "claude" ? claude : ollama;
}

export function parseMode(value: unknown): Mode {
  return MODES.includes(value as Mode) ? (value as Mode) : "fast";
}
