"use client";
import { useState } from "react";
import { SALMA_ID } from "@/data/seed";
import { NoteBox, personForNote } from "./note-box";
import { memberOf } from "./people";
import { ProfilePanel } from "./profile-panel";
import { RoutePanel } from "./route-panel";

export function VisitsClient({ note, member }: { note: string; member: string }) {
  const [memberId, setMemberId] = useState(() => (memberOf(member) ? member : personForNote(note) ?? SALMA_ID));
  return (
    <div className="space-y-5">
      <NoteBox initialNote={note} memberId={memberId} onMember={setMemberId} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <RoutePanel memberId={memberId} onOpen={setMemberId} />
        <ProfilePanel memberId={memberId} onOpen={setMemberId} />
      </div>
    </div>
  );
}
