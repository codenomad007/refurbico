/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { safePostLoginPath } from "../lib/safeRedirect";

function LoginForm() {
  const sp = useSearchParams();
  const next = safePostLoginPath(sp.get("next"), "/");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr((j as { error?: string }).error ?? "Login failed");
      return;
    }
    // Full navigation so the httpOnly session cookie is always visible to the next document
    // (avoids rare client-router races with authenticated fetches right after login).
    window.location.href = next.startsWith("/") ? next : "/";
  }

  return (
    <div className="container" style={{ maxWidth: 480 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Log in</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Required for chat, bidding (on eligible listings), posting ads, and wallet.
        </p>

        <form className="panel" style={{ marginTop: 14 }} onSubmit={onSubmit}>
          <label className="filterLabel" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            className="filterInput"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label className="filterLabel" htmlFor="password" style={{ marginTop: 12 }}>
            Password
          </label>
          <input
            id="password"
            className="filterInput"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {err ? (
            <div className="muted" style={{ marginTop: 10, color: "var(--accent)" }}>
              {err}
            </div>
          ) : null}
          <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="btn primary">
              Log in
            </button>
            <Link className="btn" href="/register">
              Create account
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ maxWidth: 480 }}>
          <p className="muted" style={{ marginTop: 24 }}>
            Loading…
          </p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
