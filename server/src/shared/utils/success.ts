import type { Response } from "express";

export function success<T>(
  res: Response,
  data: T,
  status: number,
  message: string,
) {
  res.status(status).json({ success: true, data, message });
}
