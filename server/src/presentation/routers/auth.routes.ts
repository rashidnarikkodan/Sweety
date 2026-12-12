import { Router, type RequestHandler } from "express";
import type { AuthController } from "../controllers/auth.controller";
import { validateBody } from "../middlewares/validate.middleware";
import { loginSchema, registerSchema } from "../validators/auth.validator";

/**
 * Creates the authentication router with injected controller and middlewares.
 */
export function createAuthRouter(
  authController: AuthController,
  authMiddleware: RequestHandler,
  authRateLimiter: RequestHandler,
): Router {
  const router = Router();

  router.post(
    "/register",
    authRateLimiter,
    validateBody(registerSchema),
    authController.register,
  );
  router.post(
    "/login",
    authRateLimiter,
    validateBody(loginSchema),
    authController.login,
  );
  router.post("/refresh", authRateLimiter, authController.refresh);
  router.post("/logout", authController.logout);
  router.get("/me", authMiddleware, authController.me);

  return router;
}
