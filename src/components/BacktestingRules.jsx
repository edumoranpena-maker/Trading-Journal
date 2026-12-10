import { useState, useEffect, useCallback } from "react";
import { fetchRules, saveRules } from "../services/backtestingService";

const EMPTY = { strategy_description:"", market_conditions:"", execution:"", risk:{}, market_checklist:[], execution_checklist:[] };
// Cambios sin guardar por sesión: no se pierden al cambiar de pestaña.
const drafts = new Map();
window.addEventListener("beforeunload", e => { if (drafts.size) { e.preventDefault(); e.returnValue = ""; } });

export default function BacktestingRules({ G, lang, sessionId, onSaved }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [rules, setRules] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const draft = drafts.get(sessionId);
    if (draft) { setRules(draft); setDirty(true); return; }
    const { data, error } = await fetchRules(sessionId);
    if (error) setError(error); else setRules({ ...EMPTY, ...data });
  }, [sessionId]);
  useEffect(() => { load(); }, [load]);

  const change = patch => {
    const next = { ...rules, ...patch };
    drafts.set(sessionId, next); setRules(next); setDirty(true);
  };

  async function save() {
    setBusy(true); setError(null);
    const clean = list => list.map(i => ({ ...i, text:i.text.trim() })).filter(i => i.text);
    const { data, error } = await saveRules(sessionId, { ...rules, market_checklist:clean(rules.market_checklist), execution_checklist:clean(rules.execution_checklist) });
    setBusy(false);
    if (error) return setError(error);
    drafts.delete(sessionId); setRules(data); setDirty(false); onSaved(data.updated_at);
  }

  const card = { background:G.surface, border:`1px solid ${G.border}`, borderRadius:24, padding:20, marginBottom:10 };
  const inp = { background:G.bg, border:`1px solid ${G.border}`, borderRadius:6, padding:"8px 11px", color:G.textPrimary, fontSize:12, width:"100%", outline:"none", fontFamily:G.fontUI };
  const small = { background:"none", color:G.textSec, border:`1px solid ${G.border}`, borderRadius:7, padding:"7px 11px", cursor:"pointer", fontSize:11 };
  const title = { fontSize:14, fontWeight:500, marginBottom:10 };
  const errorBox = <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;

  if (!rules) return error
    ? <>{errorBox}<button style={small} onClick={load}>{L("Reintentar","Retry")}</button></>
    : <p role="status" style={{ ...card, fontSize:12, color:G.textSec }}>{L("Cargando reglas…","Loading rules…")}</p>;

  const area = (key, label, placeholder) => (
    <textarea aria-label={label} rows={5} placeholder={placeholder} value={rules[key]} onChange={e => change({ [key]:e.target.value })}
      style={{ ...inp, resize:"vertical", lineHeight:1.6, fieldSizing:"content", minHeight:110 }}/>
  );

  const checklist = key => {
    const items = rules[key];
    const set = next => change({ [key]:next });
    const edit = (id, patch) => set(items.map(i => i.id === id ? { ...i, ...patch } : i));
    const move = (from, step) => {
      const next = [...items];
      [next[from], next[from + step]] = [next[from + step], next[from]];
      set(next);
    };
    const icon = (label, text, onClick, disabled) => (
      <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} style={{ ...small, padding:"6px 9px", opacity:disabled ? 0.3 : 1 }}>{text}</button>
    );
    return <div style={{ marginTop:12 }}>
      {items.map((item, n) => (
        <div key={item.id} style={{ display:"flex", flexWrap:"wrap", gap:6, alignItems:"center", padding:"6px 0", borderTop:`1px solid ${G.border}` }}>
          <input aria-label={L("Elemento","Item")} value={item.text} onChange={e => edit(item.id, { text:e.target.value })} placeholder={L("Condición…","Condition…")} style={{ ...inp, flex:"1 1 200px", width:"auto" }}/>
          <div style={{ display:"flex", gap:4, marginLeft:"auto" }}>
            <button type="button" aria-pressed={item.required} onClick={() => edit(item.id, { required:!item.required })}
              style={{ ...small, minWidth:92, color:item.required ? G.accent : G.textMuted, background:item.required ? G.accentDim : "none" }}>{item.required ? L("Obligatorio","Required") : L("Opcional","Optional")}</button>
            {icon(L("Subir","Move up"), "↑", () => move(n, -1), n === 0)}
            {icon(L("Bajar","Move down"), "↓", () => move(n, 1), n === items.length - 1)}
            {icon(L("Eliminar","Delete"), "✕", () => set(items.filter(i => i.id !== item.id)))}
          </div>
        </div>
      ))}
      <button type="button" style={{ ...small, marginTop:6 }} onClick={() => set([...items, { id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`, text:"", required:true }])}>
        + {items.length ? L("Añadir elemento","Add item") : L("Incorporar checklist","Add checklist")}</button>
    </div>;
  };

  const riskFields = [
    ["risk_per_trade", L("Riesgo por operación","Risk per trade")],
    ["target_rr", L("RR objetivo","Target RR")],
    ["loss_limits", L("Límites de pérdida","Loss limits")],
    ["break_even", L("Reglas de break-even","Break-even rules")],
    ["partials", L("Gestión de parciales","Partials management")],
  ];

  return <fieldset disabled={busy} style={{ border:"none", minWidth:0 }}>
    <section style={card}>
      <h2 style={title}>Strategy Description</h2>
      {area("strategy_description", "Strategy Description", L("Lógica general de la estrategia…","Overall strategy logic…"))}
    </section>
    <section style={card}>
      <h2 style={title}>Market Conditions</h2>
      {area("market_conditions", "Market Conditions", L("Condiciones para validar contexto y setup…","Conditions that validate context and setup…"))}
      {checklist("market_checklist")}
    </section>
    <section style={card}>
      <h2 style={title}>Execution</h2>
      {area("execution", "Execution", L("Confirmaciones, entrada, SL, TP…","Confirmations, entry, SL, TP…"))}
      {checklist("execution_checklist")}
    </section>
    <details style={card} open={Object.values(rules.risk).some(Boolean) || undefined}>
      <summary style={{ ...title, marginBottom:0, cursor:"pointer" }}>Risk Management <span style={{ color:G.textMuted, fontSize:11 }}>({L("opcional","optional")})</span></summary>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))", gap:10, marginTop:14 }}>
        {riskFields.map(([key, label]) => <label key={key} style={{ fontSize:11, color:G.textSec }}>{label}
          <textarea rows={2} value={rules.risk[key] || ""} onChange={e => change({ risk:{ ...rules.risk, [key]:e.target.value } })} style={{ ...inp, marginTop:4, resize:"vertical" }}/></label>)}
      </div>
    </details>
    {error && errorBox}
    <div style={{ display:"flex", gap:12, alignItems:"center", justifyContent:"flex-end", flexWrap:"wrap", position:"sticky", bottom:0, background:G.bg, padding:"10px 0" }}>
      <span role="status" style={{ fontSize:11, color:dirty ? G.yellow : G.textMuted }}>{dirty ? L("Cambios sin guardar","Unsaved changes") : rules.updated_at ? L("Guardado","Saved") : L("Sin reglas todavía","No rules yet")}</span>
      <button type="button" onClick={save} disabled={!dirty || busy} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontWeight:500, fontSize:12, opacity:dirty ? 1 : 0.5 }}>
        {busy ? L("Guardando…","Saving…") : L("Guardar reglas","Save rules")}</button>
    </div>
  </fieldset>;
}
