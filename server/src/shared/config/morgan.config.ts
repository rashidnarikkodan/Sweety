import morgan from "morgan";
import { env } from "./env";

export function configMorgan() {
  const format = env.NODE_ENV === "production" ? "combined" : "dev";
  return morgan(format, {
    skip: () => env.NODE_ENV === "test",
  });
}
