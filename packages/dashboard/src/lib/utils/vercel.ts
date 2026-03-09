import {
  PUBLIC_VERCEL_BRANCH_URL,
  PUBLIC_VERCEL_ENV,
} from "$env/static/public";

export const isVercelPRPreview =
  PUBLIC_VERCEL_ENV === "preview" &&
  !PUBLIC_VERCEL_BRANCH_URL?.includes("-git-main-");
