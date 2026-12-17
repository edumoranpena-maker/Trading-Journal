import { useState, useEffect, useCallback, useRef, memo, useSyncExternalStore } from "react";
import { saveRules } from "../services/backtestingService";
import { rulesRes } from "../lib/backtestingStore";
import { confirmAction } from "../lib/confirm";
import { getDraft, saveDraft, dropDraft } from "../lib/persist";

const EMPTY = { strategy_description:"", market_conditions:"", execution:"", risk:{}, market_checklist:[], execution_checklist:[] };
// Los borradores viven en localStorage (lib/persist): sobreviven a recargas y no caducan.
const draftId = sessionId => `rules:${sessionId}`;
// Las escrituras van en cola para que una respuesta antigua no pise a una nueva.
let queue = Promise.resolve();
const persist = (id, value) => (queue = queue.then(() => saveRules(id, value)));

const swap = (list, from, step) => {
  const next = [...list];
  [next[from], next[from + step]] = [next[from + step], next[from]];
  return next;
};

// Las reglas guardadas se leen del store compartido (una sola consulta por sesión mientras dure el contexto);
// `theme` solo hace que memo() vuelva a pintar al cambiar de tema (G es un objeto mutable de módulo).
export default memo(function BacktestingRules({ G, lang, sessionId, onSaved }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [rules, setRules] = useState(null);   // versión guardada (modo lectura)
  const [draft, setDraft] = useState(null);   // != null → modo edición
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const confirmed = useRef(null);
  const [stale, setStale] = useState(null);
  const seq = useRef(0), saving = useRef(0), [tick, setTick] = useState(0);
  // Cambios de otro dispositivo: el store ya los trae. Si no hay nada sin guardar se adoptan en el sitio (sin remontar ni mover
  // el scroll); con edición en curso NO se toca lo local: se avisa, y guardar pide confirmación antes de pisar lo remoto.
  const remote = useSyncExternalStore(rulesRes.subscribe, () => rulesRes.get(sessionId)).data;
  const ts = v => Date.parse(v) || 0;
  const newer = !!(remote && confirmed.current && (remote.updated_at || "") !== (confirmed.current.updated_at || "") && ts(remote.updated_at) >= ts(confirmed.current.updated_at));
  useEffect(() => {
    if (!newer || draft !== null || saving.current) return;
    const saved = { ...EMPTY, ...remote };
    confirmed.current = saved; setRules(saved);
  }, [remote, draft, tick]);
  const conflict = newer && draft !== null;

  const load = useCallback(async ({ force = false } = {}) => {
    setError(null);
    await queue;
    let entry = rulesRes.get(sessionId);
    if (force || entry.data === undefined) entry = await rulesRes.load(sessionId, { force:true });
    const { data, error } = entry;
    if (data === undefined) return setError(error);
    const saved = { ...EMPTY, ...data };
    confirmed.current = saved; setRules(saved);
    const d = getDraft(draftId(sessionId));
    // Un borrador hecho sobre otra versión guardada no se aplica sin permiso del usuario.
    if (d && d.base === (saved.updated_at || "")) setDraft(d.value); else { setStale(d); setDraft(null); }
  }, [sessionId]);
  useEffect(() => { load(); }, [load]);

  // Marcar y reordenar en modo lectura se guarda al momento.
  async function quickSave(patch) {
    const next = { ...rules, ...patch };
    const n = ++seq.current;
    setRules(next); setError(null); saving.current++;
    const { data, error } = await persist(sessionId, next);
    saving.current--;
    if (error) setError(error);
    else { confirmed.current = data; rulesRes.setData(sessionId, data); onSaved(data.updated_at); }
    if (n === seq.current) { setRules(confirmed.current); setTick(t => t + 1); }
  }

  const change = patch => {
    const next = { ...draft, ...patch };
    saveDraft(draftId(sessionId), confirmed.current.updated_at || "", next); setDraft(next);
  };
  const stopEditing = () => { dropDraft(draftId(sessionId)); setDraft(null); setStale(null); setError(null); };
  const cancel = async () => { if (getDraft(draftId(sessionId)) && !(await confirmAction({ message:L("¿Descartar los cambios sin guardar?", "Discard unsaved changes?"), confirmLabel:L("Descartar", "Discard") }))) return; stopEditing(); };

  async function save() {
    if (conflict && !(await confirmAction({ title:L("Estas reglas cambiaron en otro dispositivo","These rules changed on another device"), message:L("Si guardas ahora, tus cambios sustituirán a los que se hicieron allí.","If you save now, your changes will replace the ones made there."), confirmLabel:L("Guardar y sobrescribir","Save and overwrite") }))) return;
    setBusy(true); setError(null);
    const clean = list => list.map(i => ({ ...i, text:i.text.trim() })).filter(i => i.text);
    const { data, error } = await persist(sessionId, { ...draft, market_checklist:clean(draft.market_checklist), execution_checklist:clean(draft.execution_checklist) });
    setBusy(false);
    if (error) return setError(error);
    confirmed.current = data; rulesRes.setData(sessionId, data); setRules(data); stopEditing(); onSaved(data.updated_at);
  }

  const editing = draft !== null;
  const doc = draft || rules;
  const bare = { background:"none", border:"none", padding:0, cursor:"pointer", color:G.textMuted, fontFamily:G.fontUI, fontSize:12 };
  const ghost = { ...bare, color:G.textSec, border:`1px solid ${G.border}`, borderRadius:7, padding:"9px 18px" };
  const primary = { ...ghost, background:G.accent, borderColor:G.accent, color:G.bg, fontFamily:G.fontDisplay, fontWeight:500 };
  const inp = { background:G.bg, border:`1px solid ${G.border}`, borderRadius:6, padding:"8px 11px", color:G.textPrimary, fontSize:12, width:"100%", outline:"none", fontFamily:G.fontUI };
  const prose = { fontSize:13, lineHeight:1.75, whiteSpace:"pre-wrap", overflowWrap:"anywhere" };
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, margin:"10px 0" }}>{error}</div>;

  if (!doc) return error
    ? <>{errorBox}<button style={ghost} onClick={() => load({ force:true })}>{L("Reintentar","Retry")}</button></>
    : <p role="status" style={{ fontSize:12, color:G.textSec, padding:20 }}>{L("Cargando reglas…","Loading rules…")}</p>;

  const empty = <p style={{ fontSize:12, color:G.textMuted }}>{L("Aún sin contenido. Pulsa Edit para completar estas reglas.","Nothing here yet. Press Edit to write these rules.")}</p>;
  const icon = (label, text, onClick, disabled) => (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      style={{ ...bare, width:26, height:28, opacity:disabled ? 0.25 : 1, cursor:disabled ? "default" : "pointer" }}>{text}</button>
  );

  const checklist = key => {
    const items = doc[key];
    const update = next => editing ? change({ [key]:next }) : quickSave({ [key]:next });
    const edit = (id, patch) => update(items.map(i => i.id === id ? { ...i, ...patch } : i));
    return <div style={{ marginTop:12 }}>
      {items.map((item, n) => {
        const box = <span aria-hidden="true" style={{ flex:"0 0 15px", height:15, marginTop:3, borderRadius:4, border:`1px solid ${item.checked ? G.accent : G.textMuted}`, background:item.checked ? G.accent : "transparent", color:G.bg, fontSize:11, lineHeight:"13px", textAlign:"center" }}>{item.checked ? "✓" : ""}</span>;
        return <div key={item.id} style={{ display:"flex", flexWrap:"wrap", alignItems:"flex-start", gap:8, padding:"3px 0" }}>
          {editing
            ? <input aria-label={L("Condición","Condition")} value={item.text} onChange={e => edit(item.id, { text:e.target.value })} placeholder={L("Condición…","Condition…")} style={{ ...inp, flex:"1 1 200px", width:"auto" }}/>
            : <button type="button" role="checkbox" aria-checked={!!item.checked} onClick={() => edit(item.id, { checked:!item.checked })}
                style={{ ...bare, display:"flex", gap:10, flex:"1 1 0", minWidth:0, textAlign:"left", color:G.textPrimary }}>
                {box}<span style={prose}>{item.text}
                  {item.required && <span style={{ marginLeft:8, fontSize:10, color:G.textMuted }}>Mandatory</span>}</span>
              </button>}
          <div style={{ display:"flex", alignItems:"center", gap:2, marginLeft:"auto" }}>
            {editing && <button type="button" onClick={() => edit(item.id, { required:!item.required })} title={L("Cambiar clasificación","Change classification")}
              style={{ ...bare, fontSize:10, width:70, color:item.required ? G.accent : G.textMuted }}>{item.required ? "Mandatory" : "Optional"}</button>}
            {icon(L("Subir","Move up"), "↑", () => update(swap(items, n, -1)), n === 0)}
            {icon(L("Bajar","Move down"), "↓", () => update(swap(items, n, 1)), n === items.length - 1)}
            {editing && icon(L("Eliminar","Delete"), "✕", () => update(items.filter(i => i.id !== item.id)))}
          </div>
        </div>;
      })}
      {editing && <button type="button" style={{ ...bare, color:G.accent, marginTop:8 }}
        onClick={() => update([...items, { id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`, text:"", required:true }])}>+ {L("Añadir elemento","Add item")}</button>}
    </div>;
  };

  const section = (title, key, listKey, placeholder) => (
    <section style={{ padding:"22px 0", borderTop:`1px solid ${G.border}` }}>
      <h2 style={{ fontFamily:G.fontDisplay, fontSize:15, fontWeight:600, marginBottom:10 }}>{title}</h2>
      {editing
        ? <textarea aria-label={title} rows={5} placeholder={placeholder} value={doc[key]} onChange={e => change({ [key]:e.target.value })} style={{ ...inp, resize:"vertical", lineHeight:1.6, fieldSizing:"content", minHeight:110 }}/>
        : doc[key].trim() ? <p style={prose}>{doc[key]}</p>
        : !(listKey && doc[listKey].length) && empty}
      {listKey && checklist(listKey)}
    </section>
  );

  const riskFields = [
    ["risk_per_trade", L("Riesgo por operación","Risk per trade")],
    ["target_rr", L("RR objetivo","Target RR")],
    ["loss_limits", L("Límites de pérdida","Loss limits")],
    ["break_even", L("Reglas de break-even","Break-even rules")],
    ["partials", L("Gestión de parciales","Partials management")],
  ];
  const risk = editing ? riskFields : riskFields.filter(([k]) => doc.risk[k]?.trim());

  return <fieldset disabled={busy} style={{ border:"none", minWidth:0 }}>
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:24, padding:"16px 22px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10, paddingBottom:12 }}>
        <span style={{ fontSize:11, color:G.textMuted }}>{editing ? L("Editando reglas","Editing rules") : "Rules"}</span>
        {!editing && <button type="button" style={ghost} onClick={() => { setError(null); setDraft(rules); }}>Edit</button>}
      </div>
      {!editing && errorBox}
      {conflict && <div role="status" style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:10, background:G.surface, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 14px", fontSize:12, color:G.textSec, marginBottom:10 }}>
        <span style={{ flex:"1 1 220px" }}>{L("Estas reglas se modificaron en otro dispositivo. Tus cambios sin guardar se conservan.","These rules were changed on another device. Your unsaved changes are kept.")}</span>
        <button type="button" style={{ ...ghost, padding:"6px 12px" }} onClick={async () => { if (await confirmAction({ title:L("¿Cargar la versión nueva?","Load the new version?"), message:L("Se descartarán tus cambios sin guardar.","Your unsaved changes will be discarded."), confirmLabel:L("Descartar mis cambios","Discard my changes") })) stopEditing(); }}>{L("Cargar la versión nueva","Load the new version")}</button>
      </div>}
      {!editing && stale && <div role="status" style={{ background:G.yellowDim, color:G.yellow, borderRadius:10, padding:"10px 14px", fontSize:11, marginBottom:10 }}>
        {L("Hay un borrador sin guardar de una versión anterior de estas reglas.", "There is an unsaved draft of an older version of these rules.")}{" "}
        <button type="button" style={{ ...bare, color:G.yellow, textDecoration:"underline", fontSize:11 }} onClick={() => { setDraft(stale.value); setStale(null); }}>{L("Recuperar", "Restore")}</button>{" · "}
        <button type="button" style={{ ...bare, color:G.yellow, textDecoration:"underline", fontSize:11 }} onClick={async () => { if (await confirmAction({ message:L("¿Descartar el borrador?", "Discard the draft?"), confirmLabel:L("Descartar", "Discard") })) stopEditing(); }}>{L("Descartar", "Discard")}</button></div>}
      {section("Strategy Description", "strategy_description", null, L("Lógica general de la estrategia…","Overall strategy logic…"))}
      {section("Market Conditions", "market_conditions", "market_checklist", L("Condiciones para validar contexto y setup…","Conditions that validate context and setup…"))}
      {section("Execution", "execution", "execution_checklist", L("Confirmaciones, entrada, SL, TP…","Confirmations, entry, SL, TP…"))}
      <section style={{ padding:"22px 0 6px", borderTop:`1px solid ${G.border}` }}>
        <h2 style={{ fontFamily:G.fontDisplay, fontSize:15, fontWeight:600, marginBottom:10 }}>Risk Management</h2>
        {!risk.length ? empty : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))", gap:16 }}>
          {risk.map(([key, label]) => <label key={key} style={{ fontSize:11, color:G.textMuted }}>{label}
            {editing
              ? <textarea rows={2} value={doc.risk[key] || ""} onChange={e => change({ risk:{ ...doc.risk, [key]:e.target.value } })} style={{ ...inp, marginTop:4, resize:"vertical" }}/>
              : <div style={{ ...prose, color:G.textPrimary }}>{doc.risk[key]}</div>}
          </label>)}
        </div>}
      </section>
    </div>
    {editing && <div style={{ position:"sticky", bottom:0, background:G.bg, padding:"10px 0" }}>
      {errorBox}
      <div style={{ display:"flex", justifyContent:"flex-end", gap:10 }}>
        <button type="button" style={ghost} onClick={cancel}>Cancel</button>
        <button type="button" style={primary} onClick={save}>{busy ? L("Guardando…","Saving…") : "Save"}</button>
      </div>
    </div>}
  </fieldset>;
});
