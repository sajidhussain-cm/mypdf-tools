"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Sign-in failed.");
      const next = params.get("next");
      router.replace(next && next.startsWith("/mp-desk-4q8z2m7") ? next : "/mp-desk-4q8z2m7");
      router.refresh();
    } catch (err) {
      setError(err.message || "Sign-in failed.");
      setBusy(false);
    }
  }

  return (
    <form className="padm-login-card" onSubmit={submit}>
      <div className="padm-brand">
        <span className="padm-brand-mark">M</span>
        <span>
          <span className="padm-brand-name">MyPDF Tools</span>
          <span className="padm-brand-sub" style={{ display: "block" }}>
            Control room
          </span>
        </span>
      </div>
      <h1>Welcome back</h1>
      <p>Sign in with your admin email and password to manage the site: content, pricing and tools.</p>
      {error && (
        <div className="padm-login-error" role="alert">
          {error}
        </div>
      )}
      <div className="padm-field">
        <label htmlFor="padm-email">Admin email</label>
        <input
          id="padm-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
          required
        />
      </div>
      <div className="padm-field">
        <label htmlFor="padm-password">Admin password</label>
        <input
          id="padm-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <button type="submit" className="padm-btn padm-btn-accent" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <Link href="/" className="padm-login-back">
        Back to the site
      </Link>
    </form>
  );
}
