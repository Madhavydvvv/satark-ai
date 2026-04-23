import { Router, type IRouter } from "express";
import healthRouter from "./health";
import examplesRouter from "./examples";

const router: IRouter = Router();

router.use(healthRouter);
router.use(examplesRouter);

export default router;
