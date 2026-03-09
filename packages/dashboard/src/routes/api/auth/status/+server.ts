import { json } from "@sveltejs/kit";
import type { RequestEvent } from "@sveltejs/kit";

export async function GET({ cookies }: RequestEvent) {
  const sessionId = cookies.get("session");

  if (!sessionId) {
    return json({ isAuthenticated: false }, { status: 401 });
  }
  return json({ isAuthenticated: true }, { status: 200 });
}
