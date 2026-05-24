import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, getDbRead } from "../db/conn";
import {
  conversationParticipants,
  conversations,
  listings,
  messages,
  userProfiles,
  users
} from "../db/schema";

export type ConversationChannel = "direct" | "assured";

function conciergeEmail() {
  return (process.env.REFURBICO_CONCIERGE_EMAIL ?? "help@refurbico.com").trim().toLowerCase();
}

function isConciergeEmail(email: string | null | undefined) {
  return (email ?? "").trim().toLowerCase() === conciergeEmail();
}

function otherUserDisplay(email: string | null | undefined, name: string | null | undefined) {
  if (isConciergeEmail(email)) return "Concierge";
  const n = name?.trim();
  if (n) return n;
  const e = email?.trim();
  if (!e) return "Member";
  const at = e.indexOf("@");
  return at > 0 ? e.slice(0, at) : e;
}

async function findConversationWithParticipants(
  db: NonNullable<ReturnType<typeof getDb>>,
  listingId: string,
  channel: ConversationChannel,
  requiredUserIds: string[]
): Promise<string | null> {
  const convRows = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.listingId, listingId), eq(conversations.channel, channel)));

  for (const row of convRows) {
    const parts = await db
      .select({ userId: conversationParticipants.userId })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.conversationId, row.id));
    const set = new Set(parts.map((p) => p.userId));
    if (set.size !== requiredUserIds.length) continue;
    if (requiredUserIds.every((id) => set.has(id))) return row.id;
  }
  return null;
}

export async function createOrGetConversation({
  listingSlug,
  buyerId,
  channel = "direct"
}: {
  listingSlug: string;
  buyerId: string;
  channel?: ConversationChannel;
}) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const listingRows = await db
    .select({
      id: listings.id,
      sellerId: listings.sellerId,
      saleMode: listings.saleMode,
      verificationStatus: listings.verificationStatus
    })
    .from(listings)
    .where(eq(listings.slug, listingSlug))
    .limit(1);
  const listing = listingRows[0];
  if (!listing) return { error: "listing_not_found" as const };
  if (buyerId === listing.sellerId) return { error: "cannot_chat_self" as const };

  const assuredEligible =
    listing.saleMode === "assured" && listing.verificationStatus === "assured_eligible";

  if (channel === "assured") {
    if (!assuredEligible) return { error: "assured_chat_unavailable" as const };
    const concRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, conciergeEmail()))
      .limit(1);
    const conciergeId = concRows[0]?.id;
    if (!conciergeId) return { error: "concierge_not_configured" as const };

    const required = [buyerId, listing.sellerId, conciergeId].sort();
    const existingId = await findConversationWithParticipants(db, listing.id, "assured", required);
    if (existingId) return { data: { id: existingId, listingId: listing.id, channel: "assured" as const } };

    const convRows = await db
      .insert(conversations)
      .values({ listingId: listing.id, channel: "assured" })
      .returning({ id: conversations.id });
    const conversationId = convRows[0]!.id;
    await db.insert(conversationParticipants).values([
      { conversationId, userId: buyerId },
      { conversationId, userId: listing.sellerId },
      { conversationId, userId: conciergeId }
    ]);
    return { data: { id: conversationId, listingId: listing.id, channel: "assured" as const } };
  }

  // direct
  const required = [buyerId, listing.sellerId].sort();
  const existingDirect = await findConversationWithParticipants(db, listing.id, "direct", required);
  if (existingDirect) return { data: { id: existingDirect, listingId: listing.id, channel: "direct" as const } };

  const convRows = await db
    .insert(conversations)
    .values({ listingId: listing.id, channel: "direct" })
    .returning({ id: conversations.id });
  const conversationId = convRows[0]!.id;
  await db.insert(conversationParticipants).values([
    { conversationId, userId: buyerId },
    { conversationId, userId: listing.sellerId }
  ]);
  return { data: { id: conversationId, listingId: listing.id, channel: "direct" as const } };
}

