import { Router } from "express";
import { db } from "../lib/db";
import { feedPostsTable, notificationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

// Aliases: /social/feed (used by generated hooks)
router.get("/social/feed", async (req, res) => {
  const { playerId, guildId, type, limit } = req.query;
  let posts = await db.select().from(feedPostsTable).orderBy(desc(feedPostsTable.createdAt)).limit(Number(limit) || 30);
  if (playerId) posts = posts.filter(p => p.playerId === Number(playerId));
  if (type) posts = posts.filter(p => p.type === type);
  res.json(posts);
});

router.post("/social/feed", async (req, res) => {
  const { playerId, playerName, playerAvatarUrl, guildName, type, content, hexId, metadata } = req.body;
  const [post] = await db.insert(feedPostsTable).values({ playerId, playerName, playerAvatarUrl, guildName, type, content, hexId, metadata }).returning();
  res.status(201).json(post);
});

router.post("/social/feed/:id/like", async (req, res) => {
  const id = parseInt(req.params.id);
  const [post] = await db.select().from(feedPostsTable).where(eq(feedPostsTable.id, id)).limit(1);
  if (!post) return res.status(404).json({ error: "Post not found" });
  await db.update(feedPostsTable).set({ likes: post.likes + 1 }).where(eq(feedPostsTable.id, id));
  return res.json({ success: true });
});

router.get("/feed", async (req, res) => {
  const { playerId, guildId, type, limit } = req.query;
  let posts = await db.select().from(feedPostsTable).orderBy(desc(feedPostsTable.createdAt)).limit(Number(limit) || 30);
  if (playerId) posts = posts.filter(p => p.playerId === Number(playerId));
  if (type) posts = posts.filter(p => p.type === type);
  res.json(posts);
});

router.post("/feed", async (req, res) => {
  const { playerId, playerName, playerAvatarUrl, guildName, type, content, hexId, metadata } = req.body;
  const [post] = await db.insert(feedPostsTable).values({ playerId, playerName, playerAvatarUrl, guildName, type, content, hexId, metadata }).returning();
  res.status(201).json(post);
});

router.post("/feed/:id/like", async (req, res) => {
  const id = parseInt(req.params.id);
  const [post] = await db.select().from(feedPostsTable).where(eq(feedPostsTable.id, id)).limit(1);
  if (!post) return res.status(404).json({ error: "Post not found" });
  await db.update(feedPostsTable).set({ likes: post.likes + 1 }).where(eq(feedPostsTable.id, id));
  return res.json({ success: true });
});

router.get("/notifications", async (req, res) => {
  const { playerId, unreadOnly } = req.query;
  if (!playerId) return res.status(400).json({ error: "playerId required" });
  let notifs = await db.select().from(notificationsTable)
    .where(eq(notificationsTable.playerId, Number(playerId)))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);
  if (unreadOnly === "true") notifs = notifs.filter(n => n.isRead === 0);
  return res.json(notifs);
});

router.post("/notifications/read", async (req, res) => {
  const { playerId, notificationId } = req.body;
  if (notificationId) {
    await db.update(notificationsTable).set({ isRead: 1 }).where(eq(notificationsTable.id, notificationId));
  } else {
    await db.update(notificationsTable).set({ isRead: 1 }).where(eq(notificationsTable.playerId, playerId));
  }
  res.json({ success: true });
});

// Alias: /notifications/:playerId/read (used by generated hooks)
router.post("/notifications/:playerId/read", async (req, res) => {
  const playerId = parseInt(req.params.playerId);
  const { notificationId } = req.body;
  if (notificationId) {
    await db.update(notificationsTable).set({ isRead: 1 }).where(eq(notificationsTable.id, notificationId));
  } else {
    await db.update(notificationsTable).set({ isRead: 1 }).where(eq(notificationsTable.playerId, playerId));
  }
  res.json({ success: true });
});

export default router;
