import { PUBLIC_ADMIN_PASSWORD } from "$env/static/public";

import type { RequestEvent } from "@sveltejs/kit";

const ALLOWED_DOMAIN = "catalog.works";
const ADMIN_PASSWORD = PUBLIC_ADMIN_PASSWORD;

export interface Session {
  email: string;
  name: string;
  picture?: string;
  admin?: boolean;
}

export function getUser(event: RequestEvent): Session | null {
  try {
    const sessionJson = event.cookies.get("session");
    if (!sessionJson) return null;

    return JSON.parse(atob(sessionJson));
  } catch (e) {
    return null;
  }
}

export function setUser(event: RequestEvent, user: Session): void {
  const sessionJson = btoa(JSON.stringify(user));
  event.cookies.set("session", sessionJson, {
    httpOnly: true,
    path: "/",
    secure: import.meta.env.PROD,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 15, // 15 days
  });
}

export const clearUser = (event: RequestEvent): void => {
  event.cookies.set("session", "", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
};

export function validateGoogleDomain(email: string): boolean {
  const domain = email.split("@")[1];
  return domain === ALLOWED_DOMAIN;
}

export function validateAdminPassword(password: string): boolean {
  return password === ADMIN_PASSWORD;
}
