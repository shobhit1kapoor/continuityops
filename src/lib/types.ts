export type ChaosConfig = {
  llmError: boolean;
  llmLatency: boolean;
  apiRateLimit: boolean;
  gatewayBrownout: boolean;
  mcpTimeout: boolean;
  mcpCrash: boolean;
  mcpMalformed: boolean;
  mcpPermission: boolean;
  partialOutage: boolean;
};

export type EventStatus = "success" | "degraded" | "failed" | "recovered" | "blocked";

export type LedgerEvent = {
  id: string;
  at: string;
  kind: "model" | "mcp" | "policy" | "system";
  name: string;
  status: EventStatus;
  latencyMs: number;
  provider?: string;
  fallbackReason?: string;
  message: string;
};

export type TranscriptMessage = {
  id: string;
  at: string;
  role: "agent" | "tool" | "system" | "human";
  title: string;
  content: string;
};

export type ToolHealth = {
  name: string;
  label: string;
  status: EventStatus;
  latencyMs: number;
  lastMessage: string;
};

export type IncidentRunRequest = {
  prompt?: string;
  scenario?: "checkout-latency" | "api-error-rate";
  demo?: boolean;
  chaos?: Partial<ChaosConfig>;
};

export type IncidentRunResult = {
  runId: string;
  mode: "live" | "demo";
  headline: string;
  summary: string;
  recommendation: string;
  resilienceScore: number;
  resolvedModel: string;
  fallbackGraph: Array<{
    from: string;
    to: string;
    reason: string;
    status: EventStatus;
  }>;
  incidentReport: {
    requestId: string;
    gatewayRoute: string;
    startedAt: string;
    recoveryDurationMs: number;
    failedComponents: string[];
    confidenceScore: number;
    userExperience: string;
    recoverySummary: string;
  };
  events: LedgerEvent[];
  transcript: TranscriptMessage[];
  toolHealth: ToolHealth[];
  chaos: ChaosConfig;
};

export type HealthResponse = {
  service: "ContinuityOps";
  mode: "live" | "demo";
  trueFoundryConfigured: boolean;
  model: string;
  baseUrl: string;
  chaos: ChaosConfig;
  tools: ToolHealth[];
};
