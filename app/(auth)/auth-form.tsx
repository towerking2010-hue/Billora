"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck, FileText, ChartNoAxesCombined, LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = { mode: "login" | "signup" };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isSignup = mode === "signup";

  async function ensureWorkspace(supabase: ReturnType<typeof createClient>) {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError ?? new Error("Your account session could not be verified.");
    const { data: memberships, error: membershipError } = await supabase
      .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
    if (membershipError) throw membershipError;
    if (memberships?.length) return;
    const { error: createError } = await supabase.rpc("create_workspace", {
      workspace_name: "My workspace", workspace_type: "personal", workspace_currency: "AED",
    });
    if (createError) throw createError;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
        });
        if (error) throw error;
        if (data.session) { await ensureWorkspace(supabase); router.push("/dashboard"); router.refresh(); }
        else setMessage("Check your inbox to confirm your email. Your workspace will be ready when you return.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.push("/dashboard"); router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  async function resetPassword() {
    if (!email.trim()) { setMessage("Enter your email address first."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) throw error;
      setMessage("If an account exists for that address, a password reset email is on its way.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not request a reset email."); }
    finally { setBusy(false); }
  }

  return (
    <main className="auth-shell">
      <div className="auth-layout">
        <aside className="auth-story">
          <Link href="/" className="auth-brand"><span className="brand-mark">B</span><span>billora</span></Link>
          <div className="auth-story-copy">
            <p className="auth-kicker">CLARITY FOR EVERY NUMBER</p>
            <h2>Make every financial detail <em>make sense.</em></h2>
            <p>One calm place for your documents, transactions and monthly financial picture.</p>
            <div className="auth-benefits">
              <div><span><FileText size={17}/></span><p><strong>Your documents, organised</strong><small>Keep invoices, receipts and statements together.</small></p></div>
              <div><span><ChartNoAxesCombined size={17}/></span><p><strong>Reports you can understand</strong><small>Build a clearer monthly view from reviewed records.</small></p></div>
              <div><span><LockKeyhole size={17}/></span><p><strong>Private by design</strong><small>Your workspace is protected by account access.</small></p></div>
            </div>
          </div>
          <p className="auth-story-foot">A clearer view of your business finances.</p>
        </aside>
        <section className="auth-card">
          <p className="eyebrow">{isSignup ? "GET STARTED" : "WELCOME BACK"}</p>
          <h1>{isSignup ? "Create your account." : "Sign in to Billora."}</h1>
          <p className="auth-copy">{isSignup ? "Set up your secure workspace in just a moment." : "Your financial workspace is right where you left it."}</p>
          <form onSubmit={submit} className="auth-form">
            {isSignup && <label>Full name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required /></label>}
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
            <label>Password<span className="auth-password-wrap"><input type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isSignup ? "At least 8 characters" : "Enter your password"} minLength={8} required /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
            {!isSignup && <button type="button" className="text-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create secure account" : "Sign in securely"}</button>
          </form>
          {message && <p className="auth-message" role="status">{message}</p>}
          <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Billora?"} <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link></p>
          <p className="auth-legal"><ShieldCheck size={14}/> Your financial data stays in your private workspace. Billora never asks for your bank password.</p>
        </section>
      </div>
    </main>
  );
}
