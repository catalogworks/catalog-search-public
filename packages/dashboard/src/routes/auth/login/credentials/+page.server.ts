import {
  type Session,
  setUser,
  validateAdminPassword,
} from "$lib/server/session";
import { isVercelPRPreview } from "$lib/utils/vercel";
import { type Actions, type RequestEvent, fail, redirect } from "@sveltejs/kit";

export const load = async (event: RequestEvent) => {
  if (event.locals.session !== null) {
    return redirect(302, "/");
  }
  return {
    session: event.locals.session,
  };
};

const action = async (event: RequestEvent) => {
  if (!isVercelPRPreview) {
    return new Response(
      "This is only available in vercel preview deployments",
      {
        status: 403,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  }
  const formData = await event.request.formData();
  const password = formData.get("password")?.toString() ?? null;

  if (password === null) {
    return new Response("Please provide a password", {
      status: 400,
    });
  }

  const isValid = validateAdminPassword(password);

  if (!isValid) {
    return fail(401);
  }

  const newSession: Session = {
    email: "admin-dev@catalog.works",
    name: "Admin",
    admin: true,
  };

  setUser(event, newSession);

  return redirect(302, "/");
};

export const actions: Actions = {
  default: action,
};
