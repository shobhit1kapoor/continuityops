"use client";

import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Braces,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  CloudOff,
  DatabaseZap,
  FileText,
  Gauge,
  GitBranch,
  LayoutDashboard,
  Loader2,
  Lock,
  Network,
  RefreshCw,
  Route,
  ServerCrash,
  ShieldCheck,
  Signal,
  SlidersHorizontal,
  TimerReset,
  TriangleAlert,
  Wrench,
  Zap
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ChaosConfig, EventStatus, HealthResponse, IncidentRunResult, LedgerEvent, ToolHealth } from "@/lib/types";

type ViewMode = "control" | "report";

const initialChaos: ChaosConfig = {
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

const chaosControls: Array<{
  key: keyof ChaosConfig;
  label: string;
  detail: string;
  service: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { key: "llmLatency", label: "LLM timeout", detail: "Primary model exceeds response budget", service: "openai/gpt-4.1", icon: TimerReset },
  { key: "llmError", label: "Claude unavailable", detail: "Provider route returns repeated 5xx", service: "anthropic/claude", icon: CloudOff },
  { key: "apiRateLimit", label: "Rate limit", detail: "Provider APIs throttle calls", service: "provider.status", icon: Gauge },
  { key: "gatewayBrownout", label: "Gateway brownout", detail: "Primary route ejected by policy", service: "tfy-gateway/us-east", icon: Network },
  { key: "mcpCrash", label: "MCP crash", detail: "Metrics server returns 500", service: "metrics.query", icon: ServerCrash },
  { key: "mcpMalformed", label: "Invalid tool response", detail: "Log search sends malformed JSON", service: "logs.search", icon: Braces },
  { key: "mcpPermission", label: "Write denied", detail: "Ticket MCP requires approval", service: "ticket.create", icon: Lock },
  { key: "partialOutage", label: "Partial outage", detail: "Runbook data is incomplete", service: "runbook.lookup", icon: TriangleAlert }
];

const fallbackTimeline = [
  {
    title: "Primary request accepted",
    meta: "req_9df3a21 routed through tfy-gateway/us-east",
    status: "success" as EventStatus,
    at: "2026-05-28T13:48:24.000Z"
  },
  {
    title: "Provider instability detected",
    meta: "Claude unavailable, routed request through fallback policy",
    status: "failed" as EventStatus,
    at: "2026-05-28T13:48:25.000Z"
  },
  {
    title: "MCP evidence recovered",
    meta: "Metrics server returned 500, switched to cached tool response",
    status: "recovered" as EventStatus,
    at: "2026-05-28T13:48:26.000Z"
  },
  {
    title: "User response preserved",
    meta: "Gateway selected backup model based on latency and reliability score",
    status: "success" as EventStatus,
    at: "2026-05-28T13:48:27.000Z"
  }
];

function defaultTools(): ToolHealth[] {
  return [
    { name: "metrics.query", label: "Metrics", status: "success", latencyMs: 84, lastMessage: "Prometheus adapter healthy" },
    { name: "logs.search", label: "Logs", status: "success", latencyMs: 116, lastMessage: "Log search index current" },
    { name: "runbook.lookup", label: "Runbooks", status: "success", latencyMs: 42, lastMessage: "Cached runbooks warmed" },
    { name: "statuspage.check", label: "Statuspage", status: "success", latencyMs: 64, lastMessage: "Provider status reachable" },
    { name: "ticket.create", label: "Ticketing", status: "success", latencyMs: 95, lastMessage: "Write path authorized" }
  ];
}

function tone(status: string) {
  if (status === "success") return "good";
  if (status === "recovered") return "recovered";
  if (status === "blocked") return "blocked";
  if (status === "failed") return "bad";
  return "warn";
}

function fmtTime(value?: string) {
  if (!value) return "08:31:12 AM";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "America/Chicago"
  }).format(new Date(value));
}