export async function listMessages({
  conversationId,
  viewerUserId
}: {
  conversationId: string;
  viewerUserId: string;
}) {
  const dbPrimary = getDb();
  if (!dbPrimary) return { data: [], meta: { source: "no_db" as const } };

  const part = await dbPrimary
    .select({ ok: conversationParticipants.userId })
    .from(conversationParticipants)
    .where(
      and(eq(conversationParticipants.conversationId, conversationId), eq(conversationParticipants.userId, viewerUserId))
    )
    .limit(1);
  if (!part[0]) return { error: "forbidden" as const };

  const db = getDbRead() ?? dbPrimary;
  const rows = await db
    .select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      senderId: messages.senderId
    })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt))
    .limit(100);

  return { data: rows, meta: { source: "db" as const, count: rows.length } };
}

export async function sendMessage({
  conversationId,
  senderId,
  body
}: {
  conversationId: string;
  senderId: string;
  body: string;
}) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const clean = body.trim();
  if (!clean) return { error: "empty_body" as const };

  const part = await db
    .select({ ok: conversationParticipants.userId })
    .from(conversationParticipants)
    .where(and(eq(conversationParticipants.conversationId, conversationId), eq(conversationParticipants.userId, senderId)))
    .limit(1);
  if (!part[0]) return { error: "not_participant" as const };

  const rows = await db
    .insert(messages)
    .values({ conversationId, senderId, body: clean })
    .returning({ id: messages.id, createdAt: messages.createdAt });

  return { data: { id: rows[0]!.id, createdAt: rows[0]!.createdAt } };
}

export type ConversationThreadSummary = {
  id: string;
  channel: ConversationChannel;
  peerLabel: string;
  createdAt: string;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
};

export type ConversationListingGroup = {
  listingId: string;
  listingTitle: string;
  listingSlug: string;
  threadCount: number;
  threads: ConversationThreadSummary[];
};

