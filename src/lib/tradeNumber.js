// Número de registro de un trade: posición por orden de registro (created_at). Lo comparten Trades y Backtesting.
// Fecha y hora solo desempatan cargas en bloque, que comparten el mismo created_at.
const cmp = key => (x, y) => String(x[key] || "").localeCompare(String(y[key] || ""));
const byCreated = cmp("created_at"), byDate = cmp("date"), byHour = cmp("hora");

export const numbering = trades => new Map([...trades]
  .sort((x, y) => byCreated(x, y) || byDate(x, y) || byHour(x, y))
  .map((t, i) => [t.id, i + 1]));
export const tradeLabel = number => `Trade #${String(number).padStart(3, "0")}`;
