import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import runsRouter from "./runs";
import hexagonsRouter from "./hexagons";
import goalsRouter from "./goals";
import rankingsRouter from "./rankings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(profileRouter);
router.use(runsRouter);
router.use(hexagonsRouter);
router.use(goalsRouter);
router.use(rankingsRouter);

export default router;
