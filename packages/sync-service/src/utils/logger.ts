import pino from "pino";

const isDev = process.env.NODE_ENV !== "production";

const baseLoggerOptions = {
  level: process.env.LOG_LEVEL || "info",
  serializers: {
    err: pino.stdSerializers.err,
    error: pino.stdSerializers.err,
  },
};

const devLoggerOptions = {
  ...baseLoggerOptions,
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
      singleLine: false,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    },
  },
};

const prodLoggerOptions = {
  ...baseLoggerOptions,
};

export const logger = pino(isDev ? devLoggerOptions : prodLoggerOptions);

export function logError(
  message: string,
  error: Error | unknown,
  additionalInfo: object = {},
) {
  logger.error({
    err: error,
    ...additionalInfo,
    message,
  });
}
