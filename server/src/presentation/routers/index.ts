import { Router } from "express";
import { createAuthModule } from "../../container/auth.container";
import { success } from "../../shared/utils/success";

const router = Router();

router.get("/health", (_req, res) => {
  success(res, { status: "ok" }, 200, "Server is healthy");
});

router.use("/auth", createAuthModule().authRouter);

export default router;
