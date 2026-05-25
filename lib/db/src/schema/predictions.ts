import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const predictionsTable = pgTable("predictions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  virusName: text("virus_name").notNull(),
  virusId: integer("virus_id"),
  model: text("model").notNull().default("standard"),
  status: text("status").notNull().default("pending"),
  riskLevel: text("risk_level").notNull().default("medium"),
  confidenceScore: real("confidence_score").notNull().default(0),
  mutationsFound: integer("mutations_found"),
  sequenceLength: integer("sequence_length"),
  genomeFile: text("genome_file"),
  summary: text("summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Prediction = typeof predictionsTable.$inferSelect;