/** Inbox grouped by listing; each listing lists distinct threads (direct / assured) with other parties labeled. */
export async function listConversationsForUser(userId: string) {
  const db = getDbRead() ?? getDb();
  if (!db) return { data: { groups: [] as ConversationListingGroup[] }, meta: { count: 0, source: "no_db" as const } };

  const convIds = await db
    .select({ conversationId: conversationParticipants.conversationId })
    .from(conversationParticipants)
    .where(eq(conversationParticipants.userId, userId));

  const ids = convIds.map((r) => r.conversationId);
  if (!ids.length) return { data: { groups: [] }, meta: { count: 0, source: "db" as const } };

  const convRows = await db
    .select({
      id: conversations.id,
      listingId: conversations.listingId,
      channel: conversations.channel,
      listingTitle: listings.title,
      listingSlug: listings.slug,
      createdAt: conversations.createdAt
    })
    .from(conversations)
    .innerJoin(listings, eq(listings.id, conversations.listingId))
    .where(inArray(conversations.id, ids))
    .orderBy(desc(conversations.createdAt))
    .limit(50);

  const convIdList = convRows.map((r) => r.id);

  const parts = await db
    .select({
      conversationId: conversationParticipants.conversationId,
      userId: conversationParticipants.userId
    })
    .from(conversationParticipants)
    .where(inArray(conversationParticipants.conversationId, convIdList));

  const othersByConv = new Map<string, string[]>();
  for (const p of parts) {
    if (p.userId === userId) continue;
    const arr = othersByConv.get(p.conversationId) ?? [];
    arr.push(p.userId);
    othersByConv.set(p.conversationId, arr);
  }

  const otherUserIds = [...new Set([...othersByConv.values()].flat())];

  const profileByUserId = new Map<string, string>();
  if (otherUserIds.length) {
    const userRows = await db
      .select({
        id: users.id,
        email: users.email,
        name: userProfiles.name
      })
      .from(users)
      .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
      .where(inArray(users.id, otherUserIds));

    for (const u of userRows) {
      profileByUserId.set(u.id, otherUserDisplay(u.email, u.name));
    }
  }

  const lastByConv = new Map<string, { body: string; createdAt: Date }>();
  const cap = Math.min(500, Math.max(convIdList.length * 25, 50));
  const recentMsgs = await db
    .select({
      conversationId: messages.conversationId,
      body: messages.body,
      createdAt: messages.createdAt
    })
    .from(messages)
    .where(inArray(messages.conversationId, convIdList))
    .orderBy(desc(messages.createdAt))
    .limit(cap);

  for (const m of recentMsgs) {
    if (!lastByConv.has(m.conversationId)) {
      lastByConv.set(m.conversationId, { body: m.body, createdAt: m.createdAt });
    }
  }

  type ThreadAcc = ConversationThreadSummary & {
    listingId: string;
    listingTitle: string;
    listingSlug: string;
    sortKey: number;
  };

  const threads: ThreadAcc[] = convRows.flatMap((row) => {
    const otherIds = othersByConv.get(row.id) ?? [];
    const names = otherIds.map((oid) => profileByUserId.get(oid) ?? "Member");
    const uniqueNames = [...new Set(names)];
    const peerLabel =
      row.channel === "assured"
        ? `Assured · ${uniqueNames.join(" · ")}`
        : uniqueNames.length === 1
          ? `Direct · ${uniqueNames[0]}`
          : uniqueNames.length > 1
            ? `Direct · ${uniqueNames.join(" · ")}`
            : "Direct";

    const last = lastByConv.get(row.id);
    const createdMs = row.createdAt.getTime();
    const lastMs = last ? last.createdAt.getTime() : 0;
    const sortKey = Math.max(createdMs, lastMs);

    const preview = last ? (last.body.length > 120 ? `${last.body.slice(0, 117)}…` : last.body) : null;

    const listingId = row.listingId;
    if (!listingId) return [];

    return [
      {
      id: row.id,
      channel: row.channel as ConversationChannel,
      peerLabel,
      createdAt: row.createdAt.toISOString(),
      lastMessageAt: last ? last.createdAt.toISOString() : null,
      lastMessagePreview: preview,
      listingId,
      listingTitle: row.listingTitle,
      listingSlug: row.listingSlug,
      sortKey
    }
    ];
  });

  threads.sort((a, b) => b.sortKey - a.sortKey);

  const groupMap = new Map<
    string,
    { listingId: string; listingTitle: string; listingSlug: string; threads: ConversationThreadSummary[] }
  >();

  for (const t of threads) {
    let g = groupMap.get(t.listingId);
    if (!g) {
      g = {
        listingId: t.listingId,
        listingTitle: t.listingTitle,
        listingSlug: t.listingSlug,
        threads: []
      };
      groupMap.set(t.listingId, g);
    }
    const { listingId: _l, listingTitle: _lt, listingSlug: _ls, sortKey: _s, ...summary } = t;
    g.threads.push(summary);
  }

  const groups: ConversationListingGroup[] = [...groupMap.values()].map((g) => ({
    ...g,
    threadCount: g.threads.length,
    threads: [...g.threads].sort(
      (a, b) =>
        Math.max(Date.parse(b.lastMessageAt ?? b.createdAt), 0) -
        Math.max(Date.parse(a.lastMessageAt ?? a.createdAt), 0)
    )
  }));

  groups.sort((a, b) => {
    const aMax = Math.max(...a.threads.map((x) => Math.max(Date.parse(x.lastMessageAt ?? x.createdAt), 0)));
    const bMax = Math.max(...b.threads.map((x) => Math.max(Date.parse(x.lastMessageAt ?? x.createdAt), 0)));
    return bMax - aMax;
  });

  return {
    data: { groups },
    meta: { count: threads.length, source: "db" as const }
  };
}
