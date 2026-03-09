import { AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET } from "$env/static/private";
import { PUBLIC_VERCEL_URL } from "$env/static/public";
import { Google } from "arctic";

export const google = new Google(
  AUTH_GOOGLE_ID,
  AUTH_GOOGLE_SECRET,
  `${PUBLIC_VERCEL_URL ? `https://${PUBLIC_VERCEL_URL}` : "http://localhost:5173"}/auth/callback/google`,
);
