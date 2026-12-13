import { Router } from "express";
import { createAuthModule } from "../../container/auth.container";
import { createReadingsModule } from "../../container/readings.container";
import { createReportsModule } from "../../container/reports.container";
import { success } from "../../shared/utils/success";

const router = Router();

const authModule = createAuthModule();
const readingsModule = createReadingsModule({
  authMiddleware: authModule.authMiddleware,
});
const reportsModule = createReportsModule({
  authMiddleware: authModule.authMiddleware,
});

router.get("/health", (_req, res) => {
  success(res, { status: "ok" }, 200, "Server is healthy");
});

router.use("/auth", authModule.authRouter);
router.use("/readings", readingsModule.readingRouter);
router.use("/reports", reportsModule.reportRouter);

export default router;
