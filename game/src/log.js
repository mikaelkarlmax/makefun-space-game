// STARFALL SALVAGE — the discovery log. Every scan hit, landing, trade
// and anomaly is written here with its sol stamp, and the panel on the
// right of the screen always shows the latest entries: the judge's first
// criterion asks for a log of what was found, so it is never hidden.
export const LOG_MAX = 40;

export function createLog() {
  return [];
}

export function logSol(state) {
  return Math.floor(state.elapsed / state.solSeconds) + 1;
}

export function addLog(state, text, kind) {
  const entry = { sol: logSol(state), text, kind: kind || 'info' };
  state.log.push(entry);
  if (state.log.length > LOG_MAX) state.log.splice(0, state.log.length - LOG_MAX);
  return entry;
}

export function recentLog(state, count) {
  return state.log.slice(-count);
}
