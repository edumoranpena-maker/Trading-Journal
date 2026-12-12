// Logotipos de instrumentos. Solo se muestra una imagen cuando existe una fuente real, verificada y con licencia
// de reutilización: se añade aquí  TICKER: "ruta o import de la imagen". Nunca se inventan ni se simulan logotipos.
// Sin entrada, la ficha muestra únicamente el ticker en tipografía limpia.
// Estado de la investigación (diciembre de 2026):
//  · Forex: no existe un logotipo propio del par. TradingView lo representa con dos banderas superpuestas.
//  · Oro e índices: solo en el CDN de TradingView (no licenciado para reutilizar) o como marcas de sus propietarios.
//  · Criptomonedas: el paquete CC0 "cryptocurrency-icons" (spothq) sí tiene imágenes reales (no añadido todavía).
export const INSTRUMENT_LOGOS = {};

export const tickerOf = pair => String(pair || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
