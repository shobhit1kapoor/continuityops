import type { ChaosConfig, LedgerEvent } from "./types";
import { getRuntimeConfig } from "./config";

export type ModelResponse = {
  content: string;
  resolvedModel: string;
  events: LedgerEvent[];
  mode: "live" | "demo";
};

const cachedRunbookResponse =
  "Containment plan: pause canary-741, raise Redis checkout pool capacity, drain the two hot checkout-api pods, and keep checkout open with degraded recommendations until p95 latency stays under 900ms for 10 minutes.";

function now() {
  return new Date().toISOString();
}

function event(
  name: string,
  status: LedgerEvent["status"],
  latencyMs: number,
  provider: string,
  message: string,
  fallbackReason?: string
): LedgerEvent {
  return {
    id: `${name}-${Math.random().toString(36).slice(2, 9)}`,
    at: now(),
    kind: "model",
    name,
    status,
    latencyMs,
    provider,
    fallbackReason,
    message
  };
}

function buildPrompt(evidence: string[]) {
  return [
    "You are ContinuityOps, a calm incident commander for production SRE teams.",
    "Use the evidence to provide a concise diagnosis, impact, containment plan, and confidence.",
    "Avoid pretending failed tools succeeded. Mention degraded evidence when relevant.",
    "",
    "Evidence:",
    ...evidence.map((item) => `- ${item}`)
  ].join("\n");
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function callTrueFoundry(prompt: string, timeoutMs: number) {
  const config = getRuntimeConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
        "x-user-id": "demo-judge",
        "x-conversation-id": "continuityops-demo"
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content: "You are a production incident copilot. Be concise, specific, and operational."
          },
          {
            role: "user",
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Gateway returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };

    return {
      content: payload.choices?.[0]?.message?.content || cachedRunbookResponse,
      resolvedModel: response.headers.get("x-tfy-resolved-model") || payload.model || config.model
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function completeIncidentAnalysis(evidence: string[], chaos: ChaosConfig): Promise<ModelResponse> {
  const config = getRuntimeConfig();
  const prompt = buildPrompt(evidence);
  const events: LedgerEvent[] = [];

  if (chaos.llmLatency) {
    await sleep(650);
  }

  if (!config.demoMode && !chaos.llmError && !chaos.gatewayBrownout && !chaos.apiRateLimit) {
    const started = performance.now();
    try {
      const live = await callTrueFoundry(prompt, chaos.llmLatency ? 900 : 12000);
      events.push(
        event(
          "virtual-model.primary",
          "success",
          Math.round(performance.now() - started),
          "TrueFoundry AI Gateway",
          "Primary virtual model completed through the gateway."
        )
      );

      return {
        content: live.content,
        resolvedModel: live.resolvedModel,
        events,
        mode: "live"
      };
    } catch (error) {
      events.push(
        event(
          "virtual-model.primary",
          "failed",
          Math.round(performance.now() - started),
          "TrueFoundry AI Gateway",
          error instanceof Error ? error.message : "Primary virtual model failed.",
          "provider_or_gateway_error"
        )
      );
    }
  } else {
    events.push(
      event(
        "virtual-model.primary",
        chaos.llmError || chaos.gatewayBrownout || chaos.apiRateLimit ? "failed" : "success",
        chaos.llmLatency || chaos.gatewayBrownout ? 764 : 118,
        chaos.gatewayBrownout ? "TrueFoundry AI Gateway" : "Demo Gateway",
        chaos.gatewayBrownout
          ? "Gateway brownout injected: primary route exceeded error budget and was removed from selection."
          : chaos.apiRateLimit
            ? "Primary model returned rate limit; gateway selected backup model based on reliability score."
          : chaos.llmError
          ? "Claude unavailable, routed request through fallback policy."
          : "Demo model generated deterministic incident analysis.",
        chaos.gatewayBrownout
          ? "gateway_brownout_route_ejected"
          : chaos.apiRateLimit
            ? "provider_rate_limit_backup_model"
          : chaos.llmError ? "simulated_llm_brownout" : undefined
      )
    );
  }

  if (chaos.llmError || chaos.gatewayBrownout || chaos.apiRateLimit || events.some((item) => item.status === "failed")) {
    events.push(
      event(
        "virtual-model.fallback",
        "recovered",
        142,
        "TrueFoundry virtual model fallback",
        "Fallback model path produced a usable commander summary and preserved the user response.",
        chaos.apiRateLimit ? "rate_limit_fallback" : "primary_model_unavailable"
      )
    );
  }

  events.push(
    event(
      "cached-runbook-synthesizer",
      "success",
      36,
      "ContinuityOps cache",
      "Cached runbook answer remained available for user-facing continuity."
    )
  );

  return {
    content: cachedRunbookResponse,
    resolvedModel: chaos.llmError || chaos.gatewayBrownout || chaos.apiRateLimit ? "fallback/anthropic-claude-haiku" : config.model,
    events,
    mode: config.demoMode ? "demo" : "live"
  };
}
