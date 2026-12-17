"use client";
import { Button } from "@/components/ui/button";
export function TourButton() {
  return <Button className="h-11 px-5" onClick={() => window.dispatchEvent(new Event("jotno:tour"))}>Start the guided tour</Button>;
}
