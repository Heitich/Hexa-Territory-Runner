import { Router, type IRouter } from "express";
import healthRouter from "./health";
import playersRouter from "./players";
import guildsRouter from "./guilds";
import territoriesRouter from "./territories";
import warsRouter from "./wars";
import seasonsRouter from "./seasons";
import marketplaceRouter from "./marketplace";
import achievementsRouter from "./achievements";
import eventsRouter from "./events";
import socialRouter from "./social";
import anticheatRouter from "./anticheat";
import dashboardRouter from "./dashboard";
import rankingsRouter from "./rankings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(playersRouter);
router.use(guildsRouter);
router.use(territoriesRouter);
router.use(warsRouter);
router.use(seasonsRouter);
router.use(marketplaceRouter);
router.use(achievementsRouter);
router.use(eventsRouter);
router.use(socialRouter);
router.use(anticheatRouter);
router.use(dashboardRouter);
router.use(rankingsRouter);

export default router;