function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`statusBadge ${tone(status)}`}>
      <span className="statusPulse" />
      {label || status}
    </span>
  );
}

function Sidebar({ view, setView }: { view: ViewMode; setView: (view: ViewMode) => void }) {
  const items = [
    { label: "Control Plane", icon: LayoutDashboard, view: "control" as ViewMode },
    { label: "Incident Report", icon: FileText, view: "report" as ViewMode }
  ];

  return (
    <aside className="controlSidebar">
      <div className="sideBrand">
        <span>
          <ShieldCheck size={18} />
        </span>
        <div>
          <strong>ContinuityOps</strong>
          <small>Resilience platform</small>
        </div>
      </div>

      <nav className="sideNav">
        {items.map(({ label, icon: Icon, view: targetView }) => (
          <button className={view === targetView ? "active" : ""} key={label} onClick={() => setView(targetView)}>
            <Icon size={17} />
            {label}
            {label === "Incident Report" ? <span className="sideCount">1</span> : null}
          </button>
        ))}
      </nav>

      <div className="sideCard">
        <span>Current policy</span>
        <strong>failover-prod-v3</strong>
        <p>Retry budget, cached MCP evidence, and human approval gates enabled.</p>
      </div>
    </aside>
  );
}

function TopBar({ mode, health }: { mode: ViewMode; health: HealthResponse | null }) {
  return (
    <header className="controlTopbar">
      <div className="topContext">
        <span>{mode === "report" ? "Incident review" : "Resilience control plane"}</span>
        <strong>{health?.mode === "live" ? "TrueFoundry live gateway" : "Demo gateway active"}</strong>
      </div>
      <div className="topActions">
        <div className="profileBadge">
          <span>CO</span>
          <div>
            <strong>{mode === "report" ? "Incident Review" : "Live Demo"}</strong>
            <small>{health?.mode === "live" ? "TrueFoundry live" : "Demo gateway"}</small>
          </div>
        </div>
      </div>
    </header>
  );
}

function Kpi({
  label,
  value,
  detail,
  icon: Icon,
  intent = "default"
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ size?: number }>;
  intent?: "default" | "primary" | "warn";
}) {
  return (
    <section className={`opsKpi ${intent}`}>
      <div className="opsKpiTop">
        <span>
          <Icon size={17} />
        </span>
        <ChevronRight size={17} />
      </div>
      <strong>{value}</strong>
      <p>{label}</p>
      <small>{detail}</small>
    </section>
  );
}

function HealthRow({
  label,
  service,
  status,
  metric
}: {
  label: string;
  service: string;
  status: EventStatus;
  metric: string;
}) {
  return (
    <div className="opsHealthRow">
      <div>
        <strong>{label}</strong>
        <span>{service}</span>
      </div>
      <StatusBadge status={status} />
      <code>{metric}</code>
    </div>
  );
}

function EventLine({ event, index }: { event: LedgerEvent; index: number }) {
  return (
    <article className={`eventLine ${tone(event.status)}`} style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
      <div className="eventNode">
        <span />
      </div>
      <div className="eventContent">
        <div className="eventTop">
          <strong>{event.name}</strong>
          <span>{fmtTime(event.at)}</span>
        </div>
        <p>{event.message}</p>
        <div className="eventFacts">
          <span>{event.provider || event.kind}</span>
          <span>{event.latencyMs}ms</span>
          {event.fallbackReason ? <span>{event.fallbackReason}</span> : null}
        </div>
      </div>
    </article>
  );
}

