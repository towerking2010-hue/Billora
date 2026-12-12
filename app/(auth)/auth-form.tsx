"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { mode: "login" | "signup" };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = mode === "signup";

  async function ensureWorkspace(supabase: ReturnType<typeof createClient>) {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError ?? new Error("Your account session could not be verified.");
    const { data: memberships, error: membershipError } = await supabase
      .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
    if (membershipError) throw membershipError;
    if (memberships?.length) return;
    const { error: createError } = await supabase.rpc("create_workspace", {
      workspace_name: "My workspace",
      workspace_type: "personal",
      workspace_currency: "AED",
    });
    if (createError) throw createError;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });
        if (error) throw error;
        if (data.session) {
          await ensureWorkspace(supabase);
          router.push("/dashboard");
          router.refresh();
        } else {
          setMessage("Check your inbox to confirm your email. Billora will prepare your workspace when you confirm.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) { setMessage("Enter your email address first."); return; }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) throw error;
      setMessage("If an account exists for that address, a password reset email is on its way.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not request a reset email.");
    } finally { setBusy(false); }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link href="/" className="auth-brand"><span className="brand-mark">B</span><span>billora</span></Link>
        <p className="eyebrow">{isSignup ? "GET ORGANIZED" : "WELCOME BACK"}</p>
        <h1>{isSignup ? "Your finances, finally in one place." : "Good to see you again."}</h1>
        <p className="auth-copy">{isSignup ? "Create your secure workspace and start building a clearer picture of your money." : "Sign in to continue to your financial workspace."}</p>
        <form onSubmit={submit} className="auth-form">
          {isSignup && <label>Full name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required /></label>}
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>
          {!isSignup && <button type="button" className="text-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create secure account" : "Sign in"}</button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Billora?"} <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link></p>
        <p className="auth-legal">Your financial data belongs to you. We never ask for your bank password.</p>
      </section>
    </main>
  );
}
