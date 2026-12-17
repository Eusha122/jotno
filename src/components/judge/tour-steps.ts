/** The five guided-tour steps from section 1.7 of the prompt. Shared by the tour card, Judge Mode, the docs and llms.txt. */
export const TOUR_STEPS = [
  { href: "/app/visits", title: "Speak a visit in Bangla", text: "Pick the sample note about Salma, or use the mic. The Scribe agent fills the register and asks about anything it is unsure of." },
  { href: "/app/autopilot?play=1", title: "Watch a flood day", text: "40 simulated events. Follow the hand-offs between agents, the approvals and the attack that Guardian blocks." },
  { href: "/app/triage?case=salma", title: "Ask why Salma is Red", text: "Open \"Why?\" to see the danger signs, confidence and sources behind her score of 96." },
  { href: "/app/sync", title: "Go offline, save, sync", text: "Switch to offline, save a visit, then go online. The outbox empties and the conflict is yours to settle." },
  { href: "/audit", title: "Run the global audit", text: "It checks the running app, scores eight areas and lists what still needs work." },
] as const;
export const TOUR_EVENT = "jotno:tour";
export const pathOf = (href: string) => href.split(/[?#]/)[0];
