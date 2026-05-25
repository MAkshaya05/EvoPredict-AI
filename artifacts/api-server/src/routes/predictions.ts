import { Router, type IRouter } from "express";
import { db, predictionsTable, virusesTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import {
  ListPredictionsResponse,
  ListPredictionsQueryParams,
  GetPredictionResponse,
  GetPredictionParams,
  GetPredictionReportParams,
  GetPredictionReportResponse,
  CreatePredictionBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/predictions", async (req, res): Promise<void> => {
  const query = ListPredictionsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  let dbQuery = db.select().from(predictionsTable).orderBy(desc(predictionsTable.createdAt));
  const predictions = await dbQuery;
  const filtered = query.data.userId
    ? predictions.filter((p) => p.userId === query.data.userId)
    : predictions;
  const limited = query.data.limit ? filtered.slice(0, query.data.limit) : filtered;
  res.json(ListPredictionsResponse.parse(limited));
});

router.post("/predictions", async (req, res): Promise<void> => {
  const parsed = CreatePredictionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Simulate AI analysis
  const confidence = 0.7 + Math.random() * 0.28;
  const riskLevels = ["low", "medium", "high", "critical"] as const;
  const riskLevel = riskLevels[Math.floor(Math.random() * riskLevels.length)];
  const mutationsFound = Math.floor(Math.random() * 15) + 1;
  const seqLength = parsed.data.genomeSequence ? parsed.data.genomeSequence.length : Math.floor(Math.random() * 5000) + 1000;

  const summary = `Analysis of ${parsed.data.virusName} genome using ${parsed.data.model} model detected ${mutationsFound} significant mutation(s). Risk assessment: ${riskLevel}. AI confidence score: ${(confidence * 100).toFixed(1)}%.`;

  const [prediction] = await db
    .insert(predictionsTable)
    .values({
      ...parsed.data,
      status: "completed",
      confidenceScore: confidence,
      riskLevel,
      mutationsFound,
      sequenceLength: seqLength,
      summary,
    })
    .returning();

  res.status(201).json(GetPredictionResponse.parse(prediction));
});

router.get("/predictions/:id", async (req, res): Promise<void> => {
  const params = GetPredictionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [prediction] = await db
    .select()
    .from(predictionsTable)
    .where(eq(predictionsTable.id, params.data.id));
  if (!prediction) {
    res.status(404).json({ error: "Prediction not found" });
    return;
  }
  res.json(GetPredictionResponse.parse(prediction));
});

router.get("/predictions/:id/report", async (req, res): Promise<void> => {
  const params = GetPredictionReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [prediction] = await db
    .select()
    .from(predictionsTable)
    .where(eq(predictionsTable.id, params.data.id));
  if (!prediction) {
    res.status(404).json({ error: "Prediction not found" });
    return;
  }

  const bases = ["A", "T", "G", "C"];
  const count = prediction.mutationsFound ?? 3;
  const mutations = Array.from({ length: count }, (_, i) => ({
    position: Math.floor(Math.random() * (prediction.sequenceLength ?? 3000)) + 1,
    originalBase: bases[Math.floor(Math.random() * 4)],
    mutatedBase: bases[Math.floor(Math.random() * 4)],
    impact: ["benign", "moderate", "severe"][Math.floor(Math.random() * 3)] as "benign" | "moderate" | "severe",
    confidence: 0.6 + Math.random() * 0.38,
    notes: i % 3 === 0 ? "Novel substitution detected in spike protein region" : null,
  }));

  const report = {
    predictionId: params.data.id,
    mutations,
    summary: prediction.summary ?? `Analysis complete for ${prediction.virusName}.`,
    riskAssessment: `Overall risk level determined to be ${prediction.riskLevel.toUpperCase()} based on mutation profile and known variant databases.`,
    recommendations: [
      "Enhanced surveillance recommended for affected regions",
      "Cross-reference with WHO variant tracking database",
      "Consider updated vaccine efficacy assessment",
      "Monitor transmissibility indicators over the next 14 days",
    ],
  };

  res.json(GetPredictionReportResponse.parse(report));
});

export default router;
