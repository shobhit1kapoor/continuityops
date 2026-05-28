import type { ChaosConfig, ToolHealth } from "./types";

const defaultChaos: ChaosConfig = {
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

const defaultTools: ToolHealth[] = [
  {
    name: "metrics.query",
    label: "Metrics",
    status: "success",
    latencyMs: 84,
    lastMessage: "Prometheus adapter healthy"
  },
  {
    name: "logs.search",
    label: "Logs",
    status: "success",
    latencyMs: 116,
    lastMessage: "Log search index current"
  },
  {
    name: "runbook.lookup",
    label: "Runbooks",
    status: "success",
    latencyMs: 42,
    lastMessage: "Cached runbooks warmed"
  },
  {
    name: "statuspage.check",
    label: "Statuspage",
    status: "success",
    latencyMs: 64,
    lastMessage: "Provider status reachable"
  },
  {
    name: "ticket.create",
    label: "Ticketing",
    status: "success",
    latencyMs: 95,
    lastMessage: "Write path authorized"
  }
];

type ContinuityState = {
  chaos: ChaosConfig;
  tools: ToolHealth[];
};

const globalState = globalThis as typeof globalThis & {
  __continuityOps?: ContinuityState;
};

export function getState(): ContinuityState {
  if (!globalState.__continuityOps) {
    globalState.__continuityOps = {
      chaos: { ...defaultChaos },
      tools: defaultTools.map((tool) => ({ ...tool }))
    };
  }

  return globalState.__continuityOps;
}

export function getChaos(): ChaosConfig {
  return { ...getState().chaos };
}

export function updateChaos(next: Partial<ChaosConfig>): ChaosConfig {
  const state = getState();
  state.chaos = { ...state.chaos, ...next };
  return getChaos();
}

export function resetChaos(): ChaosConfig {
  const state = getState();
  state.chaos = { ...defaultChaos };
  return getChaos();
}

export function setToolHealth(tools: ToolHealth[]) {
  getState().tools = tools.map((tool) => ({ ...tool }));
}

export function getToolHealth(): ToolHealth[] {
  return getState().tools.map((tool) => ({ ...tool }));
}
