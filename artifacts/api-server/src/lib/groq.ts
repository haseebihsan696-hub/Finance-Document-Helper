import Groq from "groq-sdk";
import * as fs from "fs";
import * as path from "path";
import { logger } from "./logger";

if (!process.env.GROQ_API_KEY) {
  throw new Error("GROQ_API_KEY must be set.");
}

export const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export interface ExtractedFields {
  documentType: string;
  vendorName: string | null;
  totalAmount: string | null;
  billingDate: string | null;
  taxAmount: string | null;
  subtotal: string | null;
  lineItems: string[] | null;
  rawExtraction: string;
}

export async function extractFinancialDocument(imagePath: string): Promise<ExtractedFields> {
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = imageBuffer.toString("base64");
  const ext = path.extname(imagePath).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/png";

  const response = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${base64Image}`,
            },
          },
          {
            type: "text",
            text: `You are a financial document analyzer. Carefully examine this financial document (credit card statement, invoice, receipt, or expense report) and extract the following information in JSON format.

Return ONLY valid JSON with these exact fields:
{
  "documentType": "invoice" | "receipt" | "statement" | "expense_report" | "other",
  "vendorName": string or null,
  "totalAmount": string (formatted like "$123.45") or null,
  "billingDate": string (formatted like "2024-01-15") or null,
  "taxAmount": string (formatted like "$12.34") or null,
  "subtotal": string (formatted like "$111.11") or null,
  "lineItems": array of strings describing each line item with amount, or null if not visible,
  "summary": string explaining what this document is and what the main charge/transaction is about
}

Be precise and extract exactly what you see. For amounts, include the currency symbol. For dates, use YYYY-MM-DD format.`,
          },
        ],
      },
    ],
    max_tokens: 1024,
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  logger.info({ content }, "Groq extraction response");

  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    return {
      documentType: parsed.documentType ?? "other",
      vendorName: parsed.vendorName ?? null,
      totalAmount: parsed.totalAmount ?? null,
      billingDate: parsed.billingDate ?? null,
      taxAmount: parsed.taxAmount ?? null,
      subtotal: parsed.subtotal ?? null,
      lineItems: Array.isArray(parsed.lineItems) ? parsed.lineItems : null,
      rawExtraction: parsed.summary ?? content,
    };
  } catch (err) {
    logger.error({ err }, "Failed to parse Groq extraction response");
    return {
      documentType: "other",
      vendorName: null,
      totalAmount: null,
      billingDate: null,
      taxAmount: null,
      subtotal: null,
      lineItems: null,
      rawExtraction: content,
    };
  }
}

export async function answerFinancialQuestion(
  question: string,
  document: {
    documentType: string;
    vendorName: string | null;
    totalAmount: string | null;
    billingDate: string | null;
    taxAmount: string | null;
    subtotal: string | null;
    lineItems: string | null;
    rawExtraction: string | null;
  },
  history: Array<{ role: "user" | "assistant"; content: string }>,
  imagePath: string | null
): Promise<AsyncIterable<string>> {
  const contextSummary = `
Financial Document Context:
- Type: ${document.documentType}
- Vendor: ${document.vendorName ?? "Unknown"}
- Total Amount: ${document.totalAmount ?? "Unknown"}
- Billing Date: ${document.billingDate ?? "Unknown"}
- Tax: ${document.taxAmount ?? "Unknown"}
- Subtotal: ${document.subtotal ?? "Unknown"}
- Line Items: ${document.lineItems ?? "Not extracted"}
- Document Summary: ${document.rawExtraction ?? "No summary available"}
`.trim();

  const messages: Groq.Chat.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: `You are an expert financial document assistant. You help finance and operations teams understand charges, invoices, receipts, and expense reports. You have access to the extracted data from the document. Be concise, precise, and helpful. If asked about a specific charge, explain clearly what it is, why it may have been incurred, and any relevant context.`,
    },
    {
      role: "user",
      content: contextSummary,
    },
    {
      role: "assistant",
      content: "I have analyzed this financial document and I'm ready to answer your questions about it.",
    },
    ...history.map((m) => ({ role: m.role, content: m.content } as Groq.Chat.ChatCompletionMessageParam)),
  ];

  if (imagePath && fs.existsSync(imagePath)) {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString("base64");
    const ext = path.extname(imagePath).toLowerCase();
    const mimeType = ext === ".png" ? "image/png" : "image/jpeg";
    messages.push({
      role: "user",
      content: [
        {
          type: "image_url",
          image_url: { url: `data:${mimeType};base64,${base64Image}` },
        },
        { type: "text", text: question },
      ],
    });
  } else {
    messages.push({ role: "user", content: question });
  }

  const stream = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages,
    max_tokens: 1024,
    stream: true,
  });

  async function* tokenStream() {
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) yield content;
    }
  }

  return tokenStream();
}
