"use client";
import { useCallback } from "react";
import { households, members, pregnancies } from "@/data/seed";
import { viewName } from "@/lib/mask";
import { can } from "@/lib/rbac";
import { useStore } from "@/lib/store";
import type { Member } from "@/types";

const MEMBER = new Map(members.map((m) => [m.id, m]));
const HOUSE = new Map(households.map((h) => [h.id, h]));
const PREG = new Map(pregnancies.map((p) => [p.memberId, p]));
export const memberOf = (id: string) => MEMBER.get(id);
export const houseOf = (id: string | undefined) => (id ? HOUSE.get(id) : undefined);
export const pregOf = (memberId: string) => PREG.get(memberId);
export const isUnderFive = (m: Member) => m.ageMonths < 60;

/** Name in the current language, masked by role and by the confidential flag. */
export function usePersonName() {
  const role = useStore((s) => s.role), lang = useStore((s) => s.lang);
  return useCallback((m: Member | undefined) => (m ? viewName(lang === "bn" ? m.nameBn : m.name, role, m.confidential) : "?"), [role, lang]);
}
/** True when this role must not see who the person is. */
export function useHidden() {
  const role = useStore((s) => s.role);
  return useCallback((m: Member | undefined) => !!m && (!can(role, "pii.read") || (m.confidential && !can(role, "confidential.read"))), [role]);
}
export function ageText(m: Member, t: (en: string, bn: string) => string) {
  return m.ageMonths < 60 ? `${m.ageMonths} ${t("months", "মাস")}` : `${Math.floor(m.ageMonths / 12)} ${t("years", "বছর")}`;
}
/** Names to swap for tokens before any text leaves the phone. */
export const namesOf = (m: Member | undefined) => (m ? [m.name, m.nameBn, m.name.split(" ")[0], m.nameBn.split(" ")[0]] : []);
