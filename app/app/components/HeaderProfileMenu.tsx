"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type HeaderProfileMe = { id: string; email: string; name: string | null; role?: string };

export function HeaderProfileMenu({
  me,
  compact = false
}: {
  me: HeaderProfileMe;
  /** Landing header: icon + chevron only to save space */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!(e.target instanceof Node)) return;
      if (wrapRef.current?.contains(e.target)) return;
      close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" });
    close();
    window.location.href = "/";
  }

  const initial = (me.name?.trim()?.[0] ?? me.email?.[0] ?? "?").toUpperCase();
  const label = me.name?.trim() || me.email;

  return (
    <div className="headerProfileWrap" ref={wrapRef}>
      <button
        type="button"
        className={`headerProfileTrigger${compact ? " headerProfileTriggerCompact" : ""}`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="headerProfileAvatar" aria-hidden="true">
          {initial}
        </span>
        {!compact ? <span className="headerProfileLabel">{label}</span> : null}
        <span className={`headerProfileChevron${open ? " headerProfileChevronOpen" : ""}`} aria-hidden="true">
          ▼
        </span>
      </button>
      {open ? (
        <div className="headerProfileMenu" role="menu">
          <div className="headerProfileMenuMeta">
            <div className="headerProfileMenuName">{me.name?.trim() || "Your account"}</div>
            <div className="headerProfileMenuEmail">{me.email}</div>
          </div>
          <Link href="/account" className="headerProfileMenuItem" role="menuitem" onClick={close}>
            Account overview
          </Link>
          <Link href="/account/profile" className="headerProfileMenuItem" role="menuitem" onClick={close}>
            Profile &amp; settings
          </Link>
          <Link href="/account/listings" className="headerProfileMenuItem" role="menuitem" onClick={close}>
            My ads
          </Link>
          <Link href="/account/wallet" className="headerProfileMenuItem" role="menuitem" onClick={close}>
            Wallet
          </Link>
          <Link href="/messages" className="headerProfileMenuItem" role="menuitem" onClick={close}>
            Messages
          </Link>
          {me.role === "admin" ? (
            <Link href="/admin" className="headerProfileMenuItem" role="menuitem" onClick={close}>
              Admin dashboard
            </Link>
          ) : null}
          <div className="headerProfileMenuDivider" />
          <button type="button" className="headerProfileMenuItem headerProfileMenuDanger" role="menuitem" onClick={() => void logout()}>
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}
