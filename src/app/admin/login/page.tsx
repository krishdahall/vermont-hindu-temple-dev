import Image from "next/image";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { login } from "./actions";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error === "not-configured" ? "Supabase development credentials are not configured yet." : error ? "Sign-in failed. Check your details and try again." : "";
  return <main id="main" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:"1rem",background:"linear-gradient(145deg,#fff6df,#ead8c7)"}}><div className="form-card" style={{width:"min(100%,460px)"}}><Link className="brand" href="/en"><Image className="login-logo-mark" src="/temple-logo-mark-v2.png" alt="" aria-hidden="true" width={1024} height={1536} priority /><span><strong>Vermont Hindu Temple</strong><small>Secure administration</small></span></Link><div className="card-icon" style={{marginTop:"2rem"}}><LockKeyhole size={22} /></div><h1 className="serif" style={{fontSize:"2.3rem",margin:0}}>Admin sign in</h1><p className="muted">Sign in with the staff username and password.</p>{message && <div className="notice" role="alert">{message}</div>}<form action={login} className="form-grid" style={{marginTop:"1.5rem"}}><div className="field full"><label htmlFor="username">Username</label><input id="username" name="username" type="text" autoComplete="username" required /></div><div className="field full"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div><div className="field full"><button className="button" type="submit">Continue securely</button></div></form><p className="field-help">There is no public registration. Ask a temple owner if you need access.</p></div></main>;
}
