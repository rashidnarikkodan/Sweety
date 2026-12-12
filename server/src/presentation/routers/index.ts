import { Router } from "express";
import { success } from "../../shared/utils/success";

export interface ApiRouterDependencies {
    authRouter: Router;
}

/**
 * Creates the top-level /api router from injected feature routers.
 */
export function createApiRouter({ authRouter }: ApiRouterDependencies): Router {
    const router = Router();

    router.get("/health", (_req, res) => {
        success(res, { status: "ok" }, 200, "Server is healthy");
    });

    router.use("/auth", authRouter);

    return router;
}
