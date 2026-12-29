export function getTodayIso() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function addDaysIso(isoDate, days) {
  const base = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  base.setDate(base.getDate() + days);
  const offsetMs = base.getTimezoneOffset() * 60000;
  return new Date(base.getTime() - offsetMs).toISOString().slice(0, 10);
}
