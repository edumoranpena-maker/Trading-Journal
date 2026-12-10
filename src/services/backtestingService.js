// Acceso a Supabase para `backtesting_sessions`. Retorna { data, error }.
import { supabase } from "../lib/supabaseClient";

const table = () => supabase.from("backtesting_sessions");
const FIELDS = ["name","trading_system","system_version","asset","rules_plan","start_date","end_date","to_present","status"];
const pick = o => Object.fromEntries(FIELDS.filter(k => k in o).map(k => [k, typeof o[k] === "string" ? o[k].trim() : o[k]]));

async function run(query) {
  try {
    const { data, error } = await query;
    if (!error) return { data, error: null };
    const missing = error.code === "42P01" || error.code === "PGRST205";
    return { data: null, error: missing ? "Falta la tabla: ejecuta supabase/migrations/001_backtesting_sessions.sql" : error.message };
  } catch (e) { return { data: null, error: e.message }; }
}

export const fetchSessions = () => run(table().select("*").order("updated_at", { ascending:false }));
export const createSession = s => run(table().insert(pick(s)).select().single());
export const updateSession = (id, patch) => run(table().update(pick(patch)).eq("id", id).select().single());
export const deleteSession = id => run(table().delete().eq("id", id).select().single());
