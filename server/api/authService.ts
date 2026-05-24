import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "../db/conn";
import { userProfiles, users, wallets } from "../db/schema";

export async function createUserWithWallet(input: {
  email: string;
  password: string;
  name?: string;
}) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const email = input.email.trim().toLowerCase();
  if (!email || !input.password) return { error: "missing_fields" as const };
  if (input.password.length < 6) return { error: "weak_password" as const };

  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    const rows = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        role: "buyer"
      })
      .returning({ id: users.id, email: users.email });

    const user = rows[0]!;
    await db.insert(wallets).values({ userId: user.id, balancePaise: 0 }).onConflictDoNothing();

    if (input.name?.trim()) {
      await db.insert(userProfiles).values({ userId: user.id, name: input.name.trim() }).onConflictDoNothing();
    }

    return { data: { id: user.id, email: user.email } };
  } catch {
    return { error: "email_taken" as const };
  }
}

export async function verifyLogin(email: string, password: string) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const e = email.trim().toLowerCase();
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash
    })
    .from(users)
    .where(eq(users.email, e))
    .limit(1);

  const user = rows[0];
  if (!user) return { error: "invalid_credentials" as const };

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return { error: "invalid_credentials" as const };

  return { data: { id: user.id, email: user.email } };
}

export async function getUserProfile(userId: string) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      phone: users.phone,
      role: users.role,
      sellerType: users.sellerType,
      sellerVerificationStatus: users.sellerVerificationStatus,
      name: userProfiles.name,
      city: userProfiles.city,
      state: userProfiles.state,
      avatarUrl: userProfiles.avatarUrl
    })
    .from(users)
    .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);

  const u = rows[0];
  if (!u) return { error: "not_found" as const };
  return { data: u };
}

export async function updateUserProfile(
  userId: string,
  input: {
    name?: string | null;
    city?: string | null;
    state?: string | null;
    avatarUrl?: string | null;
    phone?: string | null;
  }
) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const phone =
    input.phone === undefined ? undefined : input.phone?.trim() ? input.phone.trim().slice(0, 32) : null;

  if (phone !== undefined) {
    await db.update(users).set({ phone }).where(eq(users.id, userId));
  }

  const name = input.name === undefined ? undefined : input.name?.trim() || null;
  const city = input.city === undefined ? undefined : input.city?.trim() || null;
  const state = input.state === undefined ? undefined : input.state?.trim() || null;
  const avatarUrl =
    input.avatarUrl === undefined ? undefined : input.avatarUrl?.trim().slice(0, 2000) || null;

  const hasProfilePatch =
    name !== undefined || city !== undefined || state !== undefined || avatarUrl !== undefined;

  if (hasProfilePatch) {
    const cur = await db
      .select({
        name: userProfiles.name,
        city: userProfiles.city,
        state: userProfiles.state,
        avatarUrl: userProfiles.avatarUrl
      })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    const merged = {
      name: name !== undefined ? name : cur[0]?.name ?? null,
      city: city !== undefined ? city : cur[0]?.city ?? null,
      state: state !== undefined ? state : cur[0]?.state ?? null,
      avatarUrl: avatarUrl !== undefined ? avatarUrl : cur[0]?.avatarUrl ?? null
    };

    if (cur[0]) {
      await db.update(userProfiles).set(merged).where(eq(userProfiles.userId, userId));
    } else {
      await db.insert(userProfiles).values({ userId, ...merged });
    }
  }

  return getUserProfile(userId);
}

export async function getWallet(userId: string) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const rows = await db
    .select({ balancePaise: wallets.balancePaise })
    .from(wallets)
    .where(eq(wallets.userId, userId))
    .limit(1);

  const bal = rows[0]?.balancePaise ?? 0;
  return { data: { balancePaise: bal } };
}
