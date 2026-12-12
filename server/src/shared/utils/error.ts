import type { Response } from "express";

export function error(
  res: Response,
  status: number = 500,
  message: string = "Internal Server Error",
) {
  res.status(status).json({ success: false, message });
}
