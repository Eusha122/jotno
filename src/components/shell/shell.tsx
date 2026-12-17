"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Ambulance, Bell, BookOpen, Brain, CalendarHeart, ClipboardCheck, ClipboardList, Database, FileBarChart, FileText, Home, LayoutDashboard, Lock, Menu, Network, Package, Play, Presentation, RefreshCw, Rocket, RotateCcw, Settings, Siren, Sparkles, Users, Wifi, WifiOff, Workflow, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Copilot } from "@/components/copilot/copilot";
import { JudgeMode } from "@/components/judge/judge-mode";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ROUTES, routeFor } from "@/lib/routes";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

const ICONS: Record<string, LucideIcon> = { Activity, Ambulance, BookOpen, Brain, CalendarHeart, ClipboardCheck, ClipboardList, Database, FileBarChart, FileText, Home, LayoutDashboard, Lock, Network, Package, Play, Presentation, RefreshCw, Rocket, Settings, Siren, Sparkles, Users, Workflow };
export const RouteIcon = ({ name, className }: { name: string; className?: string }) => { const I = ICONS[name] ?? FileText; return <I aria-hidden className={cn("size-4 shrink-0", className)} />; };

/** Loads saved demo state after hydration and starts a signed demo session when there is none. */
function Boot({ role }: { role: Role | null }) {
  const path = usePathname(), setRole = useStore((s) => s.setRole);
  useEffect(() => { void Promise.resolve(useStore.persist.rehydrate()).then(() => useStore.setState({ hydrated: true })); }, []);
  useEffect(() => {
    const want: Role | null = role ?? (path.startsWith("/admin") ? "platform_admin" : path.startsWith("/app") ? "chw" : null);
    if (want) setRole(want);
    if (!role && want) void fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: want }) }).catch(() => undefined);
  }, [role, path, setRole]);
  const lang = useStore((s) => s.lang);
  useEffect(() => { document.documentElement.lang = path.startsWith("/app") ? lang : "en"; }, [lang, path]);
  return null;
}

function Nav({ onPick }: { onPick?: () => void }) {
  const path = usePathname(), t = useT();
  const groups: [string, string, string[]][] = [["Health work", "স্বাস্থ্যসেবা", ["app"]], ["Run the platform", "প্ল্যাটফর্ম", ["admin", "evidence"]], ["Story", "গল্প", ["story"]]];
  return (
    <nav aria-label="Main" className="space-y-5 px-3 pb-24">
      {groups.map(([en, bn, g]) => (
        <div key={en}><p className="px-3 pb-1 text-xs font-medium text-muted-foreground">{t(en, bn)}</p>
          <ul>{ROUTES.filter((r) => g.includes(r.group)).map((r) => { const on = path === r.path; return (
            <li key={r.path}><Link href={r.path} onClick={onPick} aria-current={on ? "page" : undefined} className={cn("flex min-h-10 items-center gap-2.5 rounded-md px-3 text-sm hover:bg-muted", on && "bg-accent font-semibold text-accent-foreground")}><RouteIcon name={r.icon} />{r.bn ? t(r.title, r.bn) : r.title}</Link></li>); })}</ul></div>
      ))}
    </nav>
  );
}

function LangToggle() {
  const lang = useStore((s) => s.lang), setLang = useStore((s) => s.setLang);
  return <Button variant="outline" className="h-10 px-3" onClick={() => setLang(lang === "bn" ? "en" : "bn")} aria-label={lang === "bn" ? "Switch to English" : "বাংলায় দেখুন"}>{lang === "bn" ? "English" : "বাংলা"}</Button>;
}

function AiBadge() {
  const [mode, setMode] = useState<"live" | "fallback" | null>(null), online = useStore((s) => s.online);
  useEffect(() => { fetch("/api/health").then((r) => r.json()).then((j) => setMode(j.data.ai.mode)).catch(() => setMode("fallback")); }, []);
  const live = mode === "live" && online;
  return <span title={live ? "The language model is answering. Safety rules still apply." : "Deterministic rules are answering. Every feature still works."} className={cn("hidden h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium sm:inline-flex", live ? "border-teal-300 bg-accent text-accent-foreground" : "border-amber-300 bg-amber-100 text-amber-950")}><span aria-hidden className={cn("size-2 rounded-full", live ? "bg-primary" : "bg-triage-yellow")} />AI: {mode === null ? "checking" : live ? "Live" : "Fallback"}</span>;
}

function Alerts() {
  const alerts = useStore((s) => s.alerts), read = useStore((s) => s.readAlerts), [open, setOpen] = useState(false), t = useT(), n = alerts.filter((a) => !a.read).length;
  return (
    <div className="relative">
      <Button variant="outline" className="size-10" aria-label={`${n} new alerts`} aria-expanded={open} onClick={() => { setOpen((o) => !o); if (open) read(); }}><Bell />{n > 0 && <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-triage-red text-[11px] font-semibold text-white">{n}</span>}</Button>
      {open && <div className="pop-in absolute right-0 z-50 mt-2 w-80 max-w-[85vw] rounded-lg border bg-popover p-2 shadow-lg"><p className="px-2 py-1 text-sm font-semibold">{t("Alerts", "সতর্কতা")}</p><ul className="max-h-80 overflow-y-auto">{alerts.map((a) => <li key={a.id}><Link href={a.href} onClick={() => { setOpen(false); read(); }} className="flex gap-2 rounded-md p-2 text-sm hover:bg-muted"><span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.level === "red" ? "bg-triage-red" : "bg-triage-yellow")} />{t(a.title, a.titleBn)}</Link></li>)}</ul></div>}
    </div>
  );
}

