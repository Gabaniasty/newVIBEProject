import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import meRouter from "./me.js";
import threadsRouter from "./threads.js";
import boostsRouter from "./boosts.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(meRouter);
router.use(threadsRouter);
router.use(boostsRouter);

export default router;
