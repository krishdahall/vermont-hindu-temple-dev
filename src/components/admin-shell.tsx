import { createServerSupabaseClient } from "@/lib/supabase-server";
import Image from "next/image";
import Link from "next/link";
import { LogOut } from "lucide-react";
import type { AdminContext } from "@/lib/admin-auth";
import { logout } from "@/app/admin/login/actions";
import { AdminNav } from "@/components/admin-nav";

export async function AdminShell({ admin, children }: { admin: AdminContext; children: React.ReactNode }) {
  const impact = !admin.demo &&
    (await (await createServerSupabaseClient()).rpc("can_view_impact")).data === true;
  return <div className="admin-shell"><aside className="admin-sidebar"><Link className="brand admin-brand" href="/en"><Image className="admin-logo-mark" src="/temple-logo-mark-v2.png" alt="" aria-hidden="true" width={1024} height={1536} priority /><span><strong>Temple Admin</strong><small style={{color:"#e8cfc5"}}>Vermont Hindu Temple</small></span></Link><AdminNav admin={admin} impact={impact} /><div style={{marginTop:"2rem",fontSize:14,color:"#e8cfc5"}}><strong style={{color:"white"}}>{admin.name}</strong><br />{admin.role}{admin.demo ? " · demo" : ""}</div>{!admin.demo && <form action={logout} style={{marginTop:"1rem"}}><button type="submit" className="button secondary" style={{color:"white",borderColor:"#c89380"}}><LogOut size={16} />Sign out</button></form>}</aside><main className="admin-main" id="main">{admin.demo && <div className="notice" style={{marginBottom:"1rem"}}>Development preview: connect Supabase to enable protected data and editing.</div>}{children}</main></div>;
}
