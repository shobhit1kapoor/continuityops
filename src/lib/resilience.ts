import { getChaos } from "./state";
import { completeIncidentAnalysis } from "./llm";
import { callIncidentTool } from "./mcp-tools";
import type { IncidentRunRequest, IncidentRunResult, LedgerEvent, TranscriptMessage } from "./types";

const defaultChaos = {
  llmError: false,
  llmLatency: false,
  apiRateLimit: false,
  gatewayBrownout: false,
  mcpTimeout: false,
  mcpCrash: false,
  mcpMalformed: false,
  mcpPermission: false,
  partialOutage: false
};

function now() {
  return new Date().toISOString();
}

function message(role: TranscriptMessage["role"], title: string, content: string): TranscriptMessage {
  return {
    id: `${role}-${Math.random().toString(36).slice(2, 9)}`,
    at: now(),
    role,
    title,
    content
  };
}

function policyEvent(status: LedgerEvent["status"], messageText: string, fallbackReason?: string): LedgerEvent {
  return {
    id: `policy-${Math.random().toString(36).slice(2, 9)}`,
    at: now(),
    kind: "policy",
    name: "resilience.policy",
    status,
    latencyMs: 3,
    provider: "ContinuityOps",
    fallbackReason,
    message: messageText
  };
}

function scoreEvents(events: LedgerEvent[]) {
  const penalty = events.reduce((total, eventItem) => {
    if (eventItem.status === "failed") return total + 18;
    if (eventItem.status === "blocked") return total + 10;
    if (eventItem.status === "degraded") return total + 8;
    if (eventItem.status === "recovered") return total + 3;
    return total;
  }, 0);

  return Math.max(62, 100 - penalty);
}

export async function runIncident(request: IncidentRunRequest = {}): Promise<IncidentRunResult> {
  const chaos = { ...defaultChaos, ...getChaos(), ...request.chaos };
  const events: LedgerEvent[] = [
    {
      id: `system-${Math.random().toString(36).slice(2, 9)}`,
      at: now(),
      kind: "system",
      name: "incident.start",
      status: "success",
      latencyMs: 0,
      provider: "ContinuityOps",
      message: request.prompt || "Checkout conversion dropped while latency and cart API errors spiked."
    }
  ];
  const transcript: TranscriptMessage[] = [
    message(
      "human",
      "Incident trigger",
      request.prompt || "Checkout p95 latency breached 2.5s and conversion is down 18%."
    ),
    message("agent", "Triage started", "I will collect metrics, logs, runbooks, provider status, and then produce a containment plan.")
  ];

  const toolOrder = ["metrics.query", "logs.search", "runbook.lookup", "statuspage.check", "ticket.create"];
  const evidence: string[] = [];
  const toolHealth = [];

  for (const toolName of toolOrder) {
    const result = await callIncidentTool(toolName, chaos);
    events.push(result.event);
    toolHealth.push(result.health);
    evidence.push(result.data);
    transcript.push(message("tool", toolName, result.data));

    if (result.event.status === "blocked") {
      events.push(policyEvent("degraded", "Write action paused; commander summary will include an approval-ready escalation.", result.event.fallbackReason));
    }
  }

  events.push(policyEvent("success", "Evidence gathered with explicit degraded-path tracking."));

  const model = await completeIncidentAnalysis(evidence, chaos);
  events.push(...model.events);
  transcript.push(message("agent", "Commander recommendation", model.content));

  const recoveredEvents = events.filter((eventItem) => eventItem.status === "recovered");
  const degradedEvents = events.filter((eventItem) => ["degraded", "blocked", "failed"].includes(eventItem.status));
  const summary =
    degradedEvents.length > 0
      ? `Handled ${degradedEvents.length} degraded infrastructure events and recovered ${recoveredEvents.length} path${recoveredEvents.length === 1 ? "" : "s"} without leaving the operator stuck.`
      : "All model and MCP paths stayed healthy; the agent completed the triage normally.";
  const requestId = `req_${Math.random().toString(36).slice(2, 10)}`;
  const failedComponents = events
    .filter((eventItem) => ["failed", "blocked", "degraded", "recovered"].includes(eventItem.status))
    .map((eventItem) => eventItem.name);
  const recoveryDurationMs = events.reduce((total, eventItem) => total + eventItem.latencyMs, 0);

  return {
    runId: `run-${Date.now()}`,
    mode: model.mode,
    headline: "Checkout latency isolated to canary Redis connection exhaustion",
    summary,
    recommendation:
      "Pause canary-741, double checkout Redis pool capacity, drain hot pods, and keep a human approval gate on write actions until p95 latency is stable.",
    resilienceScore: scoreEvents(events),
    resolvedModel: model.resolvedModel,
    fallbackGraph: [
      {
        from: "OpenAI primary",
        to: "TrueFoundry virtual model fallback",
        reason: chaos.llmError || chaos.apiRateLimit ? "Provider unavailable or rate limited" : "Ready when primary fails",
        status: chaos.llmError || chaos.apiRateLimit ? "recovered" : "success"
      },
      {
        from: "Gateway primary route",
        to: "Reliability-weighted backup",
        reason: chaos.gatewayBrownout ? "Gateway brownout" : "Latency and reliability policy",
        status: chaos.gatewayBrownout ? "recovered" : "success"
      },
      {
        from: "Metrics MCP",
        to: "Cached golden signals",
        reason: chaos.mcpTimeout || chaos.mcpCrash ? "Timeout or server crash" : "Warm standby",
        status: chaos.mcpTimeout || chaos.mcpCrash ? "recovered" : "success"
      },
      {
        from: "Ticket MCP write",
        to: "Human approval draft",
        reason: chaos.mcpPermission ? "Policy denial" : "Approval workflow available",
        status: chaos.mcpPermission ? "blocked" : "success"
      }
    ],
    incidentReport: {
      requestId,
      gatewayRoute: chaos.gatewayBrownout || chaos.llmError || chaos.apiRateLimit
        ? "tfy-gateway/us-east/fallback-haiku"
        : "tfy-gateway/us-east/primary-gpt",
      startedAt: events[0]?.at || now(),
      recoveryDurationMs,
      failedComponents: Array.from(new Set(failedComponents)),
      confidenceScore: Math.max(72, scoreEvents(events) - 4),
      userExperience: degradedEvents.length
        ? "User response preserved through degraded mode with transparent recovery explanation."
        : "User received the normal response path with no visible infrastructure interruption.",
      recoverySummary: degradedEvents.length
        ? "Gateway selected backup model based on latency and reliability score; MCP failures were contained with cached responses, schema repair, and human approval gates."
        : "Primary model and MCP routes completed normally; no fallback was required."
    },
    events,
    transcript,
    toolHealth,
    chaos
  };
}
