// Documento de un trade real: Detalles + Thread (post, updates y media). Usa el armazón genérico TradeDocument.
import { useState, useMemo } from "react";
import { confirmAction } from "../../lib/confirm";
import TradeDocument from "../document/TradeDocument";
import ValidityStars from "../document/ValidityStars";
import TradeThreadTab from "./TradeThreadTab";

export default function RealTradeDocument({ G, lang, trade, onClose, onEdit, onDelete, Avatar, avatar, ui }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [tab, setTab] = useState("data");
  const [seen, setSeen] = useState(() => new Set(["data"]));   // las pestañas visitadas se conservan montadas
  const author = useMemo(() => ({ name:"Trader", avatar, Avatar }), [avatar, Avatar]);
  const goTab = id => { setSeen(s => new Set(s).add(id)); setTab(id); };
  const show = id => tab === id ? undefined : "none";
  const title = [trade.pair, trade.date?.split("-").reverse().join("/")].filter(Boolean).join(" · ");

  const remove = async () => {
    if (!(await confirmAction({ title:L("¿Eliminar este trade?", "Delete this trade?"), message:L("Se eliminará también su Thread y sus archivos. No se puede deshacer.", "Its Thread and files will be deleted too. This cannot be undone."), confirmLabel:L("Eliminar", "Delete") }))) return;
    await onDelete(trade.id);
    onClose();
  };
  const Item = ({ label, wide, children }) => (
    <div style={{ gridColumn:wide ? "1 / -1" : undefined, background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:"12px 14px", minWidth:0 }}>
      <div style={{ fontSize:10, color:G.textMuted, marginBottom:5, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</div>
      <div style={{ fontSize:13, color:G.textPrimary, fontWeight:500, overflowWrap:"anywhere" }}>{children || "—"}</div>
    </div>
  );
  const col = ui.color(trade.rr);

  return (
    <TradeDocument G={G} lang={lang} title={title} tab={tab} onTab={goTab} onClose={onClose} placeholder={tab !== "data" && tab !== "thread"}
      menu={[{ icon:"edit", label:L("Editar", "Edit"), onClick:() => onEdit(trade) }, { icon:"trash", label:L("Eliminar", "Delete"), danger:true, onClick:remove }]}>
      <div style={{ display:show("data") }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(2, minmax(0, 1fr))", gap:10, padding:"14px 0" }}>
          <Item label={L("Activo", "Asset")}>{trade.pair}{trade.pair && <div style={{ fontSize:10, fontWeight:400, color:G.textMuted, marginTop:2 }}>{ui.market(trade)}</div>}</Item>
          <Item label={L("Fecha / Hora", "Date / Time")}>{trade.date?.split("-").reverse().join("/")}{trade.hora && <div style={{ fontSize:10, fontWeight:400, color:G.textMuted, marginTop:2 }}>{trade.hora.slice(0, 5)}</div>}</Item>
          <Item label="P&L / R"><span style={{ color:col }}>{ui.money(trade.pnl)}<div style={{ fontSize:10, fontWeight:400, marginTop:2 }}>{ui.fmtR(trade.rr)}</div></span></Item>
          <Item label={L("Ejecutado", "Executed")}>{trade.ejecutado ? L("Sí", "Yes") : L("No", "No")}</Item>
          <Item label={L("Sesión", "Session")}>{trade.sesion}</Item>
          <Item label="Setup">{trade.setup}</Item>
          <Item label={L("Validez", "Validity")}>{Number(trade.validez) > 0 && <ValidityStars G={G} value={Number(trade.validez)} size={14}/>}</Item>
          <Item label={L("Mental", "Mental")}>{trade.estado_mental}</Item>
          {trade.confluencias?.length > 0 && <Item wide label={L("Confluencias", "Confluences")}>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>{trade.confluencias.map(c => <span key={c} style={{ fontSize:11, fontWeight:400, color:G.textSec, border:`1px solid ${G.border}`, borderRadius:20, padding:"3px 10px" }}>{c}</span>)}</div>
          </Item>}
          {trade.notas && <Item wide label={L("Notas", "Notes")}><span style={{ whiteSpace:"pre-wrap", fontWeight:400 }}>{trade.notas}</span></Item>}
          {trade.link && <Item wide label="Link"><a href={trade.link} target="_blank" rel="noopener noreferrer" style={{ color:G.accent, fontWeight:400 }}>{trade.link}</a></Item>}
        </div>
      </div>
      {seen.has("thread") && <div style={{ display:show("thread") }}><TradeThreadTab G={G} lang={lang} tradeId={trade.id} author={author}/></div>}
    </TradeDocument>
  );
}
