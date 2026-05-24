/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

type Thread = {
  id: string;
  channel: "direct" | "assured";
  peerLabel: string;
  createdAt: string;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
};

type Group = {
  listingId: string;
  listingTitle: string;
  listingSlug: string;
  threadCount: number;
  threads: Thread[];
};

type Msg = { id: string; body: string; senderId: string; createdAt: string };
type Me = { id: string; email: string; name: string | null };

/** API v2 returns `{ groups }`; older servers returned a flat array of conversations. */
function normalizeConversationGroups(data: unknown): Group[] {
  if (data == null) return [];
  if (Array.isArray(data)) {
    type Legacy = {
      id: string;
      listingId: string;
      listingTitle: string;
      listingSlug: string;
      channel?: string;
      createdAt: string;
    };
    const byListing = new Map<string, Group>();
    for (const c of data as Legacy[]) {
      if (!c?.listingId || !c?.id) continue;
      let g = byListing.get(c.listingId);
      if (!g) {
        g = {
          listingId: c.listingId,
          listingTitle: c.listingTitle ?? "Listing",
          listingSlug: c.listingSlug ?? "",
          threadCount: 0,
          threads: []
        };
        byListing.set(c.listingId, g);
      }
      const ch = c.channel === "assured" ? "assured" : "direct";
      g.threads.push({
        id: c.id,
        channel: ch,
        peerLabel: ch === "assured" ? "Assured" : "Direct",
        createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
        lastMessageAt: null,
        lastMessagePreview: null
      });
    }
    const out = [...byListing.values()];
    for (const g of out) g.threadCount = g.threads.length;
    return out;
  }
  if (typeof data === "object" && data !== null && "groups" in data) {
    const raw = (data as { groups: unknown }).groups;
    return Array.isArray(raw) ? (raw as Group[]) : [];
  }
  return [];
}