function Crumbs() {
  const path = usePathname(); if (path === "/") return null;
  const parts = path.split("/").filter(Boolean).map((_, i, a) => "/" + a.slice(0, i + 1).join("/"));
  return <nav aria-label="Breadcrumb" className="no-print mb-3 text-sm text-muted-foreground"><ol className="flex flex-wrap gap-1.5"><li><Link href="/" className="hover:underline">Judge Hub</Link></li>{parts.map((p, i) => <li key={p} className="flex gap-1.5"><span aria-hidden>/</span>{i === parts.length - 1 ? <span aria-current="page" className="text-foreground">{routeFor(p)?.title ?? p.split("/").pop()}</span> : <Link href={p} className="hover:underline">{routeFor(p)?.title ?? p.split("/").pop()}</Link>}</li>)}</ol></nav>;
}

export function Shell({ children, role }: { children: ReactNode; role: Role | null }) {
  const path = usePathname(), t = useT(), [menu, setMenu] = useState(false), online = useStore((s) => s.online), setOnline = useStore((s) => s.setOnline), reset = useStore((s) => s.reset), pending = useStore((s) => s.syncQueue.filter((q) => q.status === "pending").length);
  const bare = path === "/pitchdeck", inApp = path.startsWith("/app"), landing = path === "/";
  const bottom = ["/app", "/app/visits", "/app/triage", "/app/referrals"].map((p) => routeFor(p)!);
  if (bare) return <><Boot role={role} />{children}<JudgeMode /></>;
  return (
    <>
      <Boot role={role} />
      <a href="#main" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <div className="no-print flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-foreground px-4 py-1.5 text-center text-xs text-background">
        <span>{t("Synthetic demo data. Decision support only, not a diagnosis. Emergency: 999 or 16263.", "কৃত্রিম ডেমো তথ্য। শুধু সিদ্ধান্তে সহায়তা, রোগ নির্ণয় নয়। জরুরি: ৯৯৯ বা ১৬২৬৩।")}</span>
        <button className="inline-flex min-h-6 items-center gap-1 underline underline-offset-2" onClick={() => { reset(); toast.success(t("Demo data is back to its first state.", "ডেমো তথ্য আগের অবস্থায় ফিরেছে।")); }}><RotateCcw aria-hidden className="size-3" />{t("Reset demo data", "ডেমো তথ্য রিসেট")}</button>
      </div>
      <header className="no-print sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
          <Button variant="ghost" className={cn("size-10", !landing && "lg:hidden")} aria-label="Open menu" onClick={() => setMenu(true)}><Menu /></Button>
          <Link href="/" className="flex items-baseline gap-1.5 text-lg font-bold text-primary">Jotno<span className="text-sm font-medium text-muted-foreground" lang="bn">যত্ন</span></Link>
          <div className="ml-auto flex items-center gap-2"><AiBadge />
            {inApp && <Button variant="outline" className={cn("h-10 px-3", !online && "border-amber-400 bg-amber-100 text-amber-950")} aria-label={online ? t("Online. Press to go offline", "অনলাইন। অফলাইনে যেতে চাপুন") : t("Offline. Press to go online", "অফলাইন। অনলাইনে যেতে চাপুন")} aria-pressed={!online} onClick={() => { setOnline(!online); toast(online ? t("You are offline. Work is saved on this phone.", "আপনি অফলাইনে। কাজ এই ফোনে থাকছে।") : t("Back online. The outbox was synced.", "আবার অনলাইনে। সব সিঙ্ক হয়েছে।")); }}>{online ? <Wifi /> : <WifiOff />}<span className="hidden sm:inline">{online ? t("Online", "অনলাইন") : `${t("Offline", "অফলাইন")}${pending ? ` (${pending})` : ""}`}</span></Button>}
            {inApp && <Alerts />}<LangToggle /></div>
        </div>
      </header>
      <Sheet open={menu} onOpenChange={setMenu}><SheetContent side="left" className="w-72 overflow-y-auto p-0"><SheetTitle className="px-6 pt-5 pb-2">Jotno</SheetTitle><Nav onPick={() => setMenu(false)} /></SheetContent></Sheet>
      <div className={cn("flex-1", !landing && "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]")}>
        {!landing && <aside className="no-print hidden border-r bg-card lg:block"><div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto pt-4"><Nav /></div></aside>}
        <main id="main" tabIndex={-1} className={cn("min-w-0 outline-none", !landing && "mx-auto w-full max-w-7xl px-4 pt-5 pb-32 sm:px-6")}><Crumbs />{children}</main>
      </div>
      {inApp && <nav aria-label="Quick" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card lg:hidden">
        {bottom.map((r) => <Link key={r.path} href={r.path} aria-current={path === r.path ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs", path === r.path ? "font-semibold text-primary" : "text-muted-foreground")}><RouteIcon name={r.icon} className="size-5" />{t(r.title, r.bn ?? r.title)}</Link>)}
        <button className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground" onClick={() => setMenu(true)}><Menu aria-hidden className="size-5" />{t("More", "আরও")}</button></nav>}
      {inApp && <Copilot />}
      <JudgeMode />
    </>
  );
}
