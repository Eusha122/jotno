"use client";
import { useState } from "react";
import { KB, searchLocal } from "@/data/kb";
import { Input } from "@/components/ui/input";

/** Same keyword search the agents fall back to. Every chunk is in the HTML before any search. */
export function KbSearch() {
  const [q, setQ] = useState(""), n = q.trim(), hits = n.length > 2 ? searchLocal(n, 8) : KB.map((chunk) => ({ chunk, score: 0 }));
  return (
    <div className="space-y-3">
      <label className="block max-w-md text-sm font-medium">Search the protocol notes<Input className="mt-1 h-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try: blood pressure, ORS, টিকা" /></label>
      <p role="status" className="text-sm text-muted-foreground">{n.length > 2 ? `${hits.length} of ${KB.length} chunks match` : `${KB.length} chunks`}</p>
      {hits.length ? <ul className="max-h-[32rem] divide-y overflow-y-auto rounded-lg border bg-card" tabIndex={0} aria-label="Knowledge base chunks">{hits.map(({ chunk: c, score }) => <li key={c.id} className="px-4 py-3 text-sm"><p className="font-medium">{c.heading}{score > 0 && <span className="ml-2 font-normal text-muted-foreground tabular-nums">match {score}</span>}</p><p className="mt-1">{c.text}</p><p lang="bn" className="mt-1">{c.textBn}</p><p className="mt-1 text-xs text-muted-foreground">{c.id}, {c.docTitle}. {c.source}</p></li>)}</ul> : <p className="text-sm">No chunk matches. Try a shorter word.</p>}
    </div>
  );
}
