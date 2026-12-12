import cors from "cors";
import { env } from "./env";

export function configCors() {
  return cors({
    origin: env.CLIENT_URL,
    credentials: true,
  });
}
