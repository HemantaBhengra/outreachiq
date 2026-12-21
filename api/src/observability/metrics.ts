type RequestMetric = { count: number; durationSeconds: number };

const requests = new Map<string, RequestMetric>();
let serverStartedAt = Date.now();

export function recordHttpRequest(method: string, status: number, durationMs: number): void {
  const key = `${method}:${status}`;
  const current = requests.get(key) ?? { count: 0, durationSeconds: 0 };
  current.count += 1;
  current.durationSeconds += durationMs / 1000;
  requests.set(key, current);
}

export function renderHttpMetrics(): string {
  const lines = [
    "# HELP outreachiq_process_uptime_seconds API process uptime in seconds.",
    "# TYPE outreachiq_process_uptime_seconds gauge",
    `outreachiq_process_uptime_seconds ${(Date.now() - serverStartedAt) / 1000}`,
    "# HELP outreachiq_http_requests_total Completed HTTP requests.",
    "# TYPE outreachiq_http_requests_total counter",
    "# HELP outreachiq_http_request_duration_seconds HTTP request duration summary.",
    "# TYPE outreachiq_http_request_duration_seconds summary",
  ];

  for (const [key, metric] of requests) {
    const [method, status] = key.split(":");
    const labels = `method="${method}",status="${status}"`;
    lines.push(`outreachiq_http_requests_total{${labels}} ${metric.count}`);
    lines.push(`outreachiq_http_request_duration_seconds_sum{${labels}} ${metric.durationSeconds}`);
    lines.push(`outreachiq_http_request_duration_seconds_count{${labels}} ${metric.count}`);
  }

  return `${lines.join("\n")}\n`;
}

export function resetHttpMetricsForTests(): void {
  requests.clear();
  serverStartedAt = Date.now();
}
