import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const monitoringEventsTable = pgTable("monitoring_events", {
  id: serial("id").primaryKey(),
  virusName: text("virus_name").notNull(),
  virusId: integer("virus_id"),
  region: text("region").notNull(),
  country: text("country"),
  severity: text("severity").notNull().default("low"),
  eventType: text("event_type").notNull(),
  casesReported: integer("cases_reported"),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const alertsTable = pgTable("alerts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  severity: text("severity").notNull().default("medium"),
  region: text("region").notNull(),
  virusName: text("virus_name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMonitoringEventSchema = createInsertSchema(monitoringEventsTable).omit({ id: true, createdAt: true });
export type InsertMonitoringEvent = z.infer<typeof insertMonitoringEventSchema>;
export type MonitoringEvent = typeof monitoringEventsTable.$inferSelect;

export const insertAlertSchema = createInsertSchema(alertsTable).omit({ id: true, createdAt: true });
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alertsTable.$inferSelect;
