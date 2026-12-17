import Link from "next/link";
import { ROUTES, pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/");
export default function Home() {
  return <div className="mx-auto max-w-5xl p-6"><h1 className="text-3xl font-bold">Jotno: offline-first AI copilot for community health workers</h1><ul className="mt-6 grid gap-2 sm:grid-cols-2">{ROUTES.map((r) => <li key={r.path}><Link prefetch={false} href={r.path} className="underline">{r.title}</Link>: {r.desc}</li>)}</ul></div>;
}
