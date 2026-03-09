import { type Handle, redirect } from "@sveltejs/kit";

import { TokenBucket } from "$lib/server/ratelimit";
import { getUser } from "$lib/server/session";
import { sequence } from "@sveltejs/kit/hooks";

const publicRoutes = [
  "/signin",
  "/login",
  "/signin/google",
  "/auth/login",
  "/auth/callback",
  "/auth/callback/google",
  "/api/auth/callback/google",
  "/api/auth/callback/credentials",
  "/api/auth/callback",
  "/api/auth/signin",
  "/api/auth/signout",
  "/api/auth/status",
];

const bucket = new TokenBucket<string>(100, 1);

const rateLimitHandle: Handle = async ({ event, resolve }) => {
  // Note: Assumes X-Forwarded-For will always be defined.
  const clientIP = event.request.headers.get("X-Forwarded-For");
  if (clientIP === null) {
    return resolve(event);
  }
  let cost: number;
  if (event.request.method === "GET" || event.request.method === "OPTIONS") {
    cost = 1;
  } else {
    cost = 3;
  }
  if (!bucket.consume(clientIP, cost)) {
    return new Response("Too many requests", {
      status: 429,
    });
  }
  return resolve(event);
};

const authorizeHandler: Handle = async ({ event, resolve }) => {
  const isPublicRoute = publicRoutes.some(
    (route) =>
      event.url.pathname === route ||
      event.url.pathname.startsWith(`${route}/`),
  );
  const sessionUser = getUser(event);

  if (sessionUser === null) {
    event.locals.session = null;

    if (!isPublicRoute) {
      // return 401 for API requests
      if (event.url.pathname.startsWith("/api")) {
        return new Response("Unauthorized", {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw redirect(302, "/login");
    }
    return resolve(event);
  }

  event.locals.session = sessionUser;

  return resolve(event);
};

export const handle = sequence(rateLimitHandle, authorizeHandler);
