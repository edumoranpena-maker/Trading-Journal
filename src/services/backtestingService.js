// Acceso a Supabase para `backtesting_sessions`. Retorna { data, error }.
import { supabase } from "../lib/supabaseClient";

const table = () => supabase.from("backtesting_sessions");
const FIELDS = ["name","trading_system","system_version","asset","start_date","end_date","to_present","status","initial_capital"];
const pick = o => Object.fromEntries(FIELDS.filter(k => k in o).map(k => [k, typeof o[k] === "string" ? o[k].trim() : o[k]]));

const WITH_COUNT = "*, backtesting_trades(count)";
const count = r => r?.backtesting_trades ? { ...r, trades_count:r.backtesting_trades[0]?.count ?? 0 } : r;

async function run(query) {
  try {
    const { data, error } = await query;
    if (!error) return { data: Array.isArray(data) ? data.map(count) : count(data), error: null };
    if (/initial_capital/.test(error.message || "")) return { data:null, error:"Falta ejecutar supabase/migrations/011_backtesting_sessions_initial_capital.sql" };
    const missing = error.code === "42P01" || error.code === "PGRST205" || error.code === "PGRST200";
    return { data: null, error: missing ? "Falta una tabla: ejecuta los archivos de supabase/migrations en orden." : error.message };
  } catch (e) { return { data: null, error: e.message }; }
}

export const fetchSessions = () => run(table().select(WITH_COUNT).order("updated_at", { ascending:false }));
export const createSession = s => run(table().insert(pick(s)).select(WITH_COUNT).single());
export const updateSession = (id, patch) => run(table().update(pick(patch)).eq("id", id).select(WITH_COUNT).single());
export const deleteSession = id => run(table().delete().eq("id", id).select().single());

const rulesTable = () => supabase.from("backtesting_rules");
const RULES = ["strategy_description","market_conditions","execution","risk","market_checklist","execution_checklist"];

// data = null si la sesión todavía no tiene reglas.
export const fetchRules = sessionId => run(rulesTable().select("*").eq("session_id", sessionId).maybeSingle());
export const saveRules = (sessionId, rules) => run(rulesTable()
  .upsert({ session_id:sessionId, ...Object.fromEntries(RULES.map(k => [k, rules[k]])) }, { onConflict:"session_id" })
  .select().single());

const trades = () => supabase.from("backtesting_trades");
const TRADE = ["date","hora","pair","sesion","capital","rr","mfe","mae","entry_price","exit_time","exit_price","journey","setup","modelo","validez","confluencias","ejecutado","direction"];

export const fetchTrades = sessionId => run(trades().select("*").eq("session_id", sessionId)
  .order("date", { ascending:false }).order("hora", { ascending:false }));
export const deleteTrade = id => run(trades().delete().eq("id", id).select().single());
export function saveTrade(sessionId, t) {
  const row = { ...Object.fromEntries(TRADE.map(k => [k, t[k]])), session_id:sessionId };
  return run((t.id ? trades().update(row).eq("id", t.id) : trades().insert(row)).select().single())
    .then(r => /validez/i.test(r.error || "") ? { ...r, error:"Falta ejecutar supabase/migrations/010_backtesting_trades_validez_5.sql" } : r);
}
