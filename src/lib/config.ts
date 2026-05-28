export function getRuntimeConfig() {
  const baseUrl = process.env.TRUEFOUNDRY_BASE_URL || "https://gateway.truefoundry.ai";
  const model = process.env.TRUEFOUNDRY_MODEL || "continuityops/incident-agent";
  const apiKey = process.env.TRUEFOUNDRY_API_KEY || "";
  const forcedDemo = process.env.DEMO_MODE === "true";
  const trueFoundryConfigured = Boolean(apiKey && baseUrl && model);

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/$/, ""),
    model,
    trueFoundryConfigured,
    demoMode: forcedDemo || !trueFoundryConfigured
  };
}
