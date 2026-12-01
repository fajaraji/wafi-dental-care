import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { adminUsers, loginAttempts } from "@/lib/db/schema";
import crypto from "crypto";

const MAX_ATTEMPTS = 5;
const LOCK_MS = 60 * 1000; // 1 minute

async function isLocked(email: string): Promise<boolean> {
  const rows = await getDb()
    .select()
    .from(loginAttempts)
    .where(eq(loginAttempts.email, email))
    .limit(1);
  const rec = rows[0];
  if (!rec || !rec.lockedUntil) return false;
  if (rec.lockedUntil.getTime() > Date.now()) return true;
  await getDb().delete(loginAttempts).where(eq(loginAttempts.email, email));
  return false;
}

async function recordFailure(email: string) {
  const rows = await getDb()
    .select()
    .from(loginAttempts)
    .where(eq(loginAttempts.email, email))
    .limit(1);
  const rec = rows[0];
  const count = (rec?.count ?? 0) + 1;
  if (count >= MAX_ATTEMPTS) {
    await getDb()
      .insert(loginAttempts)
      .values({ email, count: 0, lockedUntil: new Date(Date.now() + LOCK_MS) })
      .onConflictDoUpdate({
        target: loginAttempts.email,
        set: { count: 0, lockedUntil: new Date(Date.now() + LOCK_MS) },
      });
  } else {
    await getDb()
      .insert(loginAttempts)
      .values({ email, count, lockedUntil: null })
      .onConflictDoUpdate({
        target: loginAttempts.email,
        set: { count, lockedUntil: null },
      });
  }
}

async function clearAttempts(email: string) {
  await getDb().delete(loginAttempts).where(eq(loginAttempts.email, email));
}

async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split(":");
  const [iterations, salt, hash] =
    parts.length === 2 ? ["1000", ...parts] : parts;
  if (
    !["1000", "100000"].includes(iterations) ||
    !/^[0-9a-f]{128}$/i.test(hash)
  )
    return false;
  const utf8 = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    utf8.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-512",
      salt: utf8.encode(salt),
      iterations: Number(iterations),
    },
    key,
    512,
  );
  return crypto.timingSafeEqual(Buffer.from(bits), Buffer.from(hash, "hex"));
}

const authSecret = process.env.AUTH_SECRET;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = String(credentials.email).trim().toLowerCase();
        if (await isLocked(email)) {
          throw new Error("Terlalu banyak percobaan. Coba lagi dalam 1 menit.");
        }

        const users = await getDb()
          .select()
          .from(adminUsers)
          .where(eq(adminUsers.email, email))
          .limit(1);

        const user = users[0];
        if (!user || !user.isActive) {
          await recordFailure(email);
          return null;
        }

        const valid = await verifyPassword(
          credentials.password as string,
          user.passwordHash,
        );

        if (!valid) {
          await recordFailure(email);
          return null;
        }

        await clearAttempts(email);

        return {
          id: String(user.id),
          email: user.email,
          name: user.name,
          role: user.role || "admin",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
  secret: authSecret,
});
