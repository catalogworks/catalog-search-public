import { redirect } from "@sveltejs/kit";

import type { RequestEvent } from "@sveltejs/kit";

export async function load({ locals }: RequestEvent) {
  const session = locals.session;
  if (session) {
    throw redirect(303, "/");
  }
}
