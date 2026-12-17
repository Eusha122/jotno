"use client";
import Link from "next/link";
const Autopilot = (_: { autoStart?: boolean; loop?: boolean; kiosk?: boolean }) => null; // TEMP
/** Full-screen loop for a stand or a jury room. */
export function Kiosk({ qr, url }: { qr: string; url: string }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-4 pb-4">
        <div><h1 className="text-2xl font-bold sm:text-3xl">Jotno <span lang="bn" className="font-medium text-muted-foreground">যত্ন</span></h1><p className="text-muted-foreground">A simulated flood day in Derai. Synthetic demo data.</p></div>
        <div className="flex items-center gap-3"><p className="text-right text-sm">Try it on your phone<br /><span className="text-muted-foreground">{url.replace("https://", "")}</span><br /><Link href="/" className="underline">Exit kiosk</Link></p><div role="img" aria-label={`QR code for ${url}`} className="size-28 rounded-md border bg-white [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} /></div>
      </div>
      <Autopilot autoStart loop kiosk />
    </div>
  );
}
