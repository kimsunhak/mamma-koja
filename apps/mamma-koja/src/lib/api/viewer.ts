import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { appOrigin } from "@/lib/server-config";
import { getRepositories } from "./database-client";
import type { Viewer } from "./user-types";
import { SESSION_MS } from "./users";

const COOKIE_NAME = "session";

/** 로그인하지 않았으면 null */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const { users } = await getRepositories();
  return users.findBySession(token, Date.now());
});

/** 로그인하지 않았으면 로그인 화면으로 보낸다. */
export async function requireViewer(): Promise<Viewer> {
  return (await getViewer()) ?? redirect("/login");
}

export async function signIn(userId: number): Promise<void> {
  const { users } = await getRepositories();
  const token = await users.startSession(userId, Date.now());
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: appOrigin().startsWith("https:"),
    sameSite: "lax",
    maxAge: SESSION_MS / 1000
  });
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await (await getRepositories()).users.endSession(token);
  store.delete(COOKIE_NAME);
}
