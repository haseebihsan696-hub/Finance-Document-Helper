import { Router, type IRouter } from "express";
import multer from "multer";
import * as path from "path";
import * as fs from "fs";
import { db, documentsTable, messagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  GetDocumentParams,
  DeleteDocumentParams,
  ListConversationsParams,
  AskQuestionParams,
  AskQuestionBody,
} from "@workspace/api-zod";
import { extractFinancialDocument, answerFinancialQuestion } from "../lib/groq";
import { logger } from "../lib/logger";

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files and PDFs are allowed"));
    }
  },
});

const router: IRouter = Router();

router.get("/documents", async (req, res): Promise<void> => {
  const docs = await db.select().from(documentsTable).orderBy(desc(documentsTable.createdAt));
  res.json(docs);
});

router.post("/documents", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  const [doc] = await db
    .insert(documentsTable)
    .values({
      filename: req.file.filename,
      originalName: req.file.originalname,
      documentType: req.body.documentType ?? "other",
      status: "pending",
      imageUrl: `/api/documents/file/${req.file.filename}`,
    })
    .returning();

  res.status(201).json(doc);

  // Async extraction — don't await
  (async () => {
    try {
      const extracted = await extractFinancialDocument(req.file!.path);
      await db
        .update(documentsTable)
        .set({
          status: "analyzed",
          documentType: extracted.documentType,
          vendorName: extracted.vendorName,
          totalAmount: extracted.totalAmount,
          billingDate: extracted.billingDate,
          taxAmount: extracted.taxAmount,
          subtotal: extracted.subtotal,
          lineItems: extracted.lineItems ? JSON.stringify(extracted.lineItems) : null,
          rawExtraction: extracted.rawExtraction,
        })
        .where(eq(documentsTable.id, doc.id));
    } catch (err) {
      logger.error({ err, docId: doc.id }, "Failed to extract document");
      await db
        .update(documentsTable)
        .set({ status: "error" })
        .where(eq(documentsTable.id, doc.id));
    }
  })();
});

router.get("/documents/file/:filename", (req, res): void => {
  const filename = req.params.filename;
  if (typeof filename !== "string" || !/^[\w\-\.]+$/.test(filename)) {
    res.status(400).json({ error: "Invalid filename" });
    return;
  }
  const filePath = path.join(uploadsDir, filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.sendFile(filePath);
});

router.get("/documents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetDocumentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [doc] = await db
    .select()
    .from(documentsTable)
    .where(eq(documentsTable.id, params.data.id));
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.json(doc);
});

router.delete("/documents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteDocumentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [doc] = await db
    .delete(documentsTable)
    .where(eq(documentsTable.id, params.data.id))
    .returning();
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  // Delete uploaded file
  try {
    const filePath = path.join(uploadsDir, doc.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    logger.warn({ err }, "Could not delete uploaded file");
  }
  res.sendStatus(204);
});

router.get("/documents/:id/conversations", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ListConversationsParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.documentId, params.data.id))
    .orderBy(messagesTable.createdAt);
  res.json(msgs);
});

router.post("/documents/:id/ask", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AskQuestionParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = AskQuestionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [doc] = await db
    .select()
    .from(documentsTable)
    .where(eq(documentsTable.id, params.data.id));
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }

  const history = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.documentId, params.data.id))
    .orderBy(messagesTable.createdAt);

  // Save user message
  await db.insert(messagesTable).values({
    documentId: params.data.id,
    role: "user",
    content: body.data.question,
  });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullAnswer = "";
  try {
    const imagePath = doc.filename ? path.join(uploadsDir, doc.filename) : null;
    const stream = await answerFinancialQuestion(
      body.data.question,
      {
        documentType: doc.documentType,
        vendorName: doc.vendorName,
        totalAmount: doc.totalAmount,
        billingDate: doc.billingDate,
        taxAmount: doc.taxAmount,
        subtotal: doc.subtotal,
        lineItems: doc.lineItems,
        rawExtraction: doc.rawExtraction,
      },
      history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
      imagePath
    );

    for await (const token of stream) {
      fullAnswer += token;
      res.write(`data: ${JSON.stringify({ content: token })}\n\n`);
    }

    // Save assistant message
    await db.insert(messagesTable).values({
      documentId: params.data.id,
      role: "assistant",
      content: fullAnswer,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    logger.error({ err }, "Error streaming answer");
    res.write(`data: ${JSON.stringify({ error: "Failed to generate answer" })}\n\n`);
    res.end();
  }
});

export default router;
