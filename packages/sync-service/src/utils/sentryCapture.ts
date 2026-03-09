import * as Sentry from "@sentry/bun";

export const sentryCapture = async (error: Error | unknown) => {
  Sentry.captureException(error);
};
