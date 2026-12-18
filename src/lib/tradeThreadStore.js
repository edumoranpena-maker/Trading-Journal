// Copia en memoria de los hilos de trades reales (misma mecánica que Backtesting, almacén propio).
import { createResource } from "./backtestingStore";
import { fetchThread } from "../services/tradeThreadService";
import { supabase } from "./supabaseClient";

export const tradeThreadsRes = createResource(tradeId => fetchThread(tradeId));
// Al cerrar sesión no debe quedar nada del usuario anterior en memoria.
supabase.auth.onAuthStateChange(event => { if (event === "SIGNED_OUT") tradeThreadsRes.clear(); });