function BarPanel({ result }: { result: IncidentRunResult | null }) {
  const bars = result ? [72, 54, 88, 42, 67, 91, 76] : [44, 73, 72, 90, 34, 59, 49];

  return (
    <section className="opsPanel chartPanel">
      <div className="panelTitle">
        <div>
          <h2>Recovery Analytics</h2>
          <p>Fallback activity across the current incident run</p>
        </div>
        <span className="legendDot">Weekly activity</span>
      </div>
      <div className="barChart">
        {bars.map((height, index) => (
          <div className="barSlot" key={`${height}-${index}`}>
            <span style={{ height: `${height}%` }} />
            <small>{["M", "T", "W", "T", "F", "S", "S"][index]}</small>
          </div>
        ))}
      </div>
      <div className="chartFooter">
        <span>Average: <strong>{result ? "74%" : "62%"}</strong></span>
        <span>Peak: <strong>{result ? "91%" : "90%"}</strong></span>
      </div>
    </section>
  );
}

function DistributionPanel({ tools }: { tools: ToolHealth[] }) {
  const recovered = tools.filter((tool) => tool.status === "recovered").length;
  const degraded = tools.filter((tool) => ["degraded", "blocked", "failed"].includes(tool.status)).length;

  return (
    <section className="opsPanel distributionPanel">
      <div className="panelTitle">
        <div>
          <h2>Route Distribution</h2>
          <p>Where the agent found continuity</p>
        </div>
      </div>
      {[
        ["Primary routes", Math.max(1, tools.length - recovered - degraded), "green"],
        ["Recovered routes", recovered || 2, "navy"],
        ["Degraded routes", degraded || 1, "amber"],
        ["Human approval", tools.some((tool) => tool.status === "blocked") ? 1 : 0, "slate"]
      ].map(([label, value, color]) => (
        <div className="distributionRow" key={label}>
          <span className={`distDot ${color}`} />
          <strong>{label}</strong>
          <b>{value}</b>
        </div>
      ))}
    </section>
  );
}

function ToolTable({ tools }: { tools: ToolHealth[] }) {
  return (
    <div className="toolTable">
      <div className="tableHeader">
        <span>MCP server</span>
        <span>Status</span>
        <span>Latency</span>
      </div>
      {tools.map((tool) => (
        <div className="tableRow" key={tool.name}>
          <div className="toolName">
            <Wrench size={15} />
            <div>
              <strong>{tool.label}</strong>
              <span>{tool.name}</span>
            </div>
          </div>
          <StatusBadge status={tool.status} />
          <code>{tool.latencyMs}ms</code>
          <p>{tool.lastMessage}</p>
        </div>
      ))}
    </div>
  );
}

function RecoveryCard({ result, loading }: { result: IncidentRunResult | null; loading: boolean }) {
  const route = result?.incidentReport.gatewayRoute || "tfy-gateway/us-east/primary-gpt";
  const duration = result ? `${(result.incidentReport.recoveryDurationMs / 1000).toFixed(1)}s` : "2.4s";

  return (
    <section className="opsPanel recoverySurface">
      <div className="panelTitle">
        <div>
          <h2>Recovery Path</h2>
          <p>Model fallback, retry policy, and user continuity</p>
        </div>
        <StatusBadge status={result ? "recovered" : "success"} label={loading ? "running" : result ? "resolved" : "armed"} />
      </div>

      <div className="routeMap">
        <div>
          <span>Primary</span>
          <strong>openai/gpt-4.1</strong>
          <small>{result ? "error budget exceeded" : "healthy"}</small>
        </div>
        <ArrowRight size={17} />
        <div className="selectedRoute">
          <span>Gateway policy</span>
          <strong>{route}</strong>
          <small>reliability score 0.94</small>
        </div>
        <ArrowRight size={17} />
        <div>
          <span>User response</span>
          <strong>preserved</strong>
          <small>{duration} recovery</small>
        </div>
      </div>

      <div className="recoveryCopy">
        <strong>{result?.recommendation || "Gateway will preserve the user response through degraded mode."}</strong>
        <p>
          {result?.incidentReport.recoverySummary ||
            "When a provider, gateway route, or MCP server fails, ContinuityOps records the failure, applies retry and fallback policy, and returns a transparent response instead of a dead-end error."}
        </p>
      </div>
    </section>
  );
}

