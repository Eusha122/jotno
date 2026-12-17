"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div role="alert" className="mx-auto max-w-xl py-10"><h1 className="text-2xl font-bold">This page stopped working</h1><p className="mt-2 text-muted-foreground">Your saved work is still on this device. Try again, or reset the demo data from the bar at the top.</p><Button className="mt-4 h-11" onClick={reset}>Try again</Button></div>;
}
