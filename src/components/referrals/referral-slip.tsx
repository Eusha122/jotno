"use client";
import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { houseOf, memberOf, pregOf, useHidden } from "@/components/visits/people";
import { fmtDateTime, toBnDigits } from "@/lib/clock";
import { maskName } from "@/lib/mask";
import { useStore, useT } from "@/lib/store";
import type { Referral } from "@/types";
import { TRANSPORT_WORD, facilityOf } from "./referral-utils";

const LEVEL_BN = { red: "লাল", yellow: "হলুদ", green: "সবুজ" };
const PRINT_CSS = "body{font-family:'Hind Siliguri',Inter,system-ui,sans-serif;color:#0f172a;margin:24px;font-size:14px}h3{font-size:18px;margin:0}img{width:128px;height:128px}dl{display:grid;grid-template-columns:11rem 1fr;gap:6px 12px}dt{color:#475569}dd{margin:0;font-weight:600}p{margin:8px 0}header{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #94a3b8;padding-bottom:12px;margin-bottom:12px}";

/** Bilingual slip. The QR holds only the referral id, facility id and level: no personal data. */
export function ReferralSlip({ r }: { r: Referral }) {
  const t = useT(), hidden = useHidden(), log = useStore((s) => s.log), box = useRef<HTMLDivElement>(null), [qr, setQr] = useState("");
  const m = memberOf(r.memberId), h = houseOf(m?.householdId), f = facilityOf(r.facilityId), p = pregOf(r.memberId), code = `JOTNO|${r.id}|${r.facilityId}|${r.level}`;
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(code, { width: 256, margin: 1, errorCorrectionLevel: "M" }).then((u) => { if (live) setQr(u); }).catch(() => { if (live) setQr(""); });
    return () => { live = false; };
  }, [code]);
  const print = () => {
    if (!box.current) return;
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;width:0;height:0;border:0"; frame.setAttribute("aria-hidden", "true");
    frame.srcdoc = `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${r.id}</title><style>${PRINT_CSS}</style></head><body>${box.current.innerHTML}</body></html>`;
    frame.onload = () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); setTimeout(() => frame.remove(), 60_000); };
    document.body.append(frame); log("referral.slip_printed", "referral", r.id);
  };
  const name = m ? (hidden(m) ? maskName(m.name) : `${m.nameBn} / ${m.name}`) : "?", years = m ? (m.ageMonths < 60 ? [`${toBnDigits(m.ageMonths)} মাস`, `${m.ageMonths} months`] : [`${toBnDigits(Math.floor(m.ageMonths / 12))} বছর`, `${Math.floor(m.ageMonths / 12)} years`]) : ["", ""];
  const row = (bn: string, en: string, v: string) => <><dt className="text-muted-foreground">{bn} / {en}</dt><dd className="font-medium break-words">{v}</dd></>;
  return (
    <div className="space-y-3">
      <div ref={box} className="rounded-md border bg-white p-4 text-slate-900">
        <header className="mb-3 flex items-start justify-between gap-4 border-b pb-3">
          <div><h3 className="text-base font-semibold">রেফারেল স্লিপ / Referral slip</h3><p className="text-sm">{r.id}</p><p className="text-sm font-semibold">{LEVEL_BN[r.level]} / {r.level.toUpperCase()}, {toBnDigits(r.score)} / {r.score}</p></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt={`QR code for referral ${r.id}`} width={112} height={112} className="size-28 shrink-0" /> : <div className="size-28 shrink-0 rounded bg-slate-100" />}
        </header>
        <dl className="grid gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
          {row("রোগী", "Patient", name)}{row("বয়স", "Age", years.join(" / "))}
          {p && row("গর্ভকাল", "Pregnancy", `${toBnDigits(p.gestWeeks)} সপ্তাহ / ${p.gestWeeks} weeks`)}
          {row("গ্রাম", "Village", h ? `${h.villageBn} / ${h.village}` : "?")}{row("কারণ", "Reason", r.reason)}{row("কোথায়", "To", f ? `${f.nameBn} / ${f.name}` : "?")}
          {row("যানবাহন", "Transport", `${TRANSPORT_WORD[r.transport][1]} / ${TRANSPORT_WORD[r.transport][0]}`)}{row("তারিখ", "Made", fmtDateTime(r.createdAt))}
        </dl>
        <p className="mt-3 text-sm font-semibold">জরুরি: ৯৯৯ বা ১৬২৬৩ / Emergency: 999 or 16263</p>
        <p className="mt-1 text-xs">এটি রোগ নির্ণয় নয়। চিকিৎসক সিদ্ধান্ত নেবেন। / Not a diagnosis. A clinician decides. Synthetic demo data.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3"><Button variant="outline" className="min-h-11" onClick={print}><Printer />{t("Print slip", "স্লিপ প্রিন্ট করুন")}</Button><p className="text-xs text-muted-foreground">{t("The QR code has no name or phone number.", "কিউআর কোডে নাম বা ফোন নম্বর নেই।")}</p></div>
    </div>
  );
}
