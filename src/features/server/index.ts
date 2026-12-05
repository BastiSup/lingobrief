import "server-only";
import type { ServerFeature } from "./types";
import { summarize } from "./summarize";
import { translate } from "./translate";

const registry: Record<string, ServerFeature> = {
  [summarize.id]: summarize,
  [translate.id]: translate,
};

export function getServerFeature(id: string): ServerFeature | undefined {
  return registry[id];
}
