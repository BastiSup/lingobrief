import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/**
 * Feature id -> UI component. Each tool is code-split, so a page only
 * downloads the JavaScript for the tool it shows.
 */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  summarize: dynamic(() => import("./SummarizeTool")),
  translate: dynamic(() => import("./TranslateTool")),
};
