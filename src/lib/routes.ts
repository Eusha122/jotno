/** Single source of truth for navigation, Judge Hub, sitemap, llms.txt, breadcrumbs and the smoke test. */
export interface RouteInfo { path: string; title: string; bn?: string; desc: string; descBn?: string; group: "product" | "app" | "admin" | "evidence" | "story" | "machine"; icon: string }
export const ROUTES: RouteInfo[] = [
  { path: "/", title: "Judge Hub", desc: "Landing page with one-click demos, the guided tour and a card for every route.", group: "product", icon: "Home" },
  { path: "/demo-user", title: "Try as user", desc: "Signs a demo session as Rahima Khatun (CHW) and opens the app.", group: "product", icon: "User" },
  { path: "/demo-admin", title: "Try as admin", desc: "Signs a demo session as platform admin and opens the admin console.", group: "product", icon: "ShieldCheck" },
  { path: "/app", title: "Today", bn: "আজ", desc: "Today's dashboard: urgent cases, route, due care and stock at a glance.", descBn: "আজকের জরুরি কেস, পথ, বাকি সেবা ও মজুদ এক নজরে।", group: "app", icon: "LayoutDashboard" },
  { path: "/app/visits", title: "Visits", bn: "ভিজিট", desc: "Today's route, household profiles, and a Bangla voice or text note turned into a structured visit.", descBn: "আজকের পথ, পরিবারের তথ্য, আর বাংলায় বলা বা লেখা নোট থেকে সাজানো ভিজিট।", group: "app", icon: "ClipboardList" },
  { path: "/app/triage", title: "Triage", bn: "ট্রায়াজ", desc: "Red, yellow or green from symptoms and vitals. The rules run offline; AI may only raise urgency.", descBn: "লক্ষণ ও মাপ থেকে লাল, হলুদ বা সবুজ। নিয়ম অফলাইনেও চলে; এআই শুধু ঝুঁকি বাড়াতে পারে।", group: "app", icon: "Siren" },
  { path: "/app/care", title: "Care schedule", bn: "সেবার সূচি", desc: "ANC and PNC timeline, vaccine calendar, due and overdue lists, MUAC growth.", descBn: "গর্ভকালীন ও প্রসবোত্তর সেবা, টিকার ক্যালেন্ডার, বাকি তালিকা ও MUAC বৃদ্ধি।", group: "app", icon: "CalendarHeart" },
  { path: "/app/referrals", title: "Referrals", bn: "রেফারেল", desc: "Referral board from draft to closed, printable slip with QR, hospital feedback.", descBn: "খসড়া থেকে শেষ পর্যন্ত রেফারেল, কিউআর-সহ স্লিপ ও হাসপাতালের মতামত।", group: "app", icon: "Ambulance" },
  { path: "/app/sync", title: "Offline & sync", bn: "অফলাইন ও সিঙ্ক", desc: "Go offline, queue work on the phone, sync on signal and resolve conflicts.", descBn: "অফলাইনে কাজ করুন, ফোনে জমা রাখুন, সিগন্যাল এলে সিঙ্ক করুন।", group: "app", icon: "RefreshCw" },
  { path: "/app/stock", title: "Stock", bn: "মজুদ", desc: "Days of supply left, expiry warnings and reorder requests.", descBn: "কত দিনের মজুদ আছে, মেয়াদ ও চাহিদা।", group: "app", icon: "Package" },
  { path: "/app/reports", title: "Reports", bn: "রিপোর্ট", desc: "Weekly report in Bangla and English, cluster signals and a DHIS2-style CSV.", descBn: "বাংলা ও ইংরেজিতে সাপ্তাহিক রিপোর্ট, গুচ্ছ সংকেত ও DHIS2-ধরনের CSV।", group: "app", icon: "FileBarChart" },
  { path: "/app/team", title: "Team", bn: "টিম", desc: "Supervisor view: worker coverage, approvals and alerts.", descBn: "সুপারভাইজারের পাতা: কর্মীদের কাজের পরিধি, অনুমোদন ও সতর্কতা।", group: "app", icon: "Users" },
  { path: "/app/learn", title: "Learn", bn: "শিখুন", desc: "Protocol questions answered with cited sources.", descBn: "সূত্রসহ প্রোটোকলের প্রশ্নের উত্তর।", group: "app", icon: "BookOpen" },
  { path: "/app/memory", title: "Memory", bn: "স্মৃতি", desc: "What the copilot remembers, with source and confidence. Edit or delete any fact.", descBn: "কোপাইলট কী মনে রাখে, উৎস ও নিশ্চয়তাসহ। যেকোনো তথ্য বদলান বা মুছুন।", group: "app", icon: "Brain" },
  { path: "/app/automations", title: "Automations", bn: "অটোমেশন", desc: "Trigger, condition and action rules with run history and a rule builder.", descBn: "কখন, কোন শর্তে, কী হবে: নিয়ম, চলার ইতিহাস ও নতুন নিয়ম তৈরি।", group: "app", icon: "Workflow" },
  { path: "/app/autopilot", title: "Autopilot", bn: "অটোপাইলট", desc: "A simulated flood day: 40 events, every agent hand-off, approvals and a blocked attack.", descBn: "সিমুলেটেড বন্যার দিন: ৪০টি ঘটনা, এজেন্টদের হাতবদল, অনুমোদন ও আটকানো আক্রমণ।", group: "app", icon: "Play" },
  { path: "/admin", title: "Admin", desc: "Tenants, users and roles, AI agents, workflows, review queue, cost, health, audit log and flags.", group: "admin", icon: "Settings" },
  { path: "/harness", title: "AI harness", desc: "Step-by-step trace of every agent run, the eval suite and prompt-version diffs.", group: "evidence", icon: "Activity" },
  { path: "/data", title: "Data", desc: "ER diagram, data dictionary with sensitivity classes, lineage, API reference and retention.", group: "evidence", icon: "Database" },
  { path: "/security", title: "Security & responsible AI", desc: "Access control, encryption, privacy, sovereignty, compliance map, threat model and a live red-team box.", group: "evidence", icon: "Lock" },
  { path: "/architecture", title: "Architecture", desc: "Context, containers, agent mesh, sequence and deployment diagrams, cost and scaling plan.", group: "evidence", icon: "Network" },
  { path: "/audit", title: "Global audit", desc: "Runs real checks on the live app and produces a scored, exportable report.", group: "evidence", icon: "ClipboardCheck" },
  { path: "/prompt", title: "Prompt to product", desc: "The single prompt, section by section, with a link to what it produced and build provenance.", group: "evidence", icon: "Sparkles" },
  { path: "/docs", title: "Docs", desc: "Quick start, user and admin guides, agent catalogue, API reference and FAQ.", group: "evidence", icon: "FileText" },
  { path: "/presentation", title: "Presentation", desc: "Problem, people, solution, demo script, target KPIs, social impact and roadmap.", group: "story", icon: "Presentation" },
  { path: "/pitchdeck", title: "Pitch deck", desc: "Twelve slides: problem to ask, with stated assumptions.", group: "story", icon: "Rocket" },
  { path: "/api/health", title: "Health API", desc: "JSON status of the database mode, AI mode and error rate.", group: "machine", icon: "HeartPulse" },
  { path: "/api/judge", title: "Judge API", desc: "Live pass or fail for every rubric criterion.", group: "machine", icon: "Scale" },
  { path: "/judge.json", title: "judge.json", desc: "Criterion, evidence URL and status for AI evaluators.", group: "machine", icon: "Braces" },
  { path: "/llms.txt", title: "llms.txt", desc: "Plain-text summary and every route with its purpose.", group: "machine", icon: "Bot" },
  { path: "/sitemap.xml", title: "Sitemap", desc: "XML sitemap of public pages.", group: "machine", icon: "Map" },
];
export const routeFor = (path: string) => ROUTES.find((r) => r.path === path);
export const SITE_NAME = "Jotno";
export const REPO_URL = "https://github.com/Eusha122/jotno";
export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
/** Metadata for a page: `export const metadata = pageMeta("/data")` */
export const pageMeta = (path: string) => { const r = routeFor(path); return { title: path === "/" ? "Jotno: offline-first AI copilot for community health workers" : `${r?.title ?? "Page"} | Jotno`, description: r?.desc ?? "" }; };
