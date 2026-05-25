import { pgTable, text, serial, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const virusesTable = pgTable("viruses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  family: text("family").notNull(),
  description: text("description"),
  status: text("status").notNull().default("monitoring"),
  riskLevel: text("risk_level").notNull().default("medium"),
  region: text("region"),
  mutationRate: real("mutation_rate"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertVirusSchema = createInsertSchema(virusesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertVirus = z.infer<typeof insertVirusSchema>;
export type Virus = typeof virusesTable.$inferSelect;
