import { NextResponse } from "next/server";
import { setToolHealth } from "@/lib/state";
import { runIncident } from "@/lib/resilience";
import type { IncidentRunRequest } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as IncidentRunRequest;
  const result = await runIncident(body);
  setToolHealth(result.toolHealth);

  return NextResponse.json(result);
}
