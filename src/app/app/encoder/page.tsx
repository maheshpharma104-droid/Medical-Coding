import type { Metadata } from "next";
import { requirePermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { encoderCoverage } from "@/lib/services/workspace";
import { EncoderClient } from "./client";

export const metadata: Metadata = { title: "Code lookup" };

export default async function EncoderPage() {
  const s = await requirePermission("encoder.use");
  const cov = await withContext(dbContext(s), (c) => encoderCoverage(c));
  const today = new Date().toISOString().slice(0, 10);
  const date = cov.from && cov.to ? (today < cov.from ? cov.from : today > cov.to ? cov.to : today) : today;
  return <EncoderClient coverage={cov} defaultDate={date} />;
}
