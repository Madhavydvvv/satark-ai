import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "users.json");

export type User = {
  id: string;
  phone: string;
  email?: string;
  createdAt: number;
  lastLoginAt: number;
};

export type Session = {
  token: string;
  userId: string;
  createdAt: number;
};

type Store = {
  users: User[];
  sessions: Session[];
};

async function load(): Promise<Store> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    return { users: parsed.users ?? [], sessions: parsed.sessions ?? [] };
  } catch {
    return { users: [], sessions: [] };
  }
}

async function save(store: Store): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(store, null, 2), "utf-8");
}

export async function findUserByPhone(phone: string): Promise<User | null> {
  const store = await load();
  return store.users.find((u) => u.phone === phone) ?? null;
}

export async function upsertUserByPhone(phone: string): Promise<User> {
  const store = await load();
  const now = Date.now();
  let user = store.users.find((u) => u.phone === phone);
  if (user) {
    user.lastLoginAt = now;
  } else {
    user = { id: crypto.randomUUID(), phone, createdAt: now, lastLoginAt: now };
    store.users.push(user);
  }
  await save(store);
  return user;
}

export async function createSession(userId: string): Promise<Session> {
  const store = await load();
  const session: Session = {
    token: crypto.randomBytes(32).toString("hex"),
    userId,
    createdAt: Date.now(),
  };
  store.sessions.push(session);
  // prune sessions older than 90 days
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  store.sessions = store.sessions.filter((s) => s.createdAt > cutoff);
  await save(store);
  return session;
}

const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export async function findUserByToken(token: string): Promise<User | null> {
  if (!token) return null;
  const store = await load();
  const session = store.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    store.sessions = store.sessions.filter((s) => s.token !== token);
    await save(store);
    return null;
  }
  return store.users.find((u) => u.id === session.userId) ?? null;
}

export async function deleteSession(token: string): Promise<void> {
  const store = await load();
  store.sessions = store.sessions.filter((s) => s.token !== token);
  await save(store);
}

export async function setUserEmail(userId: string, email: string | null): Promise<User | null> {
  const store = await load();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;
  if (email) user.email = email;
  else delete user.email;
  await save(store);
  return user;
}