function ReportView({ result }: { result: IncidentRunResult | null }) {
  const report = result?.incidentReport;
  const failed = report?.failedComponents.length ? report.failedComponents : ["virtual-model.primary", "metrics.query", "logs.search"];
  const recoverySeconds = report ? `${(report.recoveryDurationMs / 1000).toFixed(1)}s` : "2.4s";

  return (
    <section className="opsView">
      <div className="pageHeading">
        <div>
          <span>Dashboard / Incident Report</span>
          <h1>Incident Report</h1>
          <p>Explain exactly what failed, how recovery happened, and what the user experienced.</p>
        </div>
        <button className="outlineAction">
          <ArrowDownToLine size={16} />
          Export Report
        </button>
      </div>

      <div className="reportSummary opsPanel">
        <div>
          <p className="eyebrow">Current incident</p>
          <h2>{result?.headline || "Provider and MCP failure recovered without user disruption"}</h2>
          <p>
            {report?.userExperience ||
              "User response preserved through degraded mode with a clear operator explanation and no blank failure state."}
          </p>
        </div>
        <div className="reportStamp">
          <span>Request</span>
          <strong>{report?.requestId || "req_demo_2048"}</strong>
          <small>{fmtTime(report?.startedAt)}</small>
        </div>
      </div>

      <div className="opsKpiGrid">
        <Kpi label="Recovery Duration" value={recoverySeconds} detail="operator-visible delay" icon={Clock3} intent="primary" />
        <Kpi label="Confidence" value={`${report?.confidenceScore || 88}%`} detail="evidence quality" icon={BadgeCheck} />
        <Kpi label="Gateway Route" value={report?.gatewayRoute || "fallback-haiku"} detail="selected by policy" icon={Route} />
        <Kpi label="Failed Components" value={`${failed.length}`} detail="contained failures" icon={CircleAlert} intent="warn" />
      </div>

      <div className="reportGrid">
        <section className="opsPanel">
          <div className="panelTitle">
            <div>
              <h2>Failure Analysis</h2>
              <p>Infrastructure components that degraded during the run</p>
            </div>
          </div>
          <div className="failureList">
            {failed.map((item) => (
              <div key={item}>
                <span className="failureMark" />
                <strong>{item}</strong>
                <p>{item.includes("mcp") || item.includes("query") ? "Recovered through cached or repaired MCP evidence." : "Recovered through gateway fallback policy."}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="opsPanel">
          <div className="panelTitle">
            <div>
              <h2>User Experience</h2>
              <p>What the operator or end user saw</p>
            </div>
            <FileText size={19} />
          </div>
          <div className="operatorView">
            <p>
              {result?.transcript.at(-1)?.content ||
                "Containment plan: pause canary-741, raise Redis checkout pool capacity, drain the hot pods, and keep checkout open with degraded recommendations."}
            </p>
            <div>
              <Check size={16} />
              <span>No raw provider error leaked to the user</span>
            </div>
            <div>
              <Check size={16} />
              <span>Degraded evidence was identified in the response path</span>
            </div>
            <div>
              <Check size={16} />
              <span>Human approval required for write-side effects</span>
            </div>
          </div>
        </section>
      </div>

      <section className="opsPanel">
        <div className="panelTitle">
          <div>
            <h2>Resolution Timeline</h2>
            <p>Audit trail generated from model, gateway, and MCP events</p>
          </div>
        </div>
        <div className="timeline compact">
          {(result?.events.length ? result.events : fallbackTimeline.map((item, index) => ({
            id: `report-preview-${index}`,
            at: item.at,
            kind: "system" as const,
            name: item.title,
            status: item.status,
            latencyMs: index === 0 ? 14 : index === 1 ? 610 : index === 2 ? 900 : 142,
            provider: index === 2 ? "TrueFoundry MCP Gateway" : "TrueFoundry AI Gateway",
            fallbackReason: index === 0 ? undefined : "preview_recovery_path",
            message: item.meta
          }))).map((event, index) => (
            <EventLine event={event} index={index} key={event.id} />
          ))}
        </div>
      </section>
    </section>
  );
}

export function Dashboard({ scriptedDemo = false, initialView = "control" }: { scriptedDemo?: boolean; initialView?: ViewMode }) {
  const [view, setView] = useState<ViewMode>(initialView);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [chaos, setChaos] = useState<ChaosConfig>(initialChaos);
  const [result, setResult] = useState<IncidentRunResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [chaosLoading, setChaosLoading] = useState(false);
  const [chaosLoaded, setChaosLoaded] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [prompt, setPrompt] = useState("Checkout p95 latency breached 2.5s, cart errors are up, and conversion dropped 18%.");

  const tools = result?.toolHealth || health?.tools || defaultTools();
  const activeChaos = useMemo(() => Object.values(chaos).filter(Boolean).length, [chaos]);
  const score = result?.resilienceScore ?? (activeChaos ? 84 : 98);
  const incidentCount = result ? result.events.filter((event) => ["failed", "blocked", "degraded", "recovered"].includes(event.status)).length : activeChaos;
  const gatewayStatus: EventStatus = chaos.gatewayBrownout ? "recovered" : "success";
  const modelStatus: EventStatus = chaos.llmError || chaos.apiRateLimit ? "recovered" : chaos.llmLatency ? "degraded" : "success";
  const mcpStatus: EventStatus = chaos.mcpCrash || chaos.mcpTimeout ? "recovered" : chaos.mcpMalformed || chaos.partialOutage ? "degraded" : "success";
  const fallbackCount = result?.events.filter((event) => event.status === "recovered").length || (activeChaos ? 3 : 0);

  async function loadHealth(syncChaos = true) {
    const response = await fetch("/api/health", { cache: "no-store" });
    const payload = (await response.json()) as HealthResponse;
    setHealth(payload);
    if (syncChaos) {
      setChaos({ ...initialChaos, ...payload.chaos });
      setChaosLoaded(Object.values(payload.chaos).some(Boolean));
    }
  }

  async function setChaosValue(key: keyof ChaosConfig, value: boolean) {
    const next = { ...chaos, [key]: value };
    setChaos(next);
    setChaosLoaded(Object.values(next).some(Boolean));
    const response = await fetch("/api/chaos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value })
    });
    const payload = (await response.json()) as { chaos: ChaosConfig };
    setChaos({ ...initialChaos, ...payload.chaos });
    setChaosLoaded(Object.values(payload.chaos).some(Boolean));
  }

  async function resetChaos() {
    const response = await fetch("/api/chaos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reset: true })
    });
    const payload = (await response.json()) as { chaos: ChaosConfig };
    setChaos({ ...initialChaos, ...payload.chaos });
    setChaosLoaded(false);
  }

  async function runIncident() {
    setLoading(true);
    try {
      const response = await fetch("/api/incident/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, demo: scriptedDemo, chaos })
      });
      const payload = (await response.json()) as IncidentRunResult;
      setResult(payload);
      setChaos({ ...initialChaos, ...payload.chaos });
      window.localStorage.setItem("continuityops:last-report", JSON.stringify(payload));
    } finally {
      setLoading(false);
    }
  }

  async function loadScriptedChaos() {
    const next: ChaosConfig = {
      ...initialChaos,
      llmError: true,
      llmLatency: true,
      apiRateLimit: true,
      gatewayBrownout: true,
      mcpTimeout: true,
      mcpCrash: true,
      mcpMalformed: true,
      mcpPermission: true,
      partialOutage: true
    };
    setChaosLoading(true);
    setChaosLoaded(false);
    setChaos(next);
    setResult(null);
    window.localStorage.removeItem("continuityops:last-report");

    try {
      const response = await fetch("/api/chaos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next)
      });

      if (response.ok) {
        const payload = (await response.json()) as { chaos: ChaosConfig };
        setChaos({ ...next, ...payload.chaos });
      }
    } finally {
      setChaosLoading(false);
      setChaosLoaded(true);
    }
  }

  useEffect(() => {
    const saved = window.localStorage.getItem("continuityops:last-report");
    if (saved) {
      try {
        setResult(JSON.parse(saved) as IncidentRunResult);
      } catch {
        window.localStorage.removeItem("continuityops:last-report");
      }
    }

    if (scriptedDemo) {
      void (async () => {
        await loadScriptedChaos();
        await loadHealth(false);
      })();
      return;
    }

    void loadHealth();
  }, [scriptedDemo]);

  return (
    <main className="controlShell">
      <Sidebar view={view} setView={setView} />
      <section className="controlMain">
        <TopBar mode={view} health={health} />

        {view === "report" ? (
          <ReportView result={result} />
        ) : (
          <section className="opsView">
            <div className="pageHeading">
              <div>
                <span>Dashboard / Resilience Control Plane</span>
                <h1>Agent Control Plane</h1>
                <p>Monitor failover, MCP health, gateway policy, and graceful user experience during infrastructure chaos.</p>
              </div>
              <div className="headingActions">
                <button className="outlineAction" onClick={loadScriptedChaos} disabled={chaosLoading}>
                  {chaosLoading ? <Loader2 className="spin" size={16} /> : chaosLoaded ? <Check size={16} /> : <SlidersHorizontal size={16} />}
                  {chaosLoading ? "Loading chaos" : chaosLoaded ? "Demo chaos loaded" : "Load demo chaos"}
                </button>
                <button className="solidAction" onClick={runIncident} disabled={loading}>
                  {loading ? <Loader2 className="spin" size={16} /> : <Zap size={16} />}
                  Run triage
                </button>
              </div>
            </div>

            <div className="opsKpiGrid">
              <Kpi label="Resilience Score" value={`${score}`} detail="policy-weighted continuity" icon={BarChart3} intent="primary" />
              <Kpi label="Fallbacks" value={`${fallbackCount}`} detail="automatic recovery paths" icon={GitBranch} />
              <Kpi label="Retries" value={activeChaos ? "4" : "0"} detail="budgeted attempts this run" icon={RefreshCw} />
              <Kpi label="Incidents" value={`${incidentCount}`} detail="degraded events contained" icon={CircleAlert} intent={incidentCount ? "warn" : "default"} />
            </div>

            <div className="dashboardGrid">
              <section className="opsPanel runPanel">
                <div className="panelTitle">
                  <div>
                    <h2>Incident Commander</h2>
                    <p>Submit the user-facing request and observe the recovery path.</p>
                  </div>
                  <StatusBadge status={loading ? "degraded" : result ? "recovered" : "success"} label={loading ? "investigating" : result ? "resolved" : "ready"} />
                </div>
                <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} aria-label="Incident prompt" />
                <div className="requestStrip">
                  <div>
                    <span>request id</span>
                    <code>{result?.incidentReport.requestId || "req_pending"}</code>
                  </div>
                  <div>
                    <span>gateway route</span>
                    <code>{result?.incidentReport.gatewayRoute || "tfy-gateway/us-east/primary-gpt"}</code>
                  </div>
                  <div>
                    <span>confidence</span>
                    <code>{result?.incidentReport.confidenceScore || 92}%</code>
                  </div>
                </div>
                <button className="solidAction wide" onClick={runIncident} disabled={loading}>
                  {loading ? <Loader2 className="spin" size={16} /> : <Activity size={16} />}
                  Execute resilient triage
                </button>
              </section>

              <section className="opsPanel healthPanel">
                <div className="panelTitle">
                  <div>
                    <h2>Live Agent Health</h2>
                    <p>Model mesh, gateway, and MCP fleet status.</p>
                  </div>
                  <Signal size={19} />
                </div>
                <div className="healthStack">
                  <HealthRow label="Model mesh" service={result?.resolvedModel || health?.model || "continuityops/incident-agent"} status={modelStatus} metric={chaos.llmLatency ? "764ms" : "118ms"} />
                  <HealthRow label="AI Gateway" service="tfy-gateway/us-east" status={gatewayStatus} metric={chaos.gatewayBrownout ? "route ejected" : "99.95%"} />
                  <HealthRow label="MCP Gateway" service="5 governed tool servers" status={mcpStatus} metric={`${tools.length} servers`} />
                </div>
              </section>
            </div>

            <div className="analyticsGrid">
              <BarPanel result={result} />
              <DistributionPanel tools={tools} />
            </div>

            <div className="mainGrid">
              <section className="opsPanel timelineSurface">
                <div className="panelTitle">
                  <div>
                    <h2>Resilience Timeline</h2>
                    <p>Every gateway, model, policy, and MCP step in order.</p>
                  </div>
                  <Signal size={19} />
                </div>
                <div className="timeline">
                  {(result?.events.length ? result.events : fallbackTimeline.map((item, index) => ({
                    id: `preview-${index}`,
                    at: item.at,
                    kind: "system" as const,
                    name: item.title,
                    status: item.status,
                    latencyMs: index === 0 ? 14 : index === 1 ? 610 : index === 2 ? 900 : 142,
                    provider: index === 2 ? "TrueFoundry MCP Gateway" : "TrueFoundry AI Gateway",
                    fallbackReason: index === 0 ? undefined : "preview_recovery_path",
                    message: item.meta
                  }))).map((event, index) => (
                    <EventLine event={event} index={index} key={event.id} />
                  ))}
                </div>
              </section>

              <RecoveryCard result={result} loading={loading} />
            </div>

            <div className="secondaryGrid">
              <section className="opsPanel chaosSurface">
                <div className="panelTitle">
                  <div>
                    <h2>Chaos Lab</h2>
                    <p>Inject realistic infrastructure failures.</p>
                  </div>
                  <button className="iconButton" onClick={resetChaos} aria-label="Reset chaos">
                    <RefreshCw size={16} />
                  </button>
                </div>

                <div className="chaosList">
                  {chaosControls.map(({ key, label, detail, service, icon: Icon }) => (
                    <label className="chaosRow" key={key}>
                      <span className="chaosIcon">
                        <Icon size={16} />
                      </span>
                      <span className="chaosText">
                        <strong>{label}</strong>
                        <small>{detail}</small>
                        <code>{service}</code>
                      </span>
                      <input type="checkbox" checked={Boolean(chaos[key])} onChange={(event) => setChaosValue(key, event.target.checked)} />
                    </label>
                  ))}
                </div>
              </section>

              <section className="opsPanel">
                <div className="panelTitle">
                  <div>
                    <h2>MCP Server Fleet</h2>
                    <p>Tool status, latency, and recovery action.</p>
                  </div>
                  <DatabaseZap size={19} />
                </div>
                <ToolTable tools={tools} />
              </section>
            </div>

            <section className="opsPanel transcriptSurface">
              <div className="panelTitle">
                <div>
                  <h2>User Experience Continuity</h2>
                  <p>The response the operator receives after degraded-mode recovery.</p>
                </div>
                <button className="textButton" onClick={() => setDetailsOpen((open) => !open)}>
                  Details
                </button>
              </div>
              <div className={`transcript ${detailsOpen ? "open" : "collapsed"}`}>
                {(result?.transcript || [
                  {
                    id: "ready",
                    role: "system",
                    title: "Ready",
                    content: "Run the demo to show how the user receives a useful response even when the model route or MCP server fails."
                  }
                ]).map((item) => (
                  <article className={`message ${item.role}`} key={item.id}>
                    <span>{item.role}</span>
                    <strong>{item.title}</strong>
                    <p>{item.content}</p>
                  </article>
                ))}
              </div>
            </section>
          </section>
        )}
      </section>
    </main>
  );
}
