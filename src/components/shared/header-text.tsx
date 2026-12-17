"use client";
import { useT } from "@/lib/store";
export function HeaderText({ en, bn }: { en: string; bn?: string }) { const t = useT(); return <>{t(en, bn ?? en)}</>; }
