// Validez en Trades y Stats: 1–5 estrellas (se guarda y se muestra en estrellas; ya no hay puntos).
// Un trade es "válido" con 4 o 5 estrellas. 0 / vacío / inválido = sin validez (no válido).
// Backtesting no usa este archivo: maneja su propia validez.
export const VALID_MIN_STARS = 4;
export const isValidStars = n => Number(n) >= VALID_MIN_STARS;
