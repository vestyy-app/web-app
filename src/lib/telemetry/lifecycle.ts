const FLUSH_SCHEDULER = Symbol.for("vestyy.telemetry.flushScheduler")
type TelemetryGlobal = typeof globalThis & {
  [FLUSH_SCHEDULER]?: () => void
}
const telemetryGlobal = globalThis as TelemetryGlobal

export function setTelemetryFlushScheduler(schedule: () => void): void {
  telemetryGlobal[FLUSH_SCHEDULER] = schedule
}

export function scheduleTelemetryFlush(): void {
  telemetryGlobal[FLUSH_SCHEDULER]?.()
}
