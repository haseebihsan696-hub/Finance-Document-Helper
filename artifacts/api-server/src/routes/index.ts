import { Router, type IRouter } from "express";
import healthRouter from "./health";
import documentsRouter from "./documents";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(documentsRouter);
router.use(analyticsRouter);

export default router;
