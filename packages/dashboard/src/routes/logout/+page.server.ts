import { clearUser } from "$lib/server/session";
import { fail, redirect } from "@sveltejs/kit";

import type { Actions, RequestEvent } from "@sveltejs/kit";

export const load = async (event: RequestEvent) => {
  if (event.locals.session === null) {
    return redirect(302, "/login");
  }

  return {
    session: event.locals.session,
  };
};

const action = async (event: RequestEvent) => {
  if (event.locals.session === null) {
    return fail(401);
  }

  clearUser(event);
  return redirect(302, "/login");
};

export const actions: Actions = {
  default: action,
};
