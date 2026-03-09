import figlet from "figlet";
import { version } from "./version";

export const startupMessage = () => {
  const hostname = process.env.HOSTNAME || "localhost";
  const port = process.env.PORT || 80;

  console.log(
    figlet.textSync("catalog-search-sync-service", {
      font: "3D-ASCII",
      horizontalLayout: "default",
      verticalLayout: "default",
      width: 80,
      whitespaceBreak: true,
    }),
  );
  console.log(
    `
          (ง ๏︵๏)ง catalog-search sync service  [version: ${version}]:  ${hostname}:${
            port
          }
          current time (local): ${new Date().toLocaleString()}
          current time (UTC): ${new Date().toLocaleString("en-US", {
            timeZone: "UTC",
          })}
          `,
  );
};
