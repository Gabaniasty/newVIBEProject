import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import meRouter from "./me.js";
import threadsRouter from "./threads.js";
import boostsRouter from "./boosts.js";
import crewsRouter from "./crews.js";
import missionsRouter from "./missions.js";
import leaderboardRouter from "./leaderboard.js";
import storeRouter from "./store.js";
import eventsRouter from "./events.js";
import usersRouter from "./users.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(meRouter);
router.use(threadsRouter);
router.use(boostsRouter);
router.use(crewsRouter);
router.use(missionsRouter);
router.use(leaderboardRouter);
router.use(storeRouter);
router.use(eventsRouter);
router.use(usersRouter);

export default router;
