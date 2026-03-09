import { google } from "$lib/server/oauth";
import {
  type Session,
  getUser,
  setUser,
  validateGoogleDomain,
} from "$lib/server/session";
import { decodeIdToken } from "arctic";

import { ObjectParser } from "$lib/utils/objectParser";
import type { RequestEvent } from "@sveltejs/kit";
import type { OAuth2Tokens } from "arctic";

export const GET = async (event: RequestEvent): Promise<Response> => {
  const storedState = event.cookies.get("google_oauth_state") ?? null;
  const codeVerifier = event.cookies.get("google_oauth_code_verifier") ?? null;
  const code = event.url.searchParams.get("code");
  const state = event.url.searchParams.get("state");

  if (
    storedState === null ||
    codeVerifier === null ||
    code === null ||
    state === null
  ) {
    return new Response("Please restart the authentication process", {
      status: 400,
    });
  }

  if (storedState !== state) {
    return new Response("Please restart the authentication process", {
      status: 400,
    });
  }

  let tokens: OAuth2Tokens;
  try {
    tokens = await google.validateAuthorizationCode(code, codeVerifier);
  } catch (e) {
    return new Response("Please restart the authentication process", {
      status: 400,
    });
  }

  const claims = decodeIdToken(tokens.idToken());
  const claimsParser = new ObjectParser(claims);

  const googleId = claimsParser.getString("sub");
  const name = claimsParser.getString("name");
  const email = claimsParser.getString("email");
  const picture = claimsParser.getString("picture");

  if (!googleId || !email) {
    return new Response("Please restart the authentication process", {
      status: 400,
    });
  }

  if (!validateGoogleDomain(email)) {
    return new Response("Please restart the authentication process", {
      status: 400,
    });
  }

  // create session
  const sessionData: Session = {
    email,
    name,
    picture,
  };

  setUser(event, sessionData);

  return new Response(null, {
    status: 302,
    headers: {
      Location: "/",
    },
  });
};
