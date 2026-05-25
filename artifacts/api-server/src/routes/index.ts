import { Router, type IRouter } from "express";
import healthRouter from "./health";
import virusesRouter from "./viruses";
import predictionsRouter from "./predictions";
import monitoringRouter from "./monitoring";
import analyticsRouter from "./analytics";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(virusesRouter);
router.use(predictionsRouter);
router.use(monitoringRouter);
router.use(analyticsRouter);
router.use(aiRouter);

export default router;
