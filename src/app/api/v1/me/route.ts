import { NextResponse } from "next/server";
import { apiHandler } from "@/lib/http/api";
import { sessionPermissions } from "@/lib/auth/session";

export const GET = apiHandler(null, async (_req, s) =>
  NextResponse.json({ id: s.userId, email: s.email, name: s.fullName, institutionId: s.institutionId, roles: s.roles, permissions: [...sessionPermissions(s)].sort(), isDemo: s.isDemo }));
