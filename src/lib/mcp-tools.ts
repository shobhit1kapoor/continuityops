import type { ChaosConfig, LedgerEvent, ToolHealth } from "./types";

type ToolResult = {
  event: LedgerEvent;
  health: ToolHealth;
  data: string;
};

const toolLabels: Record<string, string> = {
  "metrics.query": "Metrics",
  "logs.search": "Logs",
  "runbook.lookup": "Runbooks",
  "statuspage.check": "Statuspage",
  "ticket.create": "Ticketing"
};

function now() {
  return new Date().toISOString();
}

function eventId(name: string) {
  return `${name}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeToolEvent(
  name: string,
  status: LedgerEvent["status"],
  latencyMs: number,
  message: string,
  fallbackReason?: string
): LedgerEvent {
  return {
    id: eventId(name),
    at: now(),
    kind: "mcp",
    name,
    status,
    latencyMs,
    provider: "TrueFoundry MCP Gateway",
    fallbackReason,
    message
  };
}

function makeHealth(name: string, event: LedgerEvent): ToolHealth {
  return {
    name,
    label: toolLabels[name] || name,
    status: event.status,
    latencyMs: event.latencyMs,
    lastMessage: event.message
  };
}

export async function callIncidentTool(name: string, chaos: ChaosConfig): Promise<ToolResult> {
  const started = performance.now();

  if ((chaos.mcpTimeout || chaos.mcpCrash) && name === "metrics.query") {
    const latencyMs = Math.round(performance.now() - started + 900);
    const event = makeToolEvent(
      name,
      "recovered",
      latencyMs,
      chaos.mcpCrash
        ? "Metrics MCP server returned 500; agent switched to cached tool response from the last healthy scrape."
        : "Metrics MCP timed out; agent used cached golden signals from the last healthy scrape.",
      chaos.mcpCrash ? "mcp_server_500_cached_response" : "mcp_timeout_cached_metrics"
    );
    return {
      event,
      health: makeHealth(name, event),
      data: "Cached metrics: checkout p95 latency 2.8s, cart API error rate 12.4%, payment API normal."
    };
  }

  if (chaos.mcpMalformed && name === "logs.search") {
    const latencyMs = Math.round(performance.now() - started + 174);
    const event = makeToolEvent(
      name,
      "degraded",
      latencyMs,
      "Log MCP returned malformed JSON; agent retried with strict schema repair and accepted partial evidence.",
      "malformed_tool_response_schema_repair"
    );
    return {
      event,
      health: makeHealth(name, event),
      data: "Repaired logs: surge of Redis connection pool timeouts in checkout-api after deploy canary-741."
    };
  }

  if (chaos.apiRateLimit && name === "statuspage.check") {
    const latencyMs = Math.round(performance.now() - started + 210);
    const event = makeToolEvent(
      name,
      "degraded",
      latencyMs,
      "Provider status API rate limited the request; gateway used the last signed health snapshot.",
      "provider_status_rate_limit_snapshot"
    );
    return {
      event,
      health: makeHealth(name, event),
      data: "Signed health snapshot: OpenAI elevated latency, Claude healthy, gateway backup route available."
    };
  }

  if (chaos.partialOutage && name === "runbook.lookup") {
    const latencyMs = Math.round(performance.now() - started + 156);
    const event = makeToolEvent(
      name,
      "degraded",
      latencyMs,
      "Runbook MCP served partial regional data; agent limited recommendations to verified checkout actions.",
      "partial_outage_verified_only"
    );
    return {
      event,
      health: makeHealth(name, event),
      data: "Partial runbook: verified action is disable canary-741 and drain hot pods; regional Redis expansion needs approval."
    };
  }

  if (chaos.mcpPermission && name === "ticket.create") {
    const latencyMs = Math.round(performance.now() - started + 88);
    const event = makeToolEvent(
      name,
      "blocked",
      latencyMs,
      "Ticket write denied by MCP policy; agent produced an approval-ready escalation draft instead.",
      "mcp_policy_requires_human_approval"
    );
    return {
      event,
      health: makeHealth(name, event),
      data: "Escalation draft prepared for Incident Commander approval."
    };
  }

  const dataByTool: Record<string, string> = {
    "metrics.query":
      "Live metrics: checkout p95 latency 2.6s, cart API error rate 11.8%, payment API normal, database CPU 41%.",
    "logs.search":
      "Logs: Redis checkout-session pool exhausted after canary-741; retries amplified request queue depth.",
    "runbook.lookup":
      "Runbook: disable checkout canary, scale Redis connections by 2x, drain hot pods, then watch p95 for 10 minutes.",
    "statuspage.check":
      "Statuspage: OpenAI elevated latency acknowledged; Anthropic healthy; internal Redis has no regional incident.",
    "ticket.create":
      "Ticket INC-2048 opened with timeline, blast radius, rollback action, and owner handoff."
  };

  const baseLatency: Record<string, number> = {
    "metrics.query": 88,
    "logs.search": 134,
    "runbook.lookup": 46,
    "statuspage.check": 72,
    "ticket.create": 102
  };

  const latencyMs = Math.round(performance.now() - started + (baseLatency[name] || 80));
  const event = makeToolEvent(name, "success", latencyMs, `${toolLabels[name]} MCP completed normally.`);

  return {
    event,
    health: makeHealth(name, event),
    data: dataByTool[name] || "Tool completed."
  };
}
