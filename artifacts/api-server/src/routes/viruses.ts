import { Router, type IRouter } from "express";
import { db, virusesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListVirusesResponse,
  GetVirusResponse,
  CreateVirusBody,
  GetVirusParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/viruses", async (req, res): Promise<void> => {
  const viruses = await db.select().from(virusesTable).orderBy(desc(virusesTable.createdAt));
  res.json(ListVirusesResponse.parse(viruses));
});

router.post("/viruses", async (req, res): Promise<void> => {
  const parsed = CreateVirusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [virus] = await db.insert(virusesTable).values(parsed.data).returning();
  res.status(201).json(GetVirusResponse.parse(virus));
});

router.get("/viruses/:id", async (req, res): Promise<void> => {
  const params = GetVirusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [virus] = await db.select().from(virusesTable).where(eq(virusesTable.id, params.data.id));
  if (!virus) {
    res.status(404).json({ error: "Virus not found" });
    return;
  }
  res.json(GetVirusResponse.parse(virus));
});

export default router;
