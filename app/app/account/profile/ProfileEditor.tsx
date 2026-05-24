"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Me = {
  id: string;
  email: string;
  phone: string | null;
  name: string | null;
  city: string | null;
  state: string | null;
  avatarUrl: string | null;
};

export function ProfileEditor() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadErr(null);
    fetch("/api/v1/me", { credentials: "include" })
      .then(async (r) => {
        if (cancelled) return;
        if (r.status === 401) {
          router.replace("/login?next=/account/profile");
          return;
        }
        if (!r.ok) {
          setLoadErr("Could not load profile.");
          return;
        }
        const j = await r.json().catch(() => null);
        if (cancelled || !j?.data) {
          if (!cancelled && !j?.data) setLoadErr("Unexpected response.");
          return;
        }
        const d = j.data as Me;
        setMe(d);
        setName(d.name ?? "");
        setPhone(d.phone ?? "");
        setCity(d.city ?? "");
        setState(d.state ?? "");
        setAvatarUrl(d.avatarUrl ?? "");
      })
      .catch(() => {
        if (!cancelled) setLoadErr("Network error.");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaved(false);
    setBusy(true);
    const res = await fetch("/api/v1/me/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: name.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        avatarUrl: avatarUrl.trim() || null
      })
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr((j as { error?: string }).error ?? "Could not save");
      return;
    }
    setSaved(true);
    const j = await res.json();
    if (j?.data) setMe(j.data);
  }

  if (me === undefined) {
    if (loadErr) {
      return (
        <div className="panel" style={{ marginTop: 14 }}>
          <p style={{ color: "var(--accent)", fontSize: 14 }}>{loadErr}</p>
          <button type="button" className="btn primary" style={{ marginTop: 12 }} onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      );
    }
    return <p className="muted">Loading…</p>;
  }

  if (!me) return null;

  return (
    <>
      <form className="panel" style={{ marginTop: 14 }} onSubmit={onSubmit}>
        <div className="rowTitle">Your details</div>
        <p className="muted" style={{ marginTop: 6, fontSize: 14, lineHeight: 1.6 }}>
          Email <span className="accent">{me.email}</span> (sign-in identity — change later with verification).
        </p>

        <label className="filterLabel" htmlFor="name" style={{ marginTop: 14 }}>
          Display name
        </label>
        <input id="name" className="filterInput" value={name} onChange={(e) => setName(e.target.value)} />

        <label className="filterLabel" htmlFor="phone" style={{ marginTop: 12 }}>
          Phone
        </label>
        <input id="phone" className="filterInput" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91…" />

        <div className="filterRow" style={{ marginTop: 12 }}>
          <div>
            <label className="filterLabel" htmlFor="city">
              City
            </label>
            <input id="city" className="filterInput" value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div>
            <label className="filterLabel" htmlFor="state">
              State
            </label>
            <input id="state" className="filterInput" value={state} onChange={(e) => setState(e.target.value)} />
          </div>
        </div>

        <label className="filterLabel" htmlFor="avatarUrl" style={{ marginTop: 12 }}>
          Profile photo URL
        </label>
        <input
          id="avatarUrl"
          className="filterInput"
          value={avatarUrl}
          onChange={(e) => setAvatarUrl(e.target.value)}
          placeholder="https://…"
        />
        <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
          Uploads coming later; paste an image URL for now.
        </div>

        {err ? <div style={{ marginTop: 12, color: "var(--accent)", fontSize: 14 }}>{err}</div> : null}
        {saved ? (
          <div className="muted" style={{ marginTop: 12, fontSize: 14 }}>
            Saved.
          </div>
        ) : null}

        <div style={{ marginTop: 16 }}>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>

      <div style={{ marginTop: 18 }}>
        <Link className="btn" href="/account">
          ← Account home
        </Link>
      </div>
    </>
  );
}
