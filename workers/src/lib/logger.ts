type LogLevel = "info" | "warn" | "error";
type LogFields = Record<string, string | number | boolean | undefined>;

export function log(level: LogLevel, event: string, fields: LogFields = {}): void {
  const record = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    service: "email-worker",
    event,
    ...fields,
  });

  if (level === "error") console.error(record);
  else if (level === "warn") console.warn(record);
  else console.info(record);
}
