# ContinuityOps

ContinuityOps is a polished hackathon demo for the DevNetwork AI + ML Hackathon 2026 TrueFoundry Resilient Agents challenge. It is an SRE incident copilot that keeps giving useful operator guidance when LLM providers, virtual model targets, and MCP tools fail.

## What It Shows

- A command-center UI with incident timeline, agent transcript, tool health, fallback graph, chaos controls, and audit ledger.
- OpenAI-compatible live calls through the TrueFoundry AI Gateway when credentials are configured.
- Deterministic demo mode when credentials are absent, so judging and demos remain reliable.
- Simulated MCP tools for metrics, logs, runbooks, status pages, and ticket creation.
- Chaos modes for LLM brownout, LLM latency, MCP timeout, malformed MCP output, and MCP write-policy denial.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` or the port printed by Next.js.

For a judge-ready scripted failure run, open `/demo` or click **Load Judge Demo Chaos** and then **Run Triage**.

## TrueFoundry Live Mode

Copy `.env.example` to `.env.local` and fill in:

```bash
TRUEFOUNDRY_API_KEY=...
TRUEFOUNDRY_BASE_URL=https://gateway.truefoundry.ai
TRUEFOUNDRY_MODEL=your-virtual-model-group/your-model
```

If `TRUEFOUNDRY_API_KEY` is missing, ContinuityOps automatically uses demo mode. Set `DEMO_MODE=true` to force demo mode even when credentials exist.

## Verification

```bash
npm test
npm run lint
npm run build
```

The app has unit coverage for healthy runs, LLM fallback, cached MCP recovery, malformed tool repair, and permission-denied escalation behavior.
