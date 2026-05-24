import "dotenv/config";

import express from "express";
import next from "next";
import {
  getUserProfile,
  getWallet,
  createUserWithWallet,
  updateUserProfile,
  verifyLogin
} from "./api/authService";
import { listCategories } from "./api/categories";
import {
  createOrGetConversation,
  listConversationsForUser,
  listMessages,
  sendMessage
} from "./api/chat";
import { createListing } from "./api/createListing";
import { getListingBySlug } from "./api/listing";
import { listListings, listListingsForUser } from "./api/listings";
import {
  adminListBids,
  adminListListings,
  adminListSold,
  adminListUsers,
  adminStats
} from "./api/admin";
import { decideOffer, listOffersByListingSlug, placeOffer } from "./api/offers";
import { clearSessionCookie, getSessionUserId, setSessionCookie, signSessionToken } from "./api/session";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const hostname = process.env.HOSTNAME ?? "0.0.0.0";

const isDev = process.env.NODE_ENV !== "production";
const app = next({ dev: isDev, hostname, port, dir: "./app" });
const handle = app.getRequestHandler();

await app.prepare();

const server = express();

server.disable("x-powered-by");
server.use(express.json({ limit: "2mb" }));

// Health
server.get("/health", (_req, res) => res.json({ ok: true }));

// --- Auth ---
server.post("/api/v1/auth/register", async (req, res) => {
  const { email, password, name } = (req.body ?? {}) as { email?: string; password?: string; name?: string };
  const out = await createUserWithWallet({ email: email ?? "", password: password ?? "", name });
  if ("error" in out) return res.status(400).json(out);
  const token = signSessionToken(out.data.id);
  setSessionCookie(res, token);
  res.json({ data: { id: out.data.id, email: out.data.email } });
});

server.post("/api/v1/auth/login", async (req, res) => {
  const { email, password } = (req.body ?? {}) as { email?: string; password?: string };
  const out = await verifyLogin(email ?? "", password ?? "");
  if ("error" in out) return res.status(401).json(out);
  const token = signSessionToken(out.data.id);
  setSessionCookie(res, token);
  res.json({ data: { id: out.data.id, email: out.data.email } });
});

server.post("/api/v1/auth/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

server.get("/api/v1/me", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await getUserProfile(uid);
  if ("error" in out) return res.status(404).json(out);
  res.json({
    data: {
      id: out.data.id,
      email: out.data.email,
      phone: out.data.phone,
      role: out.data.role,
      sellerType: out.data.sellerType,
      sellerVerificationStatus: out.data.sellerVerificationStatus,
      name: out.data.name,
      city: out.data.city,
      state: out.data.state,
      avatarUrl: out.data.avatarUrl
    }
  });
});

server.patch("/api/v1/me/profile", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const body = (req.body ?? {}) as Record<string, unknown>;
  const out = await updateUserProfile(uid, {
    name: body.name === undefined ? undefined : (body.name as string | null),
    city: body.city === undefined ? undefined : (body.city as string | null),
    state: body.state === undefined ? undefined : (body.state as string | null),
    avatarUrl: body.avatarUrl === undefined ? undefined : (body.avatarUrl as string | null),
    phone: body.phone === undefined ? undefined : (body.phone as string | null)
  });
  if ("error" in out) return res.status(400).json(out);
  res.json({
    data: {
      id: out.data.id,
      email: out.data.email,
      phone: out.data.phone,
      role: out.data.role,
      sellerType: out.data.sellerType,
      sellerVerificationStatus: out.data.sellerVerificationStatus,
      name: out.data.name,
      city: out.data.city,
      state: out.data.state,
      avatarUrl: out.data.avatarUrl
    }
  });
});

server.get("/api/v1/wallet", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await getWallet(uid);
  if ("error" in out) return res.status(400).json(out);
  res.json({ data: out.data });
});

// Admin (role=admin only)
server.get("/api/v1/admin/stats", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await adminStats(uid);
  if ("error" in out) return res.status(out.error === "forbidden" ? 403 : 500).json(out);
  res.json(out);
});
server.get("/api/v1/admin/listings", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await adminListListings(uid);
  if ("error" in out) return res.status(out.error === "forbidden" ? 403 : 500).json(out);
  res.json(out);
});
server.get("/api/v1/admin/users", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await adminListUsers(uid);
  if ("error" in out) return res.status(out.error === "forbidden" ? 403 : 500).json(out);
  res.json(out);
});
server.get("/api/v1/admin/bids", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await adminListBids(uid);
  if ("error" in out) return res.status(out.error === "forbidden" ? 403 : 500).json(out);
  res.json(out);
});
server.get("/api/v1/admin/sold", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await adminListSold(uid);
  if ("error" in out) return res.status(out.error === "forbidden" ? 403 : 500).json(out);
  res.json(out);
});

