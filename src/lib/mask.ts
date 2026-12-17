import type { Role } from "@/types";
import { can } from "./rbac";
export const maskPhone = (p: string) => p.replace(/\d(?=\d{3})/g, "•");
export const maskName = (n: string) => n.split(" ").map((w) => (w[0] ?? "") + "•••").join(" ");
/** Names and phones are visible only to roles with pii.read; confidential adolescents need confidential.read too. */
export const viewName = (name: string, role: Role, confidential = false) =>
  can(role, "pii.read") && (!confidential || can(role, "confidential.read")) ? name : maskName(name);
export const viewPhone = (phone: string, role: Role) => (can(role, "pii.read") ? phone : maskPhone(phone));

const PHONE = /(?:\+?88)?0?1[3-9](?:[\s-]?\d){8}/g;
const NID = /\b\d{10}(?:\d{3}|\d{7})?\b/g;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/g;
export type PiiMap = Record<string, string>;
/** Replace phones, emails, national IDs and known names with tokens before any LLM call. */
export function tokenise(text: string, names: string[] = []): { text: string; map: PiiMap } {
  const map: PiiMap = {}; let n = 0, out = text;
  const put = (kind: string, v: string) => {
    const hit = Object.entries(map).find(([, x]) => x === v);
    if (hit) return hit[0];
    const k = `[${kind}_${++n}]`; map[k] = v; return k;
  };
  out = out.replace(EMAIL, (v) => put("EMAIL", v)).replace(PHONE, (v) => put("PHONE", v)).replace(NID, (v) => put("ID", v));
  for (const name of [...new Set(names)].filter((x) => x.length > 2).sort((a, b) => b.length - a.length))
    if (out.includes(name)) out = out.split(name).join(put("NAME", name));
  return { text: out, map };
}
export const rehydrate = (text: string, map: PiiMap) => Object.entries(map).reduce((t, [k, v]) => t.split(k).join(v), text);
export const containsPii = (text: string) => [PHONE, EMAIL].some((r) => new RegExp(r.source).test(text));
