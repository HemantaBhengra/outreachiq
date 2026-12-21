const attempts = new Map<string, number>();
let durationCount = 0;
let durationSeconds = 0;
const startedAt = Date.now();
type QueueCounts = {
  waiting?: number;
  active?: number;
  completed?: number;
  failed?: number;
  delayed?: number;
  paused?: number;
};

export function recordJobAttempt(result: "completed" | "failed", durationMs: number): void {
  attempts.set(result, (attempts.get(result) ?? 0) + 1);
  durationCount += 1;
  durationSeconds += durationMs / 1000;
}

export function renderWorkerMetrics(
  queueCounts: Record<string, QueueCounts>
): string {
  const lines = [
    "# HELP outreachiq_process_uptime_seconds Worker process uptime in seconds.",
    "# TYPE outreachiq_process_uptime_seconds gauge",
    `outreachiq_process_uptime_seconds ${(Date.now() - startedAt) / 1000}`,
    "# HELP outreachiq_worker_job_attempts_total Processed email job attempts.",
    "# TYPE outreachiq_worker_job_attempts_total counter",
  ];

  for (const [result, count] of attempts) {
    lines.push(`outreachiq_worker_job_attempts_total{result="${result}"} ${count}`);
  }

  lines.push(
    "# HELP outreachiq_worker_job_duration_seconds Job attempt duration summary.",
    "# TYPE outreachiq_worker_job_duration_seconds summary",
    `outreachiq_worker_job_duration_seconds_sum ${durationSeconds}`,
    `outreachiq_worker_job_duration_seconds_count ${durationCount}`,
    "# HELP outreachiq_bull_jobs Current jobs by queue and state.",
    "# TYPE outreachiq_bull_jobs gauge"
  );

  for (const [queue, counts] of Object.entries(queueCounts)) {
    for (const [state, count] of Object.entries(counts)) {
      if (typeof count !== "number") continue;
      lines.push(`outreachiq_bull_jobs{queue="${queue}",state="${state}"} ${count}`);
    }
  }

  return `${lines.join("\n")}\n`;
}
