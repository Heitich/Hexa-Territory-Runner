import { Router } from "express";
import { db } from "../lib/db";
import { achievementsTable } from "@workspace/db";

const router = Router();

router.get("/achievements", async (req, res) => {
  const { category } = req.query;
  let achievements = await db.select().from(achievementsTable);
  if (category) achievements = achievements.filter(a => a.category === category);
  res.json(achievements);
});

export default router;
