import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { ImpactRefresh } from "@/components/impact-refresh";
import { requireAdmin } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { env, hasSupabase } from "@/lib/env";
import { liveSite } from "@/lib/impact";
import { summarize } from "@/lib/impact-summary";
import styles from "./impact.module.css";

export const metadata = {title:"Analytics & Impact",robots:{index:false,follow:false}};
const labels:Record<string,string> = {
  visit:"Plan a Visit", team:"Our Team", services:"Pooja Services", pooja:"Service request link",
  github:"Developer GitHub", album:"Album opens", language:"Language switches", directions:"Map links",
};
function Breakdown({title,values}:{title:string;values:Record<string,number>}) {
  const entries=Object.entries(values).sort((a,b)=>b[1]-a[1]);
  const sum=entries.reduce((n,[,v])=>n+v,0);
  return <section className={styles.panel}><h2>{title}</h2>
    {!sum && <p>No activity recorded in this period.</p>}
    {entries.map(([name,value])=><div className={styles.row} key={name}>
      <span>{labels[name]??name}</span><b>{value.toLocaleString("en-US")}</b>
      <progress aria-label={labels[name]??name} value={value} max={sum}/>
    </div>)}
  </section>;
}

export default async function Analytics({searchParams}:{searchParams:Promise<{days?:string}>}) {
  const admin=await requireAdmin();
  if (admin.demo || !admin.permissions.includes("analytics")) notFound();
  const db=await createServerSupabaseClient();
  if ((await db.rpc("can_view_impact")).data!==true) notFound();
  const period=Number((await searchParams).days);
  const days=[7,30,90].includes(period)?period:30;
  const {data,error}=await db.rpc("impact_report",{days});
  if (error || !data) return <AdminShell admin={admin}><p role="alert">Analytics unavailable. Refresh to try again.</p></AdminShell>;
  const stats=summarize(data.rows,data.today,days);
  const peak=Math.max(1,...stats.trend.map(p=>p.total));
  const enabled=hasSupabase && env.RATE_LIMIT_HMAC_KEY && liveSite(env.NEXT_PUBLIC_SITE_URL,env.NEXT_PUBLIC_SITE_URL,process.env.VERCEL_ENV);
  return <AdminShell admin={admin}><div className={styles.report}>
    <header><div><div className="eyebrow">Private report · Vermont time</div>
      <h1 className="serif admin-title">Analytics &amp; Impact</h1>
      <p>Updated {new Date(data.asOf).toLocaleString("en-US",{timeZone:"America/New_York",dateStyle:"medium",timeStyle:"short"})} · Refreshes every 30 seconds</p></div>
      <ImpactRefresh/>
    </header>
    {!enabled && <div className="notice">Tracking is off on this host. Local visits and previews are excluded.</div>}
    <nav className="admin-quick-actions" aria-label="Report period">{[7,30,90].map(n=><Link key={n} href={`/admin/analytics?days=${n}`} aria-current={days===n?"page":undefined}>{n} days</Link>)}</nav>
    <div className={styles.grid}>{[["Views · last 5 min",data.recent],["Page views",stats.views],["Estimated visits",stats.visits],["Tracked clicks",stats.clicks]].map(([label,n])=><div className={styles.panel} key={label}><span>{label}</span><strong>{n.toLocaleString("en-US")}</strong></div>)}</div>
    <section className={styles.panel}><h2>Daily page views</h2>
      {stats.views ? <><div className={styles.chart} aria-hidden="true">{stats.trend.map(p=><i key={p.day} title={p.day+" · "+p.total} style={{height:p.total?Math.max(2,100*p.total/peak)+"%":0}}/>)}</div>
      <div className={styles.axis}><span>{stats.trend[0].day}</span><span>Peak · {peak}</span><span>{data.today}</span></div>
      <details><summary>Daily totals</summary>{stats.trend.map(p=><div key={p.day}>{p.day} · {p.total}</div>)}</details></> :
        <p>Once visitors arrive, their page views will appear here by day.</p>}
    </section>
    <div className={styles.split}><Breakdown title="Popular pages" values={stats.pages}/><Breakdown title="Engagement" values={stats.actions}/><Breakdown title="Views by language" values={{English:stats.views-stats.ne,Nepali:stats.ne}}/></div>
    <p>Visits are estimated per browser tab after 30 minutes without a page view. They do not represent unique people. Clicks show interest, not completed bookings or payments. Privacy settings and automated traffic can affect counts.</p>
  </div></AdminShell>;
}
