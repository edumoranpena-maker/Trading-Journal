// Fuente única de las URLs de PulseX. Las claves son los ids de pestaña de App.jsx.
export const PATHS = {
  dashboard:"/overview", trades:"/trades", analisis:"/stats",
  analytics:"/analytics", reportes:"/reports", backtesting:"/backtesting",
};
export const SECTION_SLUGS = ["rules","journal","performance","evaluation","simulation"];
export const sessionPath = (id, section = "rules") => `${PATHS.backtesting}/sessions/${encodeURIComponent(id)}/${section}`;

export const tradePath = (sessionId, tradeId) => `${PATHS.backtesting}/sessions/${encodeURIComponent(sessionId)}/trades/${encodeURIComponent(tradeId)}`;

// Devuelve { tab, sessionId, section, tradeId }. tab = null → la URL no existe.
export function parsePath(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  const tab = Object.keys(PATHS).find(k => PATHS[k] === `/${parts[0] || ""}`) || null;
  if (parts.length <= 1) return { tab };
  const [, kind, sessionId, section, extra, rest] = parts;
  if (tab === "backtesting" && kind === "sessions" && section === "trades" && extra && !rest)
    return { tab, sessionId, section:"journal", tradeId:extra };
  const valid = tab === "backtesting" && kind === "sessions" && sessionId && !extra
    && (!section || SECTION_SLUGS.includes(section));
  return valid ? { tab, sessionId, section } : { tab:null };
}
