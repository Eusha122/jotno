import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
export const metadata = { title: "Page not found | Jotno" };
export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl py-10"><h1 className="text-2xl font-bold">We can&apos;t find that page</h1><p className="mt-2 text-muted-foreground">The link may be old. These pages all work:</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">{ROUTES.filter((r) => ["app", "admin", "evidence"].includes(r.group)).map((r) => <li key={r.path}><Link className="underline underline-offset-4 hover:text-primary" href={r.path}>{r.title}</Link></li>)}</ul>
      <Link href="/" className={buttonVariants({ className: "mt-6 h-11" })}>Go to the Judge Hub</Link></div>
  );
}
