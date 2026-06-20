import { Router } from "express";
import { db, goalsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();
const USER_ID = 1;

function formatGoal(g: typeof goalsTable.$inferSelect) {
  return {
    id: g.id,
    user_id: g.userId,
    type: g.type,
    period: g.period,
    target_value: g.targetValue,
    current_value: g.currentValue,
    unit: g.unit,
    title: g.title,
    status: g.status,
    deadline: g.deadline ? g.deadline.toISOString() : null,
    created_at: g.createdAt.toISOString(),
  };
}

router.get("/goals", async (req, res) => {
  try {
    const goals = await db
      .select()
      .from(goalsTable)
      .where(eq(goalsTable.userId, USER_ID));

    return res.json(goals.map(formatGoal));
  } catch (err) {
    req.log.error({ err }, "listGoals failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/goals", async (req, res) => {
  try {
    const { type, period, target_value, unit, title, deadline } = req.body;

    const inserted = await db
      .insert(goalsTable)
      .values({
        userId: USER_ID,
        type,
        period,
        targetValue: target_value,
        unit,
        title,
        deadline: deadline ? new Date(deadline) : null,
        status: "active",
        currentValue: 0,
      })
      .returning();

    return res.status(201).json(formatGoal(inserted[0]));
  } catch (err) {
    req.log.error({ err }, "createGoal failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/goals/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { current_value, status, target_value } = req.body;

    const updateData: Record<string, unknown> = {};
    if (current_value !== undefined) updateData.currentValue = current_value;
    if (status !== undefined) updateData.status = status;
    if (target_value !== undefined) updateData.targetValue = target_value;

    const updated = await db
      .update(goalsTable)
      .set(updateData)
      .where(and(eq(goalsTable.id, id), eq(goalsTable.userId, USER_ID)))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: "Goal not found" });
    return res.json(formatGoal(updated[0]));
  } catch (err) {
    req.log.error({ err }, "updateGoal failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/goals/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(goalsTable).where(and(eq(goalsTable.id, id), eq(goalsTable.userId, USER_ID)));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteGoal failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
