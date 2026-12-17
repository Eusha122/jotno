import type { ReactNode } from "react";
import { routeFor } from "@/lib/routes";
import { HeaderText } from "./header-text";
/** Title and purpose from the route registry. Children render on the right (actions). */
export function PageHeader({ path, children }: { path: string; children?: ReactNode }) {
  const r = routeFor(path);
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-3xl"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl"><HeaderText en={r?.title ?? ""} bn={r?.bn} /></h1><p className="mt-1 text-muted-foreground"><HeaderText en={r?.desc ?? ""} bn={r?.descBn} /></p></div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
