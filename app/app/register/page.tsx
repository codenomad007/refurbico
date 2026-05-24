/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { useState } from "react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, email, password })
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr((j as { error?: string }).error ?? "Could not register");
      return;
    }
    window.location.href = "/";
  }

  return (
    <div className="container" style={{ maxWidth: 480 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Create account</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          One account to browse, chat, sell, and use your wallet.
        </p>

        <form className="panel" style={{ marginTop: 14 }} onSubmit={onSubmit}>
          <label className="filterLabel" htmlFor="name">
            Name (optional)
          </label>
          <input id="name" className="filterInput" value={name} onChange={(e) => setName(e.target.value)} />
          <label className="filterLabel" htmlFor="email" style={{ marginTop: 12 }}>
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
            Password (min 6 characters)
          </label>
          <input
            id="password"
            className="filterInput"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          {err ? (
            <div className="muted" style={{ marginTop: 10, color: "var(--accent)" }}>
              {err}
            </div>
          ) : null}
          <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="btn primary">
              Sign up
            </button>
            <Link className="btn" href="/login">
              Already have an account
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
