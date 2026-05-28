import { describe, expect, it } from "vitest";
import { resetChaos, updateChaos } from "./state";
import { runIncident } from "./resilience";

describe("resilience policy", () => {
  it("runs a healthy incident in demo mode", async () => {
    resetChaos();
    const result = await runIncident();

    expect(result.mode).toBe("demo");
    expect(result.resilienceScore).toBe(100);
    expect(result.events.some((event) => event.status === "failed")).toBe(false);
  });

  it("recovers from an LLM brownout with fallback model and cached synthesis", async () => {
    resetChaos();
    updateChaos({ llmError: true });

    const result = await runIncident();

    expect(result.events.some((event) => event.name === "virtual-model.fallback" && event.status === "recovered")).toBe(true);
    expect(result.resolvedModel).toContain("fallback");
    expect(result.resilienceScore).toBeLessThan(100);
  });

  it("honors request-scoped chaos for serverless incident runs", async () => {
    resetChaos();

    const result = await runIncident({ chaos: { gatewayBrownout: true, mcpCrash: true } });

    expect(result.chaos.gatewayBrownout).toBe(true);
    expect(result.chaos.mcpCrash).toBe(true);
    expect(result.events.some((event) => event.fallbackReason === "gateway_brownout_route_ejected")).toBe(true);
    expect(result.events.some((event) => event.fallbackReason === "mcp_server_500_cached_response")).toBe(true);
  });

  it("degrades safely when MCP tools time out, malform output, or deny writes", async () => {
    resetChaos();
    updateChaos({ mcpTimeout: true, mcpMalformed: true, mcpPermission: true, apiRateLimit: true });

    const result = await runIncident();

    expect(result.events.some((event) => event.fallbackReason === "mcp_timeout_cached_metrics")).toBe(true);
    expect(result.events.some((event) => event.fallbackReason === "malformed_tool_response_schema_repair")).toBe(true);
    expect(result.events.some((event) => event.fallbackReason === "mcp_policy_requires_human_approval")).toBe(true);
    expect(result.incidentReport.failedComponents.length).toBeGreaterThan(0);
    expect(result.transcript.some((item) => item.content.includes("Escalation draft"))).toBe(true);
  });
});