export default function MessagesPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [_pending, startTransition] = useTransition();
  const panelRef = useRef<HTMLDivElement>(null);

  const activeMeta = useMemo(() => {
    if (!activeThreadId || !groups) return null;
    for (const g of groups) {
      const threads = Array.isArray(g.threads) ? g.threads : [];
      const t = threads.find((x) => x.id === activeThreadId);
      if (t) return { group: g, thread: t };
    }
    return null;
  }, [activeThreadId, groups]);

  const loadGroups = useCallback(() => {
    setLoadErr(null);
    return fetch("/api/v1/conversations", { credentials: "include" }).then(async (r) => {
      if (r.status === 401) {
        router.replace("/login?next=/messages");
        return null;
      }
      if (!r.ok) {
        setLoadErr("Could not load chats. Please try again.");
        setGroups([]);
        return null;
      }
      const j = await r.json().catch(() => null);
      const next = normalizeConversationGroups(j?.data);
      setGroups(next);
      return next;
    });
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    loadGroups().catch(() => {
      if (cancelled) return;
      setLoadErr("Network error. Check your connection and try again.");
      setGroups([]);
    });
    return () => {
      cancelled = true;
    };
  }, [loadGroups]);

  useEffect(() => {
    fetch("/api/v1/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setMe(j?.data ?? null))
      .catch(() => setMe(null));
  }, []);

  useEffect(() => {
    if (!groups?.length) return;
    const firstThreads = Array.isArray(groups[0].threads) ? groups[0].threads : [];
    if (!activeThreadId) {
      setActiveThreadId(firstThreads[0]?.id ?? null);
      return;
    }
    const exists = groups.some((g) =>
      (Array.isArray(g.threads) ? g.threads : []).some((t) => t.id === activeThreadId)
    );
    if (!exists) {
      const firstAny = groups.flatMap((g) => (Array.isArray(g.threads) ? g.threads : []))[0];
      setActiveThreadId(firstAny?.id ?? null);
    }
  }, [groups, activeThreadId]);

  async function loadMessages(conversationId: string) {
    const res = await fetch(`/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`, {
      cache: "no-store",
      credentials: "include"
    });
    if (!res.ok) return;
    const json = await res.json();
    const list = json?.data;
    setMsgs((Array.isArray(list) ? list : []) as Msg[]);
  }

  useEffect(() => {
    if (!activeThreadId) {
      setMsgs([]);
      return;
    }
    loadMessages(activeThreadId).catch(() => null);
    const t = window.setInterval(() => {
      loadMessages(activeThreadId).catch(() => null);
    }, 4000);
    return () => window.clearInterval(t);
  }, [activeThreadId]);

  async function send() {
    if (!activeThreadId) return;
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    await fetch(`/api/v1/conversations/${encodeURIComponent(activeThreadId)}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ body })
    });
    await loadMessages(activeThreadId);
    void loadGroups();
  }

  if (groups === null) {
    return (
      <div className="container" style={{ maxWidth: 960 }}>
        <p className="muted">Loading chats…</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 960 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Chats</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Grouped by listing: open a thread, then send messages here.
        </p>
        {loadErr ? (
          <div className="panel" style={{ marginTop: 12 }}>
            <div style={{ color: "var(--accent)", fontSize: 14 }}>{loadErr}</div>
            <button
              type="button"
              className="btn primary"
              style={{ marginTop: 12 }}
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        ) : null}
        {groups.length === 0 ? (
          <div className="panel">
            <div className="muted">No conversations yet. Start from a listing → Chat.</div>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gap: 16,
              marginTop: 12,
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))"
            }}
          >
            <div className="panel" style={{ padding: 12 }}>
              <div className="rowTitle" style={{ marginBottom: 10 }}>
                By listing
              </div>
              <div style={{ display: "grid", gap: 14 }}>
                {groups.map((g) => (
                  <div key={g.listingId}>
                    <Link
                      href={`/listing/${encodeURIComponent(g.listingSlug)}`}
                      className="accent"
                      style={{ fontWeight: 800, textDecoration: "none", fontSize: 15 }}
                    >
                      {g.listingTitle}
                    </Link>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {g.threadCount === 1 ? "1 chat" : `${g.threadCount} chats`}
                    </div>
                    <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                      {(Array.isArray(g.threads) ? g.threads : []).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={t.id === activeThreadId ? "btn primary" : "btn"}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            justifyContent: "flex-start",
                            fontWeight: 600,
                            flexDirection: "column",
                            alignItems: "stretch",
                            height: "auto",
                            padding: "10px 12px",
                            gap: 4
                          }}
                          onClick={() => {
                            setActiveThreadId(t.id);
                            startTransition(() => {
                              panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                            });
                          }}
                        >
                          <span style={{ fontSize: 13 }}>{t.peerLabel}</span>
                          {t.lastMessagePreview ? (
                            <span
                              className="muted"
                              style={{
                                fontSize: 12,
                                fontWeight: 400,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap"
                              }}
                            >
                              {t.lastMessagePreview}
                            </span>
                          ) : (
                            <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
                              No messages yet
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div ref={panelRef} className="panel" style={{ padding: 12, minHeight: 320 }}>
              {!activeMeta ? (
                <div className="muted">Select a chat thread from the list.</div>
              ) : (
                <>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "baseline", marginBottom: 12 }}>
                    <div className="rowTitle" style={{ margin: 0 }}>
                      {activeMeta.group.listingTitle}
                    </div>
                    {activeMeta.thread.channel === "assured" ? (
                      <span className="badge accent">Assured</span>
                    ) : (
                      <span className="badge">Direct</span>
                    )}
                    <Link
                      className="muted"
                      href={`/listing/${encodeURIComponent(activeMeta.group.listingSlug)}?action=chat&channel=${activeMeta.thread.channel}`}
                      style={{ fontSize: 13, marginLeft: "auto" }}
                    >
                      Listing page →
                    </Link>
                  </div>
                  <div className="muted" style={{ fontSize: 14, marginBottom: 12 }}>
                    {activeMeta.thread.peerLabel}
                  </div>
                  {me !== undefined && me ? (
                    <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
                      Signed in as <span className="accent">{me.email}</span>
                    </div>
                  ) : null}

                  <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                    {msgs.map((m) => (
                      <div
                        key={m.id}
                        className="badge"
                        style={{
                          borderRadius: 14,
                          padding: "10px 12px",
                          justifySelf: me && m.senderId === me.id ? "end" : "start",
                          maxWidth: "92%"
                        }}
                      >
                        {m.body}
                      </div>
                    ))}
                    {!msgs.length ? <div className="muted">No messages yet. Send the first message.</div> : null}
                  </div>

                  <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
                    <input
                      className="filterInput"
                      value={draft}
                      placeholder="Type a message…"
                      disabled={!activeThreadId}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") startTransition(() => void send());
                      }}
                    />
                    <button
                      className="btn primary"
                      type="button"
                      disabled={!activeThreadId}
                      onClick={() => startTransition(() => void send())}
                    >
                      Send
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
