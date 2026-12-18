const AGENT_DEBUG = import.meta.env.DEV

export function agentLog(
  location: string,
  message: string,
  data: Record<string, unknown>,
  hypothesisId: string,
  runId = 'pre-fix',
): void {
  if (!AGENT_DEBUG) return
  fetch('http://127.0.0.1:7724/ingest/e1aceedf-3336-4d1d-a31d-581fcc2968ef', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': 'c1afc8',
    },
    body: JSON.stringify({
      sessionId: 'c1afc8',
      location,
      message,
      data,
      timestamp: Date.now(),
      hypothesisId,
      runId,
    }),
  }).catch(() => {})
}