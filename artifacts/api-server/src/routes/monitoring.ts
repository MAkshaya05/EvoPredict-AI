import { Router, type IRouter } from "express";
import { db, monitoringEventsTable, alertsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import {
  ListMonitoringEventsResponse,
  ListMonitoringEventsQueryParams,
  ListAlertsResponse,
  CreateMonitoringEventBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/monitoring/events", async (req, res): Promise<void> => {
  const query = ListMonitoringEventsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  let events = await db.select().from(monitoringEventsTable).orderBy(desc(monitoringEventsTable.createdAt));
  if (query.data.severity) {
    events = events.filter((e) => e.severity === query.data.severity);
  }
  if (query.data.limit) {
    events = events.slice(0, query.data.limit);
  }
  res.json(ListMonitoringEventsResponse.parse(events));
});

router.post("/monitoring/events", async (req, res): Promise<void> => {
  const parsed = CreateMonitoringEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [event] = await db.insert(monitoringEventsTable).values(parsed.data).returning();
  res.status(201).json(event);
});

router.get("/monitoring/alerts", async (_req, res): Promise<void> => {
  const alerts = await db.select().from(alertsTable).orderBy(desc(alertsTable.createdAt));
  res.json(ListAlertsResponse.parse(alerts));
});

export default router;
