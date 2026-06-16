import { Router, type IRouter } from "express";
import { db, documentsTable, messagesTable } from "@workspace/db";
import { sql, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/analytics/summary", async (req, res): Promise<void> => {
  const [docCount] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(documentsTable);

  const [msgCount] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(messagesTable)
    .where(sql`role = 'user'`);

  const typeCounts = await db
    .select({
      documentType: documentsTable.documentType,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(documentsTable)
    .groupBy(documentsTable.documentType);

  const documentsByType: Record<string, number> = {};
  for (const row of typeCounts) {
    documentsByType[row.documentType] = row.count;
  }

  const [recentCount] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(documentsTable)
    .where(sql`created_at > now() - interval '7 days'`);

  res.json({
    totalDocuments: docCount?.count ?? 0,
    totalQuestions: msgCount?.count ?? 0,
    documentsByType,
    recentUploads: recentCount?.count ?? 0,
  });
});

router.get("/analytics/recent", async (req, res): Promise<void> => {
  const recentDocs = await db
    .select()
    .from(documentsTable)
    .orderBy(desc(documentsTable.createdAt))
    .limit(20);

  const recentMsgs = await db
    .select()
    .from(messagesTable)
    .where(sql`role = 'user'`)
    .orderBy(desc(messagesTable.createdAt))
    .limit(20);

  const items = [
    ...recentDocs.map((d) => ({
      id: d.id,
      type: "upload" as const,
      description: `Uploaded ${d.originalName}${d.vendorName ? ` from ${d.vendorName}` : ""}`,
      documentId: d.id,
      createdAt: d.createdAt.toISOString(),
    })),
    ...recentMsgs.map((m) => ({
      id: m.id + 100000,
      type: "question" as const,
      description: m.content.length > 80 ? m.content.slice(0, 80) + "..." : m.content,
      documentId: m.documentId,
      createdAt: m.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20);

  res.json(items);
});

export default router;
