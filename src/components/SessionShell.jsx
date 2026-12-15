import { useState, useEffect, useLayoutEffect, useRef } from "react";

// Altura de la cabecera (54px) + barra de pestañas de DoersX (definidas en App.jsx).
export const WIDE_NAV = "(min-width: 1024px) and (orientation: landscape)";
export const appBarsHeight = () => 54 + (window.matchMedia(WIDE_NAV).matches ? 0 : document.querySelector("[data-subbar]")?.offsetHeight || 0);

export default function SessionShell({ G, lang, title, details, sections, section, onSection, onBack, memoryKey, suspended, shortLabels = {}, children }) {
  const L = (es, en) => lang === "en" ? en : es;
  // Posición recordada: sirve si se recarga con un documento abierto.
  const [memory] = useState(() => {
    try { return suspended && JSON.parse(sessionStorage.getItem(memoryKey)) || { y:0 }; }
    catch { return { y:0 }; }
  });
  const [collapsed, setCollapsed] = useState(true);   // la tarjeta solo se muestra al pulsar «Detalles»
  const y = useRef(memory.y);
  const wasSuspended = useRef(suspended);
  const [top, setTop] = useState(appBarsHeight);
  const detailsRef = useRef(null);
  const contentRef = useRef(null);
  // Etiquetas cortas solo si las completas no caben: se mide una copia invisible con los textos largos.
  const navRef = useRef(null), fullRef = useRef(null), [tight, setTight] = useState(false);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const fit = () => { if (nav.clientWidth) setTight(fullRef.current.offsetWidth > nav.clientWidth + 1); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(nav); ro.observe(fullRef.current);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {   // si la fila aún se desplaza, la pestaña activa queda a la vista
    const nav = navRef.current, on = nav.querySelector('[aria-current="page"]');
    if (!on || !nav.clientWidth) return;
    const n = nav.getBoundingClientRect(), r = on.getBoundingClientRect();
    if (r.right > n.right) nav.scrollLeft += r.right - n.right; else if (r.left < n.left) nav.scrollLeft -= n.left - r.left;
  }, [section, tight, suspended]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    const measure = () => requestAnimationFrame(() => setTop(appBarsHeight()));   // tras recolocar la navegación
    measure();
    window.addEventListener("resize", measure);
    // Evita que "tirar hacia abajo" recargue la página en móvil.
    window.history.scrollRestoration = "manual"; // lo gestiona este componente
    const root = document.documentElement.style;
    const previous = root.overscrollBehaviorY;
    root.overscrollBehaviorY = "contain";
    return () => { window.removeEventListener("resize", measure); root.overscrollBehaviorY = previous; window.history.scrollRestoration = "auto"; };
  }, []);

  // Mientras no hay documento encima se anota el scroll; al cerrarlo, se restaura.
  useLayoutEffect(() => {
    if (suspended) { wasSuspended.current = true; return; }
    if (wasSuspended.current) { window.scrollTo(0, y.current); wasSuspended.current = false; }
    const note = () => {
      y.current = window.scrollY;
      try { sessionStorage.setItem(memoryKey, JSON.stringify({ y:y.current })); } catch { /* sin almacenamiento */ }
    };
    window.addEventListener("scroll", note, { passive:true });
    return () => window.removeEventListener("scroll", note);
  }, [suspended, memoryKey]);

  const expand = () => { window.scrollTo(0, 0); setCollapsed(false); };
  const select = name => {
    onSection(name);
    if (collapsed) window.scrollTo(0, 0); // la nueva sección empieza por arriba
  };
  const subtle = { background:"none", border:"none", cursor:"pointer", color:G.textSec, fontFamily:G.fontUI, fontSize:12, padding:"6px 4px", whiteSpace:"nowrap" };

  const tabStyle = on => ({ border:"none", borderRadius:999, padding:"9px 18px", cursor:"pointer", fontSize:13, background:on ? G.surfaceHov : G.surface, color:on ? G.textPrimary : G.textMuted });
  // Barra superior: la misma con la tarjeta oculta o desplegada.
  const bar = <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
    <button type="button" onClick={onBack} aria-label={L("Volver a sesiones","Back to sessions")} style={subtle}>←</button>
    <span style={{ flex:1, minWidth:0, fontSize:13, fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{title}</span>
    <button type="button" onClick={collapsed ? expand : () => setCollapsed(true)} aria-expanded={!collapsed} style={subtle}>{L("Detalles","Details")} {collapsed ? "▾" : "▴"}</button>
  </div>;

  return <div style={{ display:suspended ? "none" : undefined }}>
    {!collapsed && <div style={{ padding:"8px 0" }}>{bar}</div>}
    <div ref={detailsRef} hidden={collapsed} style={{ display:collapsed ? "none" : "flow-root" }}>{details}</div>
    <div style={{ position:"sticky", top, zIndex:30, background:G.bg, padding:"8px 0" }}>
      {collapsed && bar}
      <nav ref={navRef} className="tabs-scroll" aria-label={L("Apartados de la sesión","Session sections")} style={{ gap:4 }}>
        {sections.map(n => <button key={n} type="button" onClick={() => select(n)} aria-current={section === n ? "page" : undefined}
          style={tabStyle(section === n)}>{tight && shortLabels[n] || n}</button>)}
      </nav>
      <div aria-hidden="true" style={{ height:0, overflow:"hidden", visibility:"hidden" }}>
        <div ref={fullRef} className="tabs-scroll" style={{ gap:4, width:"max-content" }}>{sections.map(n => <button key={n} type="button" tabIndex={-1} style={tabStyle(false)}>{n}</button>)}</div>
      </div>
    </div>
    {/* Altura mínima: permite ocultar la tarjeta aunque la sección tenga poco contenido */}
    <div ref={contentRef} style={{ minHeight:`calc(100vh - ${top}px)`, paddingTop:4 }}>{children}</div>
  </div>;
}
