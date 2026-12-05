/**
 * Client-safe metadata for every feature. The nav, routing and home page are
 * all generated from this list.
 *
 * To add a feature:
 *   1. Add an entry here.
 *   2. Add its server definition in src/features/server/<id>.ts and register it
 *      in src/features/server/index.ts.
 *   3. Add its UI component in src/components/tools/ and register it in
 *      src/components/tools/index.tsx.
 */
export type FeatureMeta = {
  id: string;
  name: string;
  tagline: string;
  icon: "summarize" | "translate" | "sparkle";
  /** Shown in the nav but not clickable yet. */
  comingSoon?: boolean;
};

export const FEATURES: FeatureMeta[] = [
  {
    id: "summarize",
    name: "Summarize",
    tagline: "Paste the wall of text. Keep the point.",
    icon: "summarize",
  },
  {
    id: "translate",
    name: "Translate",
    tagline: "Say it once. Send it in ten languages.",
    icon: "translate",
  },
  {
    id: "rewrite",
    name: "Rewrite",
    tagline: "Same message, better manners. Coming soon.",
    icon: "sparkle",
    comingSoon: true,
  },
];

export const ACTIVE_FEATURES = FEATURES.filter((f) => !f.comingSoon);

export function getFeatureMeta(id: string) {
  return FEATURES.find((f) => f.id === id);
}
