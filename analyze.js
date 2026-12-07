export function createReport({ minStatus = 100, top = 5 } = {}) {
  const routes = new Map();
  let matched = 0;
  let errors = 0;
  let skipped = 0;

  return {
    add(line) {
      if (!line.trim()) return;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        skipped += 1;
        return;
      }

      if (!entry || typeof entry.path !== "string" || !entry.path.startsWith("/") ||
          !Number.isInteger(entry.status) || entry.status < 100 || entry.status > 599 ||
          !Number.isFinite(entry.durationMs) || entry.durationMs < 0) {
        skipped += 1;
        return;
      }
      if (entry.status < minStatus) return;
      const path = entry.path.split("?", 1)[0];
      const route = routes.get(path) ?? { path, requests: 0, errors: 0, duration: 0 };
      route.requests += 1;
      route.duration += entry.durationMs;
      matched += 1;
      if (entry.status >= 500) {
        route.errors += 1;
        errors += 1;
      }
      routes.set(path, route);
    },
    finish() {
      const busiest = [...routes.values()]
        .sort((a, b) => b.requests - a.requests || b.errors - a.errors || a.path.localeCompare(b.path, "en"))
        .slice(0, top)
        .map(({ duration, ...route }) => ({
          ...route,
          averageMs: Math.round(duration / route.requests * 10) / 10
        }));
      return { matched, errors, skipped, routes: busiest };
    }
  };
}

export function formatReport(report) {
  const lines = [
    `Requests: ${report.matched}  Server errors: ${report.errors}  Invalid lines: ${report.skipped}`
  ];
  if (!report.routes.length) return lines.join("\n");
  lines.push("", "REQUESTS   5XX   AVG MS   ROUTE");
  for (const route of report.routes) {
    const path = route.path.replace(/[\u0000-\u001f\u007f-\u009f]/g, "");
    lines.push([String(route.requests).padStart(8), String(route.errors).padStart(5),
      String(route.averageMs).padStart(8), "  " + path].join(" "));
  }
  return lines.join("\n");
}
