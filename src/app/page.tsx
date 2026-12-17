import Link from "next/link";
import QRCode from "qrcode";
import { ArrowRight, Play, ShieldCheck, User } from "lucide-react";
import { Kiosk } from "@/components/landing/kiosk";
import { NoteDemo } from "@/components/landing/note-demo";
import { TourButton } from "@/components/landing/tour-button";
import { RouteIcon } from "@/components/shell/shell";
import { buttonVariants } from "@/components/ui/button";
import { REPO_URL, ROUTES, pageMeta, siteUrl, type RouteInfo } from "@/lib/routes";

export const metadata = pageMeta("/");

const TOUR: [string, string, string][] = [
  ["Say it in Bangla", "Turn a spoken or typed note about Salma into a structured visit.", "/app/visits"],
  ["Watch a flood day", "Autopilot plays 40 events and shows every agent hand-off.", "/app/autopilot?play=1"],
  ["Ask why Salma is Red", "See each rule, the confidence and the source behind score 96.", "/app/triage?case=salma"],
  ["Lose the signal", "Go offline, save a visit, then come back and sync.", "/app/sync"],
  ["Audit everything", "Run the global audit on the live app and export the report.", "/audit"],
];
const GROUPS: [RouteInfo["group"], string, string][] = [
  ["app", "The health worker's app", "Open any page. A demo session starts by itself."],
  ["admin", "Run the platform", "Tenants, roles, agents, review queue and flags."],
  ["evidence", "Check the evidence", "Full text in the HTML, so people and AI evaluators can read it."],
  ["story", "Hear the story", "For the jury room and for partners."],
  ["machine", "For machines", "Health, criteria and route lists in plain formats."],
];

export default async function Home({ searchParams }: { searchParams: Promise<{ kiosk?: string }> }) {
  const { kiosk } = await searchParams, url = siteUrl();
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#0F172A", light: "#FFFFFF" } });
  if (kiosk === "1") return <Kiosk qr={qr} url={url} />;
  return (
    <div className="pb-28">
      <section className="border-b bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-16">
          <div>
            <h1 className="text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl">Speak once in Bangla. Catch the danger sign in time.</h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">Jotno is an offline-first AI copilot for community health workers in Bangladesh. Agents fill the register, flag danger signs, arrange referral and write the report. The health worker decides.</p>
            <p className="mt-2 text-muted-foreground" lang="bn">একবার বাংলায় বলুন। বাকি কাজে যত্ন আপনার পাশে।</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/app/autopilot?play=1" className={buttonVariants({ className: "h-13 px-6 text-base" })}><Play />Watch it work (60 s)</Link>
              {/* plain links: these routes set a cookie and redirect */}
              <a href="/demo-user" className={buttonVariants({ variant: "outline", className: "h-13 px-5 text-base" })}><User />Try as user</a>
              <a href="/demo-admin" className={buttonVariants({ variant: "outline", className: "h-13 px-5 text-base" })}><ShieldCheck />Try as admin</a>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">No sign-up. All people and records are synthetic demo data.</p>
          </div>
          <NoteDemo />
        </div>
      </section>

      <section aria-labelledby="tour" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="tour" className="text-2xl font-bold">See it in five steps</h2><p className="text-muted-foreground">About four minutes. The tour card stays with you from page to page.</p></div><TourButton /></div>
        <ol className="mt-6 divide-y border-y">
          {TOUR.map(([title, text, href], i) => (
            <li key={href}><Link href={href} className="group grid min-h-16 grid-cols-[2rem_1fr_auto] items-center gap-3 py-3 hover:bg-accent sm:grid-cols-[2rem_15rem_1fr_auto] sm:px-3"><span className="text-xl font-semibold text-primary tabular-nums">{i + 1}</span><span className="font-semibold">{title}</span><span className="col-start-2 text-sm text-muted-foreground sm:col-start-auto sm:text-base">{text}</span><ArrowRight aria-hidden className="col-start-3 row-start-1 size-5 text-primary transition-transform group-hover:translate-x-1 sm:col-start-auto" /></Link></li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="problem" className="bg-foreground text-background">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <h2 id="problem" className="text-2xl font-bold">In the haor, the register is paper and the signal is gone.</h2>
          <p>Rahima walks or takes a boat from house to house. Antenatal visits and vaccine doses get missed, danger signs are seen late, and the hospital rarely reports back.</p>
          <p>Jotno works on her phone with no signal. Safety rules run on the device. AI can raise urgency but never lower it. Goal (Target): danger-sign cases reach care within 2 hours.</p>
        </div>
      </section>

      <section aria-labelledby="routes" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl"><h2 id="routes" className="text-2xl font-bold">Judge Hub: every page, one click</h2><p className="mt-1 text-muted-foreground">Every link is public. Press the Judge Mode button on any page to see the rubric with live checks. The source is on <a className="underline underline-offset-4" href={REPO_URL}>GitHub</a>.</p></div>
          <figure className="flex items-center gap-3"><div role="img" aria-label={`QR code for ${url}`} className="size-28 overflow-hidden rounded-md border bg-white [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} /><figcaption className="text-sm text-muted-foreground">Open on your phone</figcaption></figure>
        </div>
        <div className="mt-8 space-y-10">
          {GROUPS.map(([g, title, text]) => (
            <div key={g} className="grid gap-4 md:grid-cols-[14rem_1fr]"><div><h3 className="font-semibold">{title}</h3><p className="text-sm text-muted-foreground">{text}</p></div>
              <ul className="grid gap-x-6 sm:grid-cols-2">{ROUTES.filter((r) => r.group === g).map((r) => (
                <li key={r.path} className="border-t"><Link prefetch={false} href={r.path} className="flex min-h-16 items-start gap-3 rounded-md py-3 hover:bg-accent sm:px-2"><RouteIcon name={r.icon} className="mt-1 text-primary" /><span className="min-w-0"><span className="font-medium">{r.title}</span> <code className="text-xs break-all text-muted-foreground">{r.path}</code><span className="block text-sm text-muted-foreground">{r.desc}</span></span></Link></li>
              ))}</ul></div>
          ))}
        </div>
      </section>
      <footer className="border-t"><p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground sm:px-6">Jotno (যত্ন, &quot;care&quot;) was built from one prompt with Claude Code. Decision support only: it does not diagnose or prescribe. In an emergency call 999 or 16263.</p></footer>
    </div>
  );
}
