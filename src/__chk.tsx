import { renderToString } from "react-dom/server"; import React from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useStore } from "@/lib/store";
import { Dashboard } from "@/components/dashboard/dashboard"; import { StockView } from "@/components/stock/stock-view"; import { ReportsView, dhis2Rows } from "@/components/reports/reports-view"; import { TeamView } from "@/components/team/team-view"; import { LearnView } from "@/components/learn/learn-view"; import { MemoryView } from "@/components/memory/memory-view"; import { AutomationsView } from "@/components/automations/automations-view";
import { visits } from "@/data/seed"; import { inLastDays } from "@/components/dashboard/metrics";
const init = (useStore as any).getInitialState();
for (const role of ["chw","supervisor","platform_admin","auditor"]) for (const lang of ["en","bn"]) for (const C of [Dashboard,StockView,ReportsView,TeamView,LearnView,MemoryView,AutomationsView]) {
  Object.assign(init,{role,lang}); useStore.setState({role,lang} as any);
  const h = renderToString(<AppRouterContext.Provider value={{refresh(){},push(){}} as any}><C/></AppRouterContext.Provider>);
  const txt = h.replace(/<style.*?<\/style>/g,"").replace(/<!-- -->/g,"").replace(/<[^>]+>/g," ").replace(/\s+/g," ");
  if (role==="chw"&&lang==="en"&&(C===Dashboard||C===ReportsView) || role==="supervisor"&&C===TeamView&&lang==="en") console.log("##",C.name,txt.slice(0,3000)); else if (/undefined|NaN|\[object/.test(txt)) console.log("BAD",C.name,role,lang,txt.match(/.{30}(undefined|NaN|\[object).{10}/)?.[0]);
}
console.log(dhis2Rows(visits.filter(v=>inLastDays(v,7))).slice(0,5));
(async()=>{ const GET=require("./app/api/cron/daily-brief/route").GET; const s=useStore.getState(); const a=s.emit("stock.low",{medicineId:"md-ors",daysLeft:3,qty:120},"x1"), b=s.emit("stock.low",{medicineId:"md-ors",daysLeft:3,qty:120},"x1"); console.log(a[0].result,b[0].result);
 console.log(await (await GET(new Request("http://x/api/cron/daily-brief"))).json()); process.env.CRON_SECRET="k"; console.log((await (await GET(new Request("http://x/api"))).json()).data.generatedBy,(await (await GET(new Request("http://x/api",{headers:{authorization:"Bearer k"}}))).json()).data.generatedBy); })();
