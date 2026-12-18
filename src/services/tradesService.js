// src/services/tradesService.js
// ─────────────────────────────────────────────────────────────────────────────
// Toda la comunicación con Supabase para la tabla `trades`.
// Los hooks y componentes NUNCA tocan supabase directamente.
// Retorna siempre { data, error } para manejo uniforme.
// ─────────────────────────────────────────────────────────────────────────────
import { supabase } from "../lib/supabaseClient";

const TABLE = "trades";

// ── Normalización ────────────────────────────────────────────────────────────
// Convierte la fila de Supabase (snake_case) al shape que usa la UI.
function normalize(row) {
  return {
    id:            row.id,
    date:          row.date,                      // "YYYY-MM-DD" — string puro, sin parsear
    hora:          row.hora          ?? "",
    pair:          row.pair,
    mercado:       row.mercado,
    sesion:        row.sesion,
    capital:       parseFloat(row.capital),
    rr:            parseFloat(row.rr),
    pnl:           parseFloat(row.pnl),
    setup:         row.setup,
    ejecutado:     row.ejecutado,
    validez:       row.validez,
    confluencias:  row.confluencias  ?? [],
    estado_mental: row.estado_mental ?? "",
    link:          row.link          ?? "",
    notas:         row.notas         ?? "",
    tags:          row.tags          ?? [],
    direction:     row.direction     ?? null, // "short" | "long" | null — trades antiguos no tienen dirección
    ejecucion:     row.ejecucion     ?? (row.ejecutado ? "yes" : "no"),   // "yes" | "no" | "no_entry" (ejecutado = ejecucion === "yes")
    modelo:        row.modelo        ?? "",
    mfe:           row.mfe         == null ? null : parseFloat(row.mfe),
    mae:           row.mae         == null ? null : parseFloat(row.mae),
    entry_price:   row.entry_price == null ? null : parseFloat(row.entry_price),
    exit_price:    row.exit_price  == null ? null : parseFloat(row.exit_price),
    exit_time:     row.exit_time ? String(row.exit_time).slice(0, 5) : "",
    journey:       row.journey       ?? [],
    created_at:    row.created_at,
    updated_at:    row.updated_at,
  };
}

// Prepara el payload para Supabase desde el shape de la UI.
function toPayload(trade) {
  const num = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
  const ejecucion = ["yes", "no", "no_entry"].includes(trade.ejecucion) ? trade.ejecucion : (trade.ejecutado ? "yes" : "no");
  const noEntry = ejecucion === "no_entry";
  const capital = num(trade.capital) ?? 0;          // capital y R son opcionales: sin dato valen 0
  const rr      = noEntry ? 0 : (num(trade.rr) ?? 0);
  return {
    date:          trade.date,
    hora:          trade.hora          || null,
    pair:          trade.pair,
    mercado:       trade.mercado,
    sesion:        trade.sesion,
    capital,
    rr,
    // PnL se recalcula aquí para evitar inconsistencias desde la UI
    pnl:           parseFloat((rr * capital).toFixed(2)),
    setup:         trade.setup,
    ejecutado:     ejecucion === "yes",
    ejecucion,
    validez:       Number(trade.validez),
    confluencias:  trade.confluencias  ?? [],
    estado_mental: trade.estado_mental || null,
    link:          trade.link          || null,
    notas:         trade.notas         || null,
    tags:          trade.tags          ?? [],
    direction:     trade.direction === "short" || trade.direction === "long" ? trade.direction : null,
    modelo:        (trade.modelo || "").trim(),
    mfe:           noEntry ? null : num(trade.mfe),
    mae:           noEntry ? null : num(trade.mae),
    entry_price:   noEntry ? null : num(trade.entry_price),
    exit_price:    noEntry ? null : num(trade.exit_price),
    exit_time:     noEntry ? null : (trade.exit_time || null),
    journey:       noEntry ? [] : (Array.isArray(trade.journey) ? trade.journey : []),
  };
}

// ── READ ─────────────────────────────────────────────────────────────────────

/**
 * Carga todos los trades, con filtros opcionales.
 * @param {{ pair?, setup?, mercado?, sesion?, from?, to? }} filters
 */
export async function fetchTrades(filters = {}) {
  let q = supabase
    .from(TABLE)
    .select("*")
    .order("date", { ascending: false })
    .order("hora", { ascending: false, nullsFirst: false });

  if (filters.pair)    q = q.ilike("pair",    `%${filters.pair}%`);
  if (filters.setup)   q = q.eq("setup",      filters.setup);
  if (filters.mercado) q = q.eq("mercado",    filters.mercado);
  if (filters.sesion)  q = q.eq("sesion",     filters.sesion);
  if (filters.from)    q = q.gte("date",      filters.from);
  if (filters.to)      q = q.lte("date",      filters.to);

  const { data, error } = await q;
  if (error) return { data: null, error };
  return { data: data.map(normalize), error: null };
}

export async function fetchTradeById(id) {
  const { data, error } = await supabase
    .from(TABLE).select("*").eq("id", id).single();
  if (error) return { data: null, error };
  return { data: normalize(data), error: null };
}

// ── CREATE ───────────────────────────────────────────────────────────────────

export async function createTrade(tradeData) {
  const { data, error } = await supabase
    .from(TABLE)
    .insert(toPayload(tradeData))
    .select()
    .single();
  if (error) return { data: null, error };
  return { data: normalize(data), error: null };
}

// ── UPDATE ───────────────────────────────────────────────────────────────────

export async function updateTrade(id, updates) {
  const payload = toPayload(updates);
  const { data, error } = await supabase
    .from(TABLE)
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) return { data: null, error };
  return { data: normalize(data), error: null };
}

// ── DELETE ───────────────────────────────────────────────────────────────────

export async function deleteTrade(id) {
  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  return { error };
}

export async function deleteTrades(ids) {
  const { error } = await supabase.from(TABLE).delete().in("id", ids);
  return { error };
}

// ── BULK INSERT (migración de datos de muestra) ───────────────────────────────

export async function bulkCreateTrades(tradesArray) {
  const payloads = tradesArray.map(toPayload);
  const { data, error } = await supabase
    .from(TABLE).insert(payloads).select();
  if (error) return { data: null, error };
  return { data: data.map(normalize), error: null };
}