// Backend API routes (BFF / core)
server.get("/api/v1", (_req, res) => res.json({ name: "Refurbico API", version: "v1" }));
server.get("/api/v1/categories", async (_req, res) => {
  const rows = await listCategories();
  res.json({ data: rows });
});
server.get("/api/v1/listings", async (req, res) => {
  const rows = await listListings(req.query as any);
  res.json(rows);
});
server.get("/api/v1/listings/:slug", async (req, res) => {
  const out = await getListingBySlug({ slug: req.params.slug });
  if ("error" in out) return res.status(404).json(out);
  res.json(out);
});

server.get("/api/v1/me/listings", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await listListingsForUser(uid);
  res.json(out);
});

server.post("/api/v1/listings", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const b = (req.body ?? {}) as Record<string, unknown>;
  const out = await createListing({
    sellerId: uid,
    title: String(b.title ?? ""),
    description: String(b.description ?? ""),
    categorySlug: String(b.categorySlug ?? ""),
    conditionGrade: String(b.conditionGrade ?? "good"),
    price: Number(b.price),
    negotiable: Boolean(b.negotiable),
    city: String(b.city ?? ""),
    state: String(b.state ?? ""),
    pincode: b.pincode != null && b.pincode !== "" ? String(b.pincode) : undefined,
    saleMode: (b.saleMode as "direct" | "assured") ?? "direct",
    warrantyAvailable: Boolean(b.warrantyAvailable),
    invoiceAvailable: Boolean(b.invoiceAvailable),
    accessoriesIncluded: String(b.accessoriesIncluded ?? ""),
    defects: String(b.defects ?? "")
  });
  if ("error" in out) return res.status(400).json(out);
  res.status(201).json(out);
});
server.get("/api/v1/config", (_req, res) => {
  res.json({
    assuredCity: process.env.REFURBICO_ASSURED_CITY ?? "Pune",
    payments: { directChat: true, onPlatform: true }
  });
});

// Chat (logged-in users)
server.get("/api/v1/conversations", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await listConversationsForUser(uid);
  res.json(out);
});

server.post("/api/v1/conversations", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { listingSlug, channel } = (req.body ?? {}) as { listingSlug?: string; channel?: string };
  if (!listingSlug) return res.status(400).json({ error: "missing_fields" });
  const ch = channel === "assured" ? ("assured" as const) : ("direct" as const);
  const out = await createOrGetConversation({ listingSlug, buyerId: uid, channel: ch });
  if ("error" in out) {
    const e = out.error;
    if (e === "listing_not_found") return res.status(404).json(out);
    if (e === "cannot_chat_self") return res.status(400).json(out);
    if (e === "assured_chat_unavailable") return res.status(403).json(out);
    if (e === "concierge_not_configured") return res.status(503).json(out);
    return res.status(400).json(out);
  }
  res.json(out);
});

server.get("/api/v1/conversations/:id/messages", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await listMessages({ conversationId: req.params.id, viewerUserId: uid });
  if ("error" in out) return res.status(403).json(out);
  res.json(out);
});

server.post("/api/v1/conversations/:id/messages", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { body } = (req.body ?? {}) as { body?: string };
  if (!body) return res.status(400).json({ error: "missing_fields" });
  const out = await sendMessage({ conversationId: req.params.id, senderId: uid, body });
  if ("error" in out) return res.status(400).json(out);
  res.json(out);
});

// Offers/Bids (browse public; place/decide require login)
server.get("/api/v1/listings/:slug/offers", async (req, res) => {
  const out = await listOffersByListingSlug({ listingSlug: req.params.slug });
  if ("error" in out) return res.status(404).json(out);
  res.json(out);
});

server.post("/api/v1/listings/:slug/offers", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { amount, note } = (req.body ?? {}) as { amount?: number; note?: string };
  if (amount == null || !Number.isFinite(Number(amount))) return res.status(400).json({ error: "missing_fields" });
  const out = await placeOffer({ listingSlug: req.params.slug, buyerId: uid, amount: Number(amount), note });
  if ("error" in out) {
    const e = out.error;
    if (e === "listing_not_found") return res.status(404).json(out);
    if (e === "bidding_not_available") return res.status(403).json(out);
    if (e === "bidding_closed") return res.status(400).json(out);
    return res.status(400).json(out);
  }
  res.json(out);
});

server.post("/api/v1/offers/:id/decision", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { decision } = (req.body ?? {}) as { decision?: "accept" | "reject" };
  if (!decision) return res.status(400).json({ error: "missing_fields" });
  const out = await decideOffer({ offerId: req.params.id, sellerId: uid, decision });
  if ("error" in out) return res.status(400).json(out);
  res.json(out);
});

// Next.js handles everything else (including app routes and assets).
server.all(/.*/, (req, res) => handle(req, res));

server.listen(port, hostname, () => {
  // eslint-disable-next-line no-console
  console.log(`[refurbico] listening on http://${hostname}:${port} (dev=${isDev})`);
});
