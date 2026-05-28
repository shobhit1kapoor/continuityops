import { NextResponse } from "next/server";
import type { ChaosConfig } from "@/lib/types";
import { resetChaos, updateChaos } from "@/lib/state";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Partial<ChaosConfig> & { reset?: boolean };
  const chaos = body.reset ? resetChaos() : updateChaos(body);

  return NextResponse.json({ chaos });
}
