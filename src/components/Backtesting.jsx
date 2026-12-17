import { useState, useEffect, useCallback, useRef, memo } from "react";
import * as api from "../services/backtestingService";
import BacktestingRules from "./BacktestingRules";
import BacktestingJournal from "./BacktestingJournal";
import SessionShell from "./SessionShell";
import BacktestingTradeDocument from "./BacktestingTradeDocument";
import { getDraft, saveDraft, dropDraft } from "../lib/persist";
import { useOverlay } from "../lib/overlays";
import { confirmAction } from "../lib/confirm";
import MenuIcon from "./MenuIcon";
import { useNavigate } from "react-router";
import { sessionsRes, tradesRes, rulesRes, threadsRes, SESSIONS, useResource } from "../lib/backtestingStore";
import { useViewScroll, presetView } from "../lib/viewScroll";
import { startBacktestingRealtime } from "../lib/backtestingRealtime";
import { PATHS, SECTION_SLUGS, parsePath, sessionPath, tradePath } from "../routes";

const today = () => new Date().toLocaleDateString("en-CA");
const SECTIONS = ["Rules","Journal","Performance","Evaluation","Simulation"];
const EMPTY = { name:"", trading_system:"", system_version:"", asset:"", start_date:"", end_date:"", to_present:false };

// Backtesting se conserva montado (oculto) al salir a otra sección de DoersX; App.jsx lo libera al cumplirse el plazo de contexto.
//  · `active`: es la sección visible. Oculto no escucha gestos, teclado ni scroll globales.
//  · `loc`: ubicación a mostrar. Con Backtesting oculto es la última que tuvo, así que lo que se ve no cambia al navegar por otras secciones.
//  · `theme`: solo hace que memo() vuelva a pintar al cambiar de tema (G es un objeto mutable de módulo).
export default memo(function Backtesting({ G, lang, TradeForm, Avatar, avatar, active = true, loc, theme }) {
  const L = (es, en) => lang === "en" ? en : es;
  // Sesiones: una sola copia compartida en lib/backtestingStore; volver a Backtesting no la vuelve a pedir.
  const sessions = useResource(sessionsRes, SESSIONS);
  const list = sessions.data || [];
  const loading = sessions.data === undefined && !sessions.error;
  const loadError = sessions.data === undefined ? sessions.error : null;
  const load = () => sessionsRes.load(SESSIONS, { force:true });
  const patchSession = useCallback((id, fn) => sessionsRes.update(SESSIONS, l => l.map(s => s.id === id ? fn(s) : s)), []);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // La sesión, el apartado y el trade abiertos salen de la URL.
  const location = loc;
  const navigate = useNavigate();
  const navRef = useRef(navigate); navRef.current = navigate;
  const go = useCallback((...a) => navRef.current(...a), []);   // estable: los hijos memoizados no se repintan por cambios de ruta ajenos
  const here = useRef(location); here.current = location;
  const { sessionId:openId, section:slug, tradeId } = parsePath(location.pathname);
  const section = SECTIONS[Math.max(0, SECTION_SLUGS.indexOf(slug))];
  const docTab = new URLSearchParams(location.search).get("tab") || "data";
  const setSection = name => go(sessionPath(openId, name.toLowerCase()), { replace:true, state:location.state });
  // Los callbacks que reciben los hijos memoizados leen la ubicación vigente de `here` y no cambian de identidad.
  const openTrade = useCallback(t => { const id = parsePath(here.current.pathname).sessionId; go(tradePath(id, t.id), { state:{ from:sessionPath(id, "journal") } }); }, [go]);
  // Cada trade recorrido es una entrada del historial (Atrás/Adelante funcionan); «hops» permite volver al Journal de una vez.
  // `scrollY`: al retroceder con la transición continua se aterriza al final del documento anterior (donde estaba la capa).
  const goTrade = useCallback((id, scrollY = 0) => {
    const l = here.current, sid = parsePath(l.pathname).sessionId;
    if (scrollY > 0) presetView(`${sid}:trade:${id}:${new URLSearchParams(l.search).get("tab") || "data"}`, scrollY);
    go(tradePath(sid, id) + l.search, { state:{ ...l.state, hops:(l.state?.hops || 0) + 1, pxDepth:0 } });
  }, [go]);
  const closeTrade = useCallback(() => { const l = here.current, jp = sessionPath(parsePath(l.pathname).sessionId, "journal"), st = l.state; if (st?.from === jp) go(-1 - (st.pxDepth || 0) - (st.hops || 0)); else go(jp, { replace:true }); }, [go]);
  const setDocTab = useCallback(id => { const l = here.current; go(l.pathname + (id === "data" ? "" : `?tab=${id}`), { replace:true, state:l.state }); }, [go]);
  const openSession = id => go(sessionPath(id), { state:{ from:PATHS.backtesting } });
  // Si se llegó desde la lista, es un "atrás"; con enlace directo, va a la lista.
  const toList = () => location.state?.from === PATHS.backtesting ? go(-1) : go(PATHS.backtesting, { replace:true });
  const [form, setForm] = useState(null);       // null = cerrado
  const [removing, setRemoving] = useState(null);

  // Sincronización en tiempo real: una sola suscripción para toda la sección, también mientras está oculta (así al volver los
  // datos ya están al día). Se libera al desmontarse Backtesting.
  useEffect(() => startBacktestingRealtime(), []);

  // Scroll: una posición por vista (lista, Rules, Journal, cada pestaña de cada trade). Ver lib/viewScroll.
  useViewScroll(active ? (!openId ? "list" : tradeId ? `${openId}:trade:${tradeId}:${docTab}` : `${openId}:${section}`) : null);
  // Apartados visitados de la sesión abierta: se montan al entrar y se conservan (ocultos) mientras la sesión siga abierta.
  const seen = useRef({ id:null, set:new Set() });
  if (seen.current.id !== openId) seen.current = { id:openId, set:new Set() };
  seen.current.set.add(section);
  // El fade de entrada de la lista no debe repetirse cada vez que la sección vuelve a mostrarse.
  const [intro, setIntro] = useState(true);
  useEffect(() => { if (!openId) setIntro(true); }, [!!openId]);

  useEffect(() => { setForm(null); setRemoving(null); setError(null); }, [openId]);
  useEffect(() => { if (active && openId && !slug) go(sessionPath(openId), { replace:true, state:location.state }); }, [active, openId, slug]);

  // Borrador del formulario de sesión: se guarda al escribir y solo se borra al guardar o descartar.
  const formLast = useRef(null), formBase = useRef(null), formKey = f => `session:${f.id || "new"}`;
  const dirtyForm = () => form && JSON.stringify(form) !== JSON.stringify(formBase.current);
  async function openForm(base) {
    const d = getDraft(formKey(base)), same = d && d.base === JSON.stringify(base);
    formBase.current = { ...base };
    const use = d && (same || await confirmAction({ message:L("Hay un borrador de esta sesión de una versión anterior. ¿Recuperarlo?", "There is a draft from an older version of this session. Restore it?"), confirmLabel:L("Recuperar", "Restore"), cancelLabel:L("No", "No"), danger:false }));
    formLast.current = JSON.stringify(use ? d.value : base);   // abrir sin modificar no renueva el plazo
    setForm(use ? d.value : { ...base });
  }
  useEffect(() => {
    if (!form || JSON.stringify(form) === formLast.current) return;
    formLast.current = JSON.stringify(form);
    if (dirtyForm()) saveDraft(formKey(form), JSON.stringify(formBase.current), form);
  }, [form]);
  const leaveForm = () => { if (form) dropDraft(formKey(form)); setForm(null); setError(null); };
  const closeForm = () => {
    if (!dirtyForm()) return leaveForm();
    confirmAction({ message:L("¿Descartar los cambios sin guardar?", "Discard unsaved changes?"), confirmLabel:L("Descartar", "Discard") }).then(ok => ok && leaveForm());
    return false;   // el formulario sigue abierto hasta que se confirme
  };
  useOverlay(!!form, () => busy ? false : closeForm());   // Atrás cierra el modal sin salir de la sesión
  useOverlay(!!removing, () => { if (busy) return false; setRemoving(null); setError(null); });
  const close = () => { if (busy) return; if (form) closeForm(); else { setRemoving(null); setError(null); } };
  useEffect(() => {
    if (!active) return;
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  async function mutate(request, apply) {
    setBusy(true); setError(null);
    const { data, error } = await request;
    setBusy(false);
    if (error) return setError(error);
    apply(data);
  }
  const replace = row => sessionsRes.update(SESSIONS, l => [row, ...l.filter(s => s.id !== row.id)]);

  async function save(e) {
    e.preventDefault();
    const f = { ...form, end_date: form.to_present ? null : form.end_date };
    if (["name","trading_system","system_version","asset"].some(k => !f[k].trim()) || !f.start_date || (!f.to_present && !f.end_date))
      return setError(L("Completa todos los campos.", "Fill in every field."));
    if (f.start_date > today() || (f.end_date && f.end_date > today()))
      return setError(L("El periodo no puede estar en el futuro.", "The period cannot be in the future."));
    if (f.end_date && f.end_date < f.start_date)
      return setError(L("La fecha final es anterior a la inicial.", "End date is before start date."));
    f.asset = f.asset.toUpperCase();
    // Capital inicial opcional: sin valor no se asume ninguno.
    const capital = String(f.initial_capital ?? "").trim().replace(",", ".");
    if (capital && !(Number(capital) > 0)) return setError(L("El capital inicial debe ser un importe positivo.", "Initial capital must be a positive amount."));
    if (capital) f.initial_capital = Number(capital);
    else if (f.id && list.find(s => s.id === f.id)?.initial_capital !== undefined) f.initial_capital = null;
    else delete f.initial_capital;
    // La sesión cambió en otro dispositivo desde que se abrió el formulario: no se pisa sin avisar.
    const cur = f.id && sessionsRes.get(SESSIONS).data?.find(s => s.id === f.id);
    if (cur && formBase.current?.updated_at && cur.updated_at !== formBase.current.updated_at
      && !(await confirmAction({ title:L("Esta sesión cambió en otro dispositivo","This session changed on another device"), message:L("Si guardas ahora, tus cambios sustituirán a los que se hicieron allí.","If you save now, your changes will replace the ones made there."), confirmLabel:L("Guardar y sobrescribir","Save and overwrite") }))) return;
    mutate(f.id ? api.updateSession(f.id, f) : api.createSession(f), row => { replace(row); dropDraft(formKey(f)); setForm(null); });
  }

  const day = v => new Date(v.length === 10 ? `${v}T00:00:00` : v).toLocaleDateString(lang === "en" ? "en-US" : "es-ES", { day:"2-digit", month:"short", year:"numeric" });
  const period = s => `${day(s.start_date)} – ${s.to_present ? L("Hoy","Today") : day(s.end_date)}`;

  const card = { background:G.surface, border:`1px solid ${G.border}`, borderRadius:24, padding:20 };
  const primary = { background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 };
  const ghost = { ...primary, background:"none", color:G.textSec, border:`1px solid ${G.border}`, padding:"9px 16px" };
  const danger = { ...ghost, color:G.red, borderColor:G.red };
  const inp = { background:G.bg, border:`1px solid ${G.border}`, borderRadius:6, padding:"8px 11px", color:G.textPrimary, fontSize:12, width:"100%", outline:"none" };
  const lbl = { fontSize:9, color:G.textSec, textTransform:"uppercase", letterSpacing:"0.12em", display:"block", marginBottom:4 };
  const row = { display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" };
  const errorBox = msg => <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:12 }}>{msg}</div>;

  const badge = s => {
    const done = s.status === "completed";
    return <span style={{ fontSize:10, borderRadius:999, padding:"3px 10px", whiteSpace:"nowrap", color:done ? G.accent : G.yellow, background:done ? G.accentDim : G.yellowDim }}>{done ? "Completed" : "In Progress"}</span>;
  };
  const facts = s => (
    <dl style={{ display:"grid", gridTemplateColumns:"auto 1fr", gap:"7px 14px", fontSize:12 }}>
      {[[L("Activo","Asset"), s.asset],
        [L("Sistema","System"), `${s.trading_system} (${s.system_version})`],
        [L("Periodo","Period"), period(s), "calendar"],
        // Fase 2: el conteo saldrá de backtesting_trades
        [L("Operaciones","Trades"), s.trades_count ?? 0],
        [L("Creada","Created"), day(s.created_at)],
        [L("Última actividad","Last activity"), day(s.updated_at)],
      ].flatMap(([k, v, icon]) => [<dt key={k} style={{ color:G.textMuted, display:"flex", alignItems:"center", gap:5 }}>{icon && <MenuIcon name={icon} size={12}/>}{k}</dt>, <dd key={k + "v"} className="num" style={{ textAlign:"right", overflowWrap:"anywhere" }}>{v}</dd>])}
    </dl>
  );

  const modal = child => (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9900, display:"flex", padding:14, overflowY:"auto" }}>
      <div role="dialog" aria-modal="true" className="fade-up" style={{ ...card, width:"100%", maxWidth:560, margin:"auto" }}>{child}</div>
    </div>
  );
  const field = (key, label, props = {}) => (
    <label><span style={lbl}>{label}</span>
      <input value={form[key] || ""} onChange={e => setForm({ ...form, [key]:e.target.value })} style={inp} {...props}/></label>
  );
  const group = (title, children) => (
    <fieldset style={{ border:"none", marginBottom:16 }}>
      <legend style={{ fontSize:13, fontWeight:500, marginBottom:10 }}>{title}</legend>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:10 }}>{children}</div>
    </fieldset>
  );

  const open = list.find(s => s.id === openId);
  const sid = open?.id;
  const onRulesSaved = useCallback(at => patchSession(sid, s => ({ ...s, updated_at:at })), [sid, patchSession]);
  const onJournalChanged = useCallback((n, at) => patchSession(sid, s => ({ ...s, trades_count:n, updated_at:at })), [sid, patchSession]);
  const onDocSaved = useCallback(row => patchSession(sid, s => ({ ...s, updated_at:row.updated_at })), [sid, patchSession]);
  const onDocDeleted = useCallback(() => {
    const n = tradesRes.get(sid).data?.length;   // el documento ya lo quitó de la lista compartida
    patchSession(sid, s => ({ ...s, trades_count:n ?? Math.max(0, (s.trades_count || 1) - 1) }));
    closeTrade();
  }, [sid, patchSession, closeTrade]);
  const newButton = <button style={primary} onClick={() => openForm(EMPTY)}>+ {L("Nueva Sesión","New Session")}</button>;

  return (
    <div className={open || !intro ? undefined : "fade-up"} onAnimationEnd={() => setIntro(false)} style={active ? undefined : { display:"none" }}>
      {loading ? <p role="status" style={{ ...row, justifyContent:"center", padding:56, color:G.textSec, fontSize:12 }}>
          <span style={{ width:16, height:16, borderRadius:"50%", border:`2px solid ${G.border}`, borderTopColor:G.accent, animation:"spin 0.8s linear infinite" }}/>
          {L("Cargando sesiones…","Loading sessions…")}</p>
      : loadError ? <>{errorBox(loadError)}<button style={ghost} onClick={load}>{L("Reintentar","Retry")}</button></>
      : open ? <><SessionShell key={open.id} stateKey={open.id} active={active} suspended={!!tradeId} G={G} lang={lang} title={open.name} sections={SECTIONS} shortLabels={{ Evaluation:"Evaluate" }} section={section} onSection={setSection}
          onBack={toList} details={<>
          {error && !form && !removing && errorBox(error)}
          <div style={{ ...card, marginBottom:4 }}>
            <div style={{ ...row, justifyContent:"space-between", marginBottom:14 }}>
              <h1 style={{ fontSize:20, fontWeight:500, overflowWrap:"anywhere" }}>{open.name}</h1>{badge(open)}
            </div>
            <div style={{ maxWidth:440 }}>{facts(open)}</div>
            <div style={{ ...row, marginTop:16 }}>
              <button style={primary} disabled={busy} onClick={() => mutate(api.updateSession(open.id, { status: open.status === "completed" ? "in_progress" : "completed" }), replace)}>
                {open.status === "completed" ? L("Reabrir (In Progress)","Reopen (In Progress)") : L("Marcar como Completed","Mark as Completed")}</button>
              <button style={ghost} onClick={() => { setError(null); openForm(open); }}>{L("Editar","Edit")}</button>
              <button style={danger} onClick={() => { setError(null); setRemoving(open); }}>{L("Eliminar","Delete")}</button>
            </div>
          </div>
          </>}>
          {seen.current.set.has("Rules") && <div style={{ display:section === "Rules" ? undefined : "none" }}>
            <BacktestingRules key={open.id} G={G} lang={lang} theme={theme} sessionId={open.id} onSaved={onRulesSaved}/></div>}
          {seen.current.set.has("Journal") && <div style={{ display:section === "Journal" ? undefined : "none" }}>
            <BacktestingJournal key={open.id} G={G} lang={lang} theme={theme} session={open} TradeForm={TradeForm} onOpen={openTrade} onChanged={onJournalChanged}/></div>}
          {section !== "Rules" && section !== "Journal" && <div style={card}><p style={{ fontSize:12, color:G.textMuted }}>{section}: {L("disponible en una próxima fase.","coming in a later phase.")}</p></div>}
        </SessionShell>
        {tradeId && <BacktestingTradeDocument active={active} theme={theme} onGo={goTrade} Avatar={Avatar} avatar={avatar} G={G} lang={lang} sessionId={open.id} initialCapital={open.initial_capital} tradeId={tradeId} TradeForm={TradeForm}
          tab={docTab} onTab={setDocTab} onClose={closeTrade} onDeleted={onDocDeleted} onSaved={onDocSaved}/>}
        </>
      : openId ? <div style={{ ...card, textAlign:"center", padding:"48px 20px" }}>
          <p style={{ fontSize:13, color:G.textSec, marginBottom:14 }}>{L("Sesión no encontrada.","Session not found.")}</p>
          <button style={primary} onClick={toList}>{L("Volver a Backtesting","Back to Backtesting")}</button>
        </div>
      : <>
          <div style={{ ...row, justifyContent:"space-between", marginBottom:16 }}>
            <div>
              <h1 style={{ fontSize:20, fontWeight:500 }}>Backtesting</h1>
              <h2 style={{ fontSize:12, fontWeight:400, color:G.textSec }}>{L("Sesiones de backtesting","Backtesting sessions")}</h2>
            </div>
            {list.length > 0 && newButton}
          </div>
          {!list.length ? <div style={{ ...card, textAlign:"center", padding:"48px 20px" }}>
              <p style={{ fontSize:13, color:G.textSec, marginBottom:14 }}>{L("Todavía no tienes sesiones. Crea la primera para empezar.","No sessions yet. Create your first one.")}</p>{newButton}</div>
          : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,300px),1fr))", gap:10 }}>
              {list.map(s => <button key={s.id} onClick={() => openSession(s.id)} style={{ ...card, cursor:"pointer", textAlign:"left", color:G.textPrimary, fontFamily:G.fontUI }}>
                <div style={{ ...row, justifyContent:"space-between", marginBottom:14 }}>
                  <span style={{ fontSize:15, fontWeight:500, overflowWrap:"anywhere" }}>{s.name}</span>{badge(s)}
                </div>{facts(s)}</button>)}
            </div>}
        </>}

      {form && modal(<form onSubmit={save} noValidate>
        <h2 style={{ fontSize:16, fontWeight:500, marginBottom:16 }}>{form.id ? L("Editar sesión","Edit session") : L("Nueva Sesión","New Session")}</h2>
        {group(L("Información general","General"), <>
          {field("name", "Session Name", { autoFocus:true })}
          {field("trading_system", "Trading System")}
          {field("asset", L("Activo","Asset"), { placeholder:"EUR/USD, XAU..." })}
        </>)}
        {group(L("Periodo de backtesting","Backtesting period"), <>
          {field("start_date", L("Fecha inicial","Start date"), { type:"date", max:today() })}
          {field("end_date", L("Fecha final","End date"), { type:"date", max:today(), disabled:form.to_present })}
          <label style={{ ...row, fontSize:12 }}><input type="checkbox" checked={form.to_present} onChange={e => setForm({ ...form, to_present:e.target.checked, end_date:"" })}/>{L("Continuar hasta la fecha actual","Continue to current date")}</label>
        </>)}
        {group(L("Configuración","Setup"), <>
          {field("initial_capital", L("Capital inicial ($)","Initial capital ($)"), { inputMode:"decimal", placeholder:"10000" })}
          {field("system_version", L("Versión del sistema","System version"), { placeholder:"v1.0" })}
        </>)}
        {error && errorBox(error)}
        <div style={row}>
          <button type="submit" style={primary} disabled={busy}>{busy ? L("Guardando…","Saving…") : L("Guardar","Save")}</button>
          <button type="button" style={ghost} onClick={close}>{L("Cancelar","Cancel")}</button>
        </div>
      </form>)}

      {removing && modal(<>
        <p style={{ fontSize:14, marginBottom:8 }}>{L("¿Eliminar la sesión","Delete session")} “{removing.name}”?</p>
        <p style={{ fontSize:12, color:G.textSec, marginBottom:16 }}>{L("Esta acción no se puede deshacer.","This cannot be undone.")}</p>
        {error && errorBox(error)}
        <div style={row}>
          <button style={danger} disabled={busy} onClick={() => mutate(api.deleteSession(removing.id), () => {
            tradesRes.get(removing.id).data?.forEach(t => threadsRes.invalidate(t.id));   // libera lo cargado de esa sesión
            tradesRes.invalidate(removing.id); rulesRes.invalidate(removing.id);
            sessionsRes.update(SESSIONS, l => l.filter(s => s.id !== removing.id)); setRemoving(null); toList();
          })}>{busy ? L("Eliminando…","Deleting…") : L("Eliminar","Delete")}</button>
          <button style={ghost} onClick={close}>{L("Cancelar","Cancel")}</button>
        </div>
      </>)}
    </div>
  );
});
