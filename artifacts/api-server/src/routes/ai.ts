import { Router, type IRouter } from "express";
import { db, conversationsTable, messagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import OpenAI from "openai";
import {
  ListConversationsResponse,
  ListConversationsQueryParams,
  CreateConversationBody,
  GetConversationMessagesParams,
  GetConversationMessagesResponse,
  SendMessageParams,
  SendMessageBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

router.get("/ai/conversations", async (req, res): Promise<void> => {
  const query = ListConversationsQueryParams.safeParse(req.query);
  let conversations = await db
    .select()
    .from(conversationsTable)
    .orderBy(desc(conversationsTable.createdAt));

  if (query.success && query.data.userId) {
    conversations = conversations.filter(
      (c) => c.userId === query.data.userId || c.userId === null
    );
  }

  res.json(ListConversationsResponse.parse(conversations));
});

router.post("/ai/conversations", async (req, res): Promise<void> => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [conv] = await db.insert(conversationsTable).values(parsed.data).returning();
  res.status(201).json(conv);
});

router.get("/ai/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = GetConversationMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);
  res.json(GetConversationMessagesResponse.parse(messages));
});

router.post("/ai/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = SendMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SendMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  // Save user message
  await db.insert(messagesTable).values({
    conversationId: params.data.id,
    role: "user",
    content: body.data.content,
  });

  // Get conversation history
  const history = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  const openai = getOpenAIClient();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  if (!openai) {
    // Fallback response when no API key configured
    const fallback =
      "I'm the EvoPredict AI Assistant. To enable AI responses, please configure your OPENAI_API_KEY environment variable. I can help analyze mutation reports, explain viral genomics, assess risk levels, and answer questions about viral evolution.";

    res.write(`data: ${JSON.stringify({ content: fallback })}\n\n`);

    await db.insert(messagesTable).values({
      conversationId: params.data.id,
      role: "assistant",
      content: fallback,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
    return;
  }

  const chatMessages = [
    {
      role: "system" as const,
      content: `You are EvoPredict AI, an expert AI assistant for the EvoPredict Predictive Viral Mutation Intelligence System. You have deep expertise in:
- Viral genomics and mutation analysis
- Epidemiology and outbreak tracking
- Bioinformatics and sequence analysis
- Public health risk assessment
- Vaccine efficacy and therapeutic implications

Be precise, scientifically accurate, and concise. Use technical terminology appropriately but explain concepts clearly.`,
    },
    ...history.slice(-20).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  let fullResponse = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1024,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    await db.insert(messagesTable).values({
      conversationId: params.data.id,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "OpenAI error");
    const errMsg = "Sorry, I encountered an error processing your request. Please try again.";
    res.write(`data: ${JSON.stringify({ content: errMsg })}\n\n`);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  }
});

export default router;
