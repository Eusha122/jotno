/** Server-side text assets. Regenerate with: npm run gen (also runs before dev and build). */
import raw from "./generated.json";
const g = raw as { prompts: Record<string, string>; migrations: Record<string, string>; docs: Record<string, string> };
export const PROMPTS = g.prompts;
export const MIGRATIONS = g.migrations;
export const DOCS = g.docs;
/** Front matter line "version: 1.1.0" at the top of each prompt */
export const promptVersion = (name: string) => PROMPTS[name]?.match(/^version:\s*(\S+)/m)?.[1] ?? "1.0.0";
