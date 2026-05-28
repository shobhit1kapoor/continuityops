import { NextResponse } from "next/server";
import { getRuntimeConfig } from "@/lib/config";
import { getChaos, getToolHealth } from "@/lib/state";
import type { HealthResponse } from "@/lib/types";

export async function GET() {
  const config = getRuntimeConfig();
  const response: HealthResponse = {
    service: "ContinuityOps",
    mode: config.demoMode ? "demo" : "live",
    trueFoundryConfigured: config.trueFoundryConfigured,
    model: config.model,
    baseUrl: config.baseUrl,
    chaos: getChaos(),
    tools: getToolHealth()
  };

  return NextResponse.json(response);
}
