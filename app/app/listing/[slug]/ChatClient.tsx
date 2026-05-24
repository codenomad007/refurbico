/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";

type Msg = { id: string; body: string; senderId: string; createdAt: string };

type Me = { id: string; email: string; name: string | null };

export type ChatChannel = "direct" | "assured";

export function ChatClient({
  listingSlug,
  initialChannel = "direct",
  assuredEligible = false,
  assuredChannelOnly = false
}: {
  listingSlug: string;
  initialChannel?: ChatChannel;
  assuredEligible?: boolean;
  /** Assured listings: only concierge thread (no buyer↔seller direct tab). */
  assuredChannelOnly?: boolean;
}) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [channel, setChannel] = useState<ChatChannel>(() => {
    if (assuredChannelOnly && assuredEligible) return "assured";
    return initialChannel === "assured" && assuredEligible ? "assured" : "direct";
  });
  const [conversationId, setConversationId] = useState<string>("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [threadErr, setThreadErr] = useState<string | null>(null);
  const [_pending, startTransition] = useTransition();

  const header = useMemo(
    () => ({ "Content-Type": "application/json" } as const),
    []
  );

  const effectiveChannel: ChatChannel = assuredChannelOnly && assuredEligible ? "assured" : channel;

  const nextUrl = pathname
    ? `${pathname}?action=chat&channel=${effectiveChannel}`
    : `/?action=chat&channel=${effectiveChannel}`;

  useEffect(() => {
    fetch("/api/v1/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setMe(j?.data ?? null))
      .catch(() => setMe(null));
  }, []);

  useEffect(() => {
    if (assuredChannelOnly && assuredEligible) {
      setChannel("assured");
      return;
    }
    const next = initialChannel === "assured" && assuredEligible ? "assured" : "direct";
    setChannel(next);
  }, [initialChannel, assuredEligible, listingSlug, assuredChannelOnly]);

  async function ensureConversation(ch: ChatChannel) {
    setThreadErr(null);
    const res = await fetch("/api/v1/conversations", {
      method: "POST",
      headers: header,
      credentials: "include",
      body: JSON.stringify({ listingSlug, channel: ch })
    });
    if (res.status === 401) {
      setConversationId("");
      return;
    }
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const err = json?.error as string | undefined;
      if (err === "assured_chat_unavailable") {
        setThreadErr("Assured chat is not available for this listing.");
      } else if (err === "concierge_not_configured") {
        setThreadErr("Assured chat is not set up yet. Try again later or contact support.");
      } else if (err === "cannot_chat_self") {
        setThreadErr("You cannot chat on your own listing.");
      } else {
        setThreadErr("Could not open this chat. Please try again.");
      }
      setConversationId("");
      return;
    }
    const id = json?.data?.id as string;
    if (id) setConversationId(id);
  }

  async function loadMessages(id: string) {
    const res = await fetch(`/api/v1/conversations/${encodeURIComponent(id)}/messages`, {
      cache: "no-store",
      credentials: "include"
    });
    if (!res.ok) return;
    const json = await res.json();
    setMsgs((json?.data ?? []) as Msg[]);
  }

  async function send() {
    if (!conversationId) return;
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    await fetch(`/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: "POST",
      headers: header,
      credentials: "include",
      body: JSON.stringify({ body })
    });
    await loadMessages(conversationId);
  }

  useEffect(() => {
    if (me === undefined) return;
    if (me === null) {
      setConversationId("");
      return;
    }
    setConversationId("");
    setMsgs([]);
    ensureConversation(effectiveChannel).catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingSlug, me?.id, effectiveChannel]);

  useEffect(() => {
    if (!conversationId) return;
    loadMessages(conversationId).catch(() => null);
    const t = window.setInterval(() => {
      loadMessages(conversationId).catch(() => null);
    }, 4000);
    return () => window.clearInterval(t);
  }, [conversationId]);

  useLayoutEffect(() => {
    if (!conversationId || !rootRef.current) return;
    rootRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [conversationId]);

  if (me === undefined) {
    return (
      <div id="listing-chat-panel" ref={rootRef} className="panel" style={{ marginTop: 14 }}>
        <div className="muted">Loading…</div>
      </div>
    );
  }

  if (!me) {
    return (
      <div id="listing-chat-panel" ref={rootRef} className="panel" style={{ marginTop: 14 }}>
        <div className="rowTitle">Sign in to chat</div>
        <p className="muted" style={{ marginTop: 8, lineHeight: 1.7 }}>
          {assuredChannelOnly ? (
            <>
              Assured chat includes you, the seller, and <b>Refurbico Help</b> (help@refurbico.com) on the thread.
            </>
          ) : (
            <>
              Message sellers after you log in. Direct chat is buyer ↔ seller; Assured chat includes Refurbico Help on
              eligible listings.
            </>
          )}
        </p>
        <Link className="btn primary" href={`/login?next=${encodeURIComponent(nextUrl)}`}>
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div id="listing-chat-panel" ref={rootRef} className="panel" style={{ marginTop: 14 }}>
      <div className="rowTitle">{assuredChannelOnly ? "Assured chat" : "Chat"}</div>
      <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>
        Signed in as <span className="accent">{me.email}</span>
      </div>
      {assuredChannelOnly && assuredEligible ? (
        <p className="muted" style={{ marginTop: 10, fontSize: 13, lineHeight: 1.65 }}>
          You, the seller, and <b>Refurbico Help</b> are in this thread. Use it for Assured pickup, inspection, or
          disputes.
        </p>
      ) : assuredEligible ? (
        <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={channel === "direct" ? "btn primary" : "btn"}
            onClick={() => startTransition(() => setChannel("direct"))}
          >
            Direct
          </button>
          <button
            type="button"
            className={channel === "assured" ? "btn primary" : "btn"}
            onClick={() => startTransition(() => setChannel("assured"))}
          >
            Assured
          </button>
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 10, fontSize: 13, lineHeight: 1.65 }}>
          This listing uses <b>direct</b> chat (you and the seller). Assured chat appears when the listing is Assured
          eligible.
        </p>
      )}

      {threadErr ? (
        <div className="panel" style={{ marginTop: 12, borderColor: "var(--accent)" }}>
          <div style={{ color: "var(--accent)", fontSize: 14 }}>{threadErr}</div>
        </div>
      ) : null}

      <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
        {msgs.map((m) => (
          <div key={m.id} className="badge" style={{ borderRadius: 14, padding: "10px 12px" }}>
            {m.body}
          </div>
        ))}
        {!threadErr && !msgs.length ? (
          <div className="muted">No messages yet. Send the first message.</div>
        ) : null}
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
        <input
          className="filterInput"
          value={draft}
          placeholder="Type a message…"
          disabled={!conversationId || !!threadErr}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") startTransition(() => void send());
          }}
        />
        <button
          className="btn primary"
          type="button"
          disabled={!conversationId || !!threadErr}
          onClick={() => startTransition(() => void send())}
        >
          Send
        </button>
      </div>
    </div>
  );
}
