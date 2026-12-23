import { useState, useMemo, useEffect, useLayoutEffect, useRef, useCallback, createContext, useContext, useId } from "react";

// ─── Settings persistence ──────────────────────────────────────────────────────
const SETTINGS_KEY = "doersx_settings";
function loadSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { return {}; }
}
function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch {}
}

// ─── Settings context ──────────────────────────────────────────────────────────
const SettingsCtx = createContext({ theme:"dark", lang:"es", T: k => k });

// ─── Translations ──────────────────────────────────────────────────────────────
const TRANSLATIONS = {
  // Tabs
  "Dashboard":    { en:"Dashboard",    es:"Dashboard"    },
  "Trades":       { en:"Trades",       es:"Trades"       },
  "More Stats":   { en:"More Stats",   es:"More Stats"   },
  "Reportes":     { en:"Reports",      es:"Reportes"     },
  "Overview":     { en:"Overview",     es:"Overview"     },
  "Stats":        { en:"Stats",        es:"Stats"        },
  "Analytics":    { en:"Analytics",    es:"Analytics"    },
  // DoersX chrome
  "Account":      { en:"Account",      es:"Account"      },
  "Perfil":       { en:"Profile",      es:"Perfil"       },
  "Cuenta":       { en:"Account",      es:"Cuenta"       },
  "Período":      { en:"Period",       es:"Período"      },
  "Rango":        { en:"Range",        es:"Rango"        },
  "Todo el historial": { en:"Full history", es:"Todo el historial" },
  "trade registrado en este período":   { en:"trade logged in this period",  es:"trade registrado en este período" },
  "trades registrados en este período": { en:"trades logged in this period", es:"trades registrados en este período" },
  "Quitar foto":  { en:"Remove photo", es:"Quitar foto"  },
  "Cerrar sesión":{ en:"Sign out",     es:"Cerrar sesión"},
  "Best Trade":   { en:"Best Trade",   es:"Mejor Trade"  },
  "Profit":       { en:"Profit",       es:"Profit"       },
  "Rendimiento por período": { en:"Performance by period", es:"Rendimiento por período" },
  "Analytics — próximamente": { en:"Analytics — coming soon", es:"Analytics — próximamente" },
  "Trade registrado correctamente": { en:"Trade saved successfully", es:"Trade registrado correctamente" },
  "Trade eliminado": { en:"Trade deleted", es:"Trade eliminado" },
  // Dashboard labels
  "Win Rate":        { en:"Win Rate",        es:"Win Rate"      },
  "Profit Factor":   { en:"Profit Factor",   es:"Factor Profit" },
  "Exp. Value":      { en:"Exp. Value",      es:"Val. Esperado" },
  "Trades Ejec.":    { en:"Exec. Trades",    es:"Trades Ejec."  },
  "Mejor Racha":     { en:"Best Streak",     es:"Mejor Racha"   },
  "Peor Racha":      { en:"Worst Streak",    es:"Peor Racha"    },
  "Max. Drawdown":   { en:"Max. Drawdown",   es:"Max. Drawdown" },
  "Dominant Emotion":{ en:"Dominant Emotion",es:"Emoción Dominante" },
  "Curva de Equity": { en:"Equity Curve",    es:"Curva de Equity" },
  "Execution Rate":  { en:"Execution Rate",  es:"Execution Rate" },
  "Por Mercado":     { en:"By Market",       es:"Por Mercado"   },
  "Por Sesión":      { en:"By Session",      es:"Por Sesión"    },
  // More Stats
  "Por Setup":       { en:"By Setup",        es:"Por Setup"     },
  "Por Confluencias":{ en:"By Confluences",  es:"Por Confluencias" },
  "Por Validez":     { en:"By Validity",     es:"Por Validez"   },
  "Mental State vs Performance":{ en:"Mental State vs Performance", es:"Estado Mental vs Performance" },
  "Secuencia de Ejecución — Todos los Meses":{ en:"Execution Sequence — All Months", es:"Secuencia de Ejecución — Todos los Meses" },
  // Trades tab
  "registros en":    { en:"records in",      es:"registros en"  },
  "registros totales":{ en:"total records",  es:"registros totales" },
  "archivados — ver en More Stats →":{ en:"archived — view in More Stats →", es:"archivados — ver en More Stats →" },
  "+ Nuevo Trade":   { en:"+ New Trade",     es:"+ Nuevo Trade" },
  "× Cancelar":      { en:"× Cancel",        es:"× Cancelar"   },
  "Migrar datos de muestra":{ en:"Migrate sample data", es:"Migrar datos de muestra" },
  // Form labels
  "Fecha":           { en:"Date",            es:"Fecha"         },
  "Hora":            { en:"Time",            es:"Hora"          },
  "Activo":          { en:"Asset",           es:"Activo"        },
  "Sesión":          { en:"Session",         es:"Sesión"        },
  "Capital ($)":     { en:"Capital ($)",     es:"Capital ($)"   },
  "R:R Obtenido":    { en:"R:R Achieved",    es:"R:R Obtenido"  },
  "Setup":           { en:"Setup",           es:"Setup"         },
  "Validez":         { en:"Validity",        es:"Validez"       },
  "Confluencias":    { en:"Confluences",     es:"Confluencias"  },
  "Ejecutado":       { en:"Executed",        es:"Ejecutado"     },
  "Mental State":    { en:"Mental State",    es:"Estado Mental" },
  "Link TradingView":{ en:"TradingView Link",es:"Link TradingView" },
  "Guardar":         { en:"Save",            es:"Guardar"       },
  "Actualizar":      { en:"Update",          es:"Actualizar"    },
  "Cancelar":        { en:"Cancel",          es:"Cancelar"      },
  // Time periods
  "Semana":          { en:"Week",            es:"Semana"        },
  "Mes":             { en:"Month",           es:"Mes"           },
  "Trimestre":       { en:"Quarter",         es:"Trimestre"     },
  "Año":             { en:"Year",            es:"Año"           },
  "Mensual":         { en:"Monthly",         es:"Mensual"       },
  "Trimestral":      { en:"Quarterly",       es:"Trimestral"    },
  "Anual":           { en:"Annual",          es:"Anual"         },
  // Settings panel
  "Settings":        { en:"Settings",        es:"Ajustes"       },
  "Appearance":      { en:"Appearance",      es:"Apariencia"    },
  "Dark Mode":       { en:"Dark Mode",       es:"Modo Oscuro"   },
  "Light Mode":      { en:"Light Mode",      es:"Modo Claro"    },
  "Language":        { en:"Language",        es:"Idioma"        },
  "Backend":         { en:"Backend",         es:"Backend"       },
  "Connected":       { en:"Connected",       es:"Conectado"     },
  // Months EN
  "Enero":    { en:"January",   es:"Enero"    }, "Febrero":   { en:"February",  es:"Febrero"   },
  "Marzo":    { en:"March",     es:"Marzo"    }, "Abril":     { en:"April",     es:"Abril"     },
  "Mayo":     { en:"May",       es:"Mayo"     }, "Junio":     { en:"June",      es:"Junio"     },
  "Julio":    { en:"July",      es:"Julio"    }, "Agosto":    { en:"August",    es:"Agosto"    },
  "Septiembre":{ en:"September",es:"Septiembre" }, "Octubre": { en:"October",   es:"Octubre"   },
  "Noviembre":{ en:"November",  es:"Noviembre" }, "Diciembre":{ en:"December",  es:"Diciembre" },
  // Days EN
  "Domingo":    { en:"Sunday",    es:"Domingo"    }, "Lunes":     { en:"Monday",    es:"Lunes"     },
  "Martes":     { en:"Tuesday",   es:"Martes"     }, "Miércoles": { en:"Wednesday", es:"Miércoles" },
  "Jueves":     { en:"Thursday",  es:"Jueves"     }, "Viernes":   { en:"Friday",    es:"Viernes"   },
  "Sábado":     { en:"Saturday",  es:"Sábado"     },
  // Days short
  "Dom":{ en:"Sun",es:"Dom" }, "Lun":{ en:"Mon",es:"Lun" }, "Mar":{ en:"Tue",es:"Mar" },
  "Mié":{ en:"Wed",es:"Mié" }, "Jue":{ en:"Thu",es:"Jue" }, "Vie":{ en:"Fri",es:"Vie" }, "Sáb":{ en:"Sat",es:"Sáb" },
  // TradeTable headers



  "Cap":      { en:"Cap",      es:"Cap"     },
  "Ejec":     { en:"Exec",     es:"Ejec"    },
  "Valid":    { en:"Valid",    es:"Valid"   },
  // General
  "Sin datos": { en:"No data",  es:"Sin datos" },
  "Sin trades":{ en:"No trades",es:"Sin trades" },
  "consecutivos ganadores":{ en:"consecutive winners",es:"consecutivos ganadores" },
  "consecutivos perdedores":{ en:"consecutive losers", es:"consecutivos perdedores" },
  "por trade": { en:"per trade", es:"por trade" },
  "inicio del período":{ en:"period start", es:"inicio del período" },
  "Exec. Rate":{ en:"Exec. Rate", es:"Exec. Rate" },
  "setups vistos ejecutados en el período":{ en:"setups seen executed in period", es:"setups vistos ejecutados en el período" },
  "Min. Sample Req.":{ en:"Min. Sample Req.", es:"Min. Muestra Req." },
  "Día positivo":{ en:"Positive day", es:"Día positivo" },
  "Día negativo":{ en:"Negative day", es:"Día negativo" },
  "Breakeven":{ en:"Breakeven", es:"Breakeven" },
  "Pendiente":{ en:"Pending", es:"Pendiente" },
  "válidos":{ en:"valid", es:"válidos" },
  "ejec.":{ en:"exec.", es:"ejec." },
  "Mejor Semana":{ en:"Best Week",  es:"Mejor Semana" }, "Mejor Día":{ en:"Best Day",   es:"Mejor Día"  },
  "Mejor Mes":   { en:"Best Month", es:"Mejor Mes"    }, "Peor Semana":{ en:"Worst Week", es:"Peor Semana" },
  "Peor Día":    { en:"Worst Day",  es:"Peor Día"     }, "Peor Mes":   { en:"Worst Month",es:"Peor Mes"   },
  "MEJOR / PEOR — basado en win rate histórico (todos los datos)":{ en:"BEST / WORST — based on historical win rate (all data)", es:"MEJOR / PEOR — basado en win rate histórico (todos los datos)" },
  "trades":{ en:"trades", es:"trades" },
  "Sin datos de estado mental en este período":{ en:"No mental state data in this period", es:"Sin datos de estado mental en este período" },
  "Estado Mental":{ en:"Mental State", es:"Estado Mental" },
  "Total":{ en:"Total", es:"Total" },
  "Todos los Trades":{ en:"All Trades", es:"Todos los Trades" },
  "Sin trades en este período":{ en:"No trades in this period", es:"Sin trades en este período" },
  "Noticias de Alto Impacto":{ en:"High Impact News", es:"Noticias de Alto Impacto" },
  "Hoy":{ en:"Today", es:"Hoy" },
  "Sin noticias de alto impacto este día ✓":{ en:"No high-impact news today ✓", es:"Sin noticias de alto impacto este día ✓" },
  "Cargando noticias…":{ en:"Loading news…", es:"Cargando noticias…" },
  "No se pudo cargar el calendario. Verifica tu conexión.":{ en:"Could not load calendar. Check your connection.", es:"No se pudo cargar el calendario. Verifica tu conexión." },
  "Reintentar":{ en:"Retry", es:"Reintentar" },
  "↻ guardando…":{ en:"↻ saving…", es:"↻ guardando…" },
  "mín. 4 trades ejecutados":{ en:"min. 4 executed trades", es:"mín. 4 trades ejecutados" },
  "registros en el período seleccionado":{ en:"records in selected period", es:"registros en el período seleccionado" },
  "registros en el período":{ en:"records in period", es:"registros en el período" },
  "Sí":{ en:"Yes", es:"Sí" }, "No":{ en:"No", es:"No" },
  "— Sin etiquetar —":{ en:"— Unlabeled —", es:"— Sin etiquetar —" },
  "▲ Positivo":{ en:"▲ Positive", es:"▲ Positivo" }, "▼ Negativo":{ en:"▼ Negative", es:"▼ Negativo" },
  "No hay trades en el período seleccionado.":{ en:"No trades in selected period.", es:"No hay trades en el período seleccionado." },
  "Tu reporte aparecerá aquí":{ en:"Your report will appear here", es:"Tu reporte aparecerá aquí" },
  "Selecciona período y tipo de reporte, luego presiona":{ en:"Select period and type, then press", es:"Selecciona período y tipo, luego presiona" },
  "Generar Reporte":{ en:"Generate Report", es:"Generar Reporte" },
  "⬇ Descargar PDF":{ en:"⬇ Download PDF", es:"⬇ Descargar PDF" },
  "⟳ Generando...":{ en:"⟳ Generating...", es:"⟳ Generando..." },
  "Período:":{ en:"Period:", es:"Período:" },
  "registros":{ en:"records", es:"registros" },
  "trades archivados":{ en:"archived trades", es:"trades archivados" },
  "ver en More Stats →":{ en:"view in More Stats →", es:"ver en More Stats →" },
  "Sin trades en":{ en:"No trades in", es:"Sin trades en" },
  "Ver meses anteriores en More Stats":{ en:"View previous months in More Stats", es:"Ver meses anteriores en More Stats" },
};

// ─── Theme tokens ──────────────────────────────────────────────────────────────
function makeTokens(theme) {
  // Premium fintech: near-black canvas, charcoal cards with almost no borders,
  // lime = gains / active, pink = losses. Satoshi, light weights.
  const fonts = {
    fontMono:"'Satoshi', 'Inter', system-ui, sans-serif",
    fontDisplay:"'Satoshi', 'Inter', system-ui, sans-serif",
    fontUI:"'Satoshi', 'Inter', system-ui, sans-serif",
  };
  if (theme === "light") return {
    bg:"#f2f3f0", surface:"#ffffff", surfaceAlt:"#eceee8", surfaceHov:"#e3e6dc",
    border:"#e6e8e1", borderHov:"#cfd3c6",
    accent:"#6f9400", accentDim:"rgba(111,148,0,0.12)",
    red:"#d8355c", redDim:"rgba(216,53,92,0.10)",
    yellow:"#b8860b", yellowDim:"rgba(184,134,11,0.12)",
    amber:"#6f9400", amberDim:"rgba(111,148,0,0.12)",
    blue:"#2f66cc", blueDim:"rgba(47,102,204,0.10)",
    white:"#121212", textPrimary:"#121212", textSec:"#555a4d", textMuted:"#8c9184",
    ...fonts,
  };
  return {
    bg:"#080808", surface:"#111111", surfaceAlt:"#191919", surfaceHov:"#222222",
    border:"#1a1a1a", borderHov:"#2a2a2a",
    accent:"#C6F54A", accentDim:"rgba(198,245,74,0.10)",
    red:"#E94C70", redDim:"rgba(233,76,112,0.12)",
    yellow:"#e8b320", yellowDim:"rgba(232,179,32,0.12)",
    amber:"#C6F54A", amberDim:"rgba(198,245,74,0.10)",
    blue:"#7c9cff", blueDim:"rgba(124,156,255,0.10)",
    white:"#F2F2F2", textPrimary:"#F2F2F2", textSec:"#9a9a9a", textMuted:"#777777",
    ...fonts,
  };
}

function makeStyle(G) { return `
  @import url('https://api.fontshare.com/v2/css?f[]=satoshi@300,400,500,700&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  html,body{background:${G.bg};-webkit-font-smoothing:antialiased;color:${G.textPrimary};font-family:${G.fontUI};min-height:100vh;transition:background 0.3s,color 0.3s}
  ::-webkit-scrollbar{width:3px;height:3px}
  ::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:${G.border};border-radius:2px}
  input,select,textarea{font-family:${G.fontUI};background:none;color:${G.textPrimary}}
  input[type=checkbox]{accent-color:${G.accent};width:14px;height:14px;cursor:pointer}
  @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:0.15}}
  @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
  @keyframes dropDown{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
  @keyframes settingsIn{from{opacity:0;transform:translateY(-10px) scale(0.97)}to{opacity:1;transform:translateY(0) scale(1)}}
  @keyframes toastIn{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
  @keyframes toastDrain{from{width:100%}to{width:0%}}
  .trade-toast{animation:toastIn 0.28s cubic-bezier(0.16,1,0.3,1) forwards}
  .trade-toast.closing{opacity:0;transform:translate(-50%,10px);transition:opacity 0.32s ease,transform 0.32s ease}
  .trade-toast-bar{animation:toastDrain linear forwards}
  .fade-up{animation:fadeUp 0.3s ease forwards}
  .blink{animation:blink 2.5s ease infinite}
  .rh:hover{background:${G.surfaceHov}!important}
  .pill:hover{border-color:${G.borderHov}!important;color:${G.textPrimary}!important}
  .hero-ring{position:absolute;top:16px;right:18px}
  .tog-wrap{display:flex;min-width:0}
  .tog-wrap>div{min-width:0!important}
  .tog-period{flex-shrink:0}
  .subbar-in{display:flex;align-items:center;gap:14px;padding-top:10px;padding-bottom:10px}
  .num{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
  .tabs-scroll{display:flex;overflow-x:auto;scrollbar-width:none}
  .tabs-scroll::-webkit-scrollbar{display:none}
  .no-sb{scrollbar-width:none}.no-sb::-webkit-scrollbar{display:none}
  .cal-gallery{scrollbar-width:none}.cal-gallery::-webkit-scrollbar{display:none}
  .page-pad{padding:18px 24px 48px}
  .px-page{padding-left:24px;padding-right:24px}
  .kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.kpi-mobile{display:none}
  .hero-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .split-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .hide-sm{display:inline}
  @media(max-width:900px){ .kpi-grid{grid-template-columns:repeat(3,minmax(0,1fr))} }
  @media(max-width:640px){
    .page-pad{padding:14px 14px 40px}
    .px-page{padding-left:14px;padding-right:14px}
    .kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.kpi-desktop{display:none}.kpi-mobile{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .hero-grid{gap:8px}
    .hero-ring{top:14px;right:14px}
    .hero-ring>div{transform:scale(0.62);transform-origin:top right}
    .tog-wrap{min-width:0;flex:0 1 auto}
    .tog-period{flex-shrink:0}
    .subbar-in{flex-direction:column;align-items:center;gap:8px;padding-top:8px;padding-bottom:8px}
    .split-2{grid-template-columns:1fr}
    .hide-sm{display:none}
    .tabs-scroll button{padding:8px 11px!important;font-size:12px!important}
  }
  @keyframes drawerIn{from{transform:translateX(100%)}to{transform:translateX(0)}}
  @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  .drawer{animation:drawerIn 0.26s cubic-bezier(0.16,1,0.3,1) forwards}
  .scrim{animation:fadeIn 0.2s ease forwards}
  .menu-pop{animation:dropDown 0.16s ease forwards}
  .mob-dropdown{animation:dropDown 0.18s ease forwards;position:absolute;top:calc(100% + 6px);right:0;min-width:160px;background:${G.surfaceAlt};border:1px solid ${G.borderHov};border-radius:10px;overflow:hidden;box-shadow:0 10px 36px rgba(0,0,0,0.6);z-index:200}
  .mob-dropdown button{width:100%;display:block;text-align:left;padding:11px 16px;background:transparent;border:none;border-bottom:1px solid ${G.border};color:${G.textSec};font-size:12px;font-family:${G.fontMono};cursor:pointer;transition:background 0.12s,color 0.12s}
  .mob-dropdown button:last-child{border-bottom:none}
  .mob-dropdown button:hover{background:${G.surfaceHov};color:${G.textPrimary}}
  .mob-dropdown button.active{color:${G.accent};background:${G.accentDim}}
  .settings-panel{animation:settingsIn 0.22s cubic-bezier(0.16,1,0.3,1) forwards}
`; }

// ─── Chrome: icons, dropdown, avatar, profile drawer ───────────────────────────
const ICON_PATHS = {
  user:    "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6",
  wallet:  "M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 0V6a2 2 0 0 1 2-2h11M16 14h2",
  card:    "M3 6h18v12H3zM3 10h18",
  bell:    "M6 17V11a6 6 0 1 1 12 0v6l2 2H4l2-2zM10 21h4",
  shield:  "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z",
  help:    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.01",
  logout:  "M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9",
  chevR:   "M9 6l6 6-6 6",
  chevD:   "M6 9l6 6 6-6",
  close:   "M6 6l12 12M18 6L6 18",
  check:   "M5 12.5l4.5 4.5L19 7.5",
  cal:     "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  camera:  "M4 8h3l2-2h6l2 2h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
};
function Icon({ name, size=16, color="currentColor", stroke=1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0, display:"block" }}>
      <path d={ICON_PATHS[name]}/>
    </svg>
  );
}

const AVATAR_KEY = "doersx_avatar";
function loadAvatar() { try { return localStorage.getItem(AVATAR_KEY) || ""; } catch { return ""; } }
function saveAvatar(v) { try { v ? localStorage.setItem(AVATAR_KEY, v) : localStorage.removeItem(AVATAR_KEY); } catch {} }

// Circular profile photo (social-network style). Falls back to initials.
function Avatar({ src, size=34, initials="TR", ring=false }) {
  return (
    <div style={{
      width:size, height:size, borderRadius:"50%", flexShrink:0, overflow:"hidden",
      background: src ? G.surfaceAlt : `linear-gradient(135deg, ${G.accent}, #8aa81c)`,
      display:"flex", alignItems:"center", justifyContent:"center",
      boxShadow: ring ? `0 0 0 2px ${G.bg}, 0 0 0 3.5px ${G.amber}` : `0 0 0 1px ${G.borderHov}`,
      color:"#0b0d11", fontWeight:500, fontSize:size*0.38, fontFamily:G.fontUI, letterSpacing:"-0.02em",
    }}>
      {src ? <img src={src} alt="" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}/> : initials}
    </div>
  );
}

// Generic dropdown used by the account switcher and the period bar.
// Escritorio y pantallas apaisadas: la navegación sube a la barra superior.
function useWideNav() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE_NAV).matches);
  useEffect(() => { const m = window.matchMedia(WIDE_NAV), f = () => setWide(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return wide;
}

function Dropdown({ value, options, onChange, label, icon, align="left", minWidth=0, disabled=false, tone="default" }) {
  const [open, setOpen] = useState(false);
  useOverlay(open, () => setOpen(false));
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const k = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", h);
    document.addEventListener("touchstart", h, { passive:true });
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("touchstart", h); document.removeEventListener("keydown", k); };
  }, [open]);
  const cur = options.find(o => o.id === value) || options[0];
  return (
    <div ref={ref} style={{ position:"relative", minWidth, flex:"0 1 auto" }}>
      <button disabled={disabled} onClick={() => setOpen(o => !o)} aria-haspopup="listbox" aria-expanded={open}
        style={{
          width:"100%", display:"flex", alignItems:"center", gap:8, padding:"8px 13px",
          background: open ? G.surfaceHov : G.surface, border:"1px solid transparent",
          borderRadius:16, cursor:disabled?"default":"pointer", color:G.textPrimary, transition:"all 0.15s", textAlign:"left",
          opacity:disabled?0.55:1,
        }}>
        {icon && <span style={{ color:tone==="amber"?G.amber:G.textSec, display:"flex" }}>{icon}</span>}
        <span style={{ display:"flex", flexDirection:"column", minWidth:0, flex:1 }}>
          {label && <span style={{ fontSize:10, color:G.textMuted, lineHeight:1, marginBottom:4 }}>{label}</span>}
          <span style={{ fontSize:12, fontWeight:500, fontFamily:G.fontUI, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", lineHeight:1.1 }}>{cur ? cur.label : "—"}</span>
        </span>
        {!disabled && <span style={{ color:G.textMuted, display:"flex", transform:open?"rotate(180deg)":"none", transition:"transform 0.15s" }}><Icon name="chevD" size={13}/></span>}
      </button>
      {open && (
        <div className="menu-pop" role="listbox" style={{
          position:"absolute", top:"calc(100% + 6px)", [align]:0, minWidth:"100%", maxHeight:300, overflowY:"auto",
          background:G.surfaceAlt, borderRadius:16, zIndex:200,
          boxShadow:"0 18px 50px rgba(0,0,0,0.6)", padding:5,
        }}>
          {options.map(o => {
            const sel = o.id === value;
            return (
              <button key={o.id} role="option" aria-selected={sel} onClick={() => { onChange(o.id); setOpen(false); }}
                style={{
                  width:"100%", display:"flex", alignItems:"center", gap:10, padding:"9px 10px", borderRadius:11, border:"none",
                  background: sel ? G.amberDim : "transparent", color: sel ? G.amber : G.textSec, cursor:"pointer",
                  fontSize:12, fontFamily:G.fontUI, fontWeight: sel ? 600 : 500, whiteSpace:"nowrap", textAlign:"left",
                }}
                onMouseEnter={e => { if (!sel) e.currentTarget.style.background = G.surfaceHov; }}
                onMouseLeave={e => { if (!sel) e.currentTarget.style.background = "transparent"; }}>
                <span style={{ flex:1 }}>
                  {o.label}
                  {o.sub && <span style={{ display:"block", fontSize:10, fontWeight:400, color:G.textMuted, marginTop:1 }}>{o.sub}</span>}
                </span>
                {sel && <Icon name="check" size={13}/>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Profile drawer (side panel). Settings live here; the rest is mock. ───────
function ProfileDrawer({ onClose, avatar, setAvatar }) {
  const { theme, lang, setTheme, setLang, T } = useContext(SettingsCtx);
  const fileRef = useRef(null);
  useOverlay(true, onClose);

  useEffect(() => {
    const k = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);

  function onPickFile(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const S = 192, c = document.createElement("canvas");
        c.width = S; c.height = S;
        const ctx = c.getContext("2d");
        const m = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width-m)/2, (img.height-m)/2, m, m, 0, 0, S, S);
        setAvatar(c.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  }

  const label = { fontSize:9, fontFamily:G.fontMono, letterSpacing:"0.16em", textTransform:"uppercase", color:G.textMuted, margin:"0 0 10px" };
  const seg = (active, col) => ({
    flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:6, border:"none", borderRadius:7, padding:"9px 6px", cursor:"pointer",
    background: active ? col : "transparent", color: active ? "#0b0d11" : G.textSec, fontSize:12, fontFamily:G.fontUI, fontWeight: active ? 700 : 500, transition:"all 0.18s",
  });
  const MOCK = [
    { icon:"user",   label:"Mi perfil",            sub:"Nombre, bio y datos públicos" },
    { icon:"wallet", label:"Cuentas de trading",   sub:"Live, Funded y Demo" },
    { icon:"card",   label:"Suscripción",          sub:"Plan y facturación" },
    { icon:"bell",   label:"Notificaciones",       sub:"Alertas y resúmenes" },
    { icon:"shield", label:"Seguridad",            sub:"Contraseña y sesiones" },
    { icon:"help",   label:"Ayuda y soporte",      sub:"Centro de ayuda" },
  ];

  return (
    <div style={{ position:"fixed", inset:0, zIndex:500 }}>
      <div className="scrim" onClick={onClose} style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(2px)", WebkitBackdropFilter:"blur(2px)" }}/>
      <aside className="drawer" role="dialog" aria-label="Perfil" style={{
        position:"absolute", top:0, right:0, bottom:0, width:"min(380px, 100vw)", background:G.surface,
        borderLeft:`1px solid ${G.borderHov}`, display:"flex", flexDirection:"column", boxShadow:"-24px 0 60px rgba(0,0,0,0.5)",
      }}>
        {/* Header */}
        <div style={{ padding:"18px 20px 16px", borderBottom:`1px solid ${G.border}`, position:"relative" }}>
          <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:`linear-gradient(90deg, ${G.amber}, transparent 70%)` }}/>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
            <span style={{ fontSize:9, fontFamily:G.fontMono, letterSpacing:"0.18em", textTransform:"uppercase", color:G.amber }}>{T("Perfil")}</span>
            <button onClick={onClose} aria-label="Cerrar" style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, color:G.textSec, borderRadius:8, width:30, height:30, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}><Icon name="close" size={14}/></button>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <button onClick={() => fileRef.current && fileRef.current.click()} aria-label="Cambiar foto" style={{ background:"none", border:"none", padding:0, cursor:"pointer", position:"relative" }}>
              <Avatar src={avatar} size={64} ring/>
              <span style={{ position:"absolute", right:-2, bottom:-2, width:22, height:22, borderRadius:"50%", background:G.amber, color:"#0b0d11", display:"flex", alignItems:"center", justifyContent:"center", border:`2px solid ${G.surface}` }}><Icon name="camera" size={11} stroke={2.2}/></span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={onPickFile} style={{ display:"none" }}/>
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:17, fontWeight:500, letterSpacing:"-0.02em", color:G.textPrimary }}>Trader</div>
              <div style={{ fontSize:11, color:G.textSec, fontFamily:G.fontMono, marginTop:2 }}>@doersx.trader</div>
              {avatar && <button onClick={() => setAvatar("")} style={{ background:"none", border:"none", color:G.textMuted, fontSize:10, cursor:"pointer", padding:0, marginTop:6, textDecoration:"underline" }}>{T("Quitar foto")}</button>}
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex:1, overflowY:"auto", padding:"18px 20px 8px" }}>
          {/* Mock options */}
          <div style={{ marginBottom:26 }}>
            <div style={label}>{T("Cuenta")}</div>
            <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:12, overflow:"hidden" }}>
              {MOCK.map((m, i) => (
                <div key={m.label} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", borderBottom: i < MOCK.length-1 ? `1px solid ${G.border}` : "none", opacity:0.9 }}>
                  <span style={{ width:30, height:30, borderRadius:8, background:G.bg, border:`1px solid ${G.border}`, color:G.textSec, display:"flex", alignItems:"center", justifyContent:"center" }}><Icon name={m.icon} size={15}/></span>
                  <span style={{ flex:1, minWidth:0 }}>
                    <span style={{ display:"block", fontSize:13, fontWeight:500, color:G.textPrimary }}>{m.label}</span>
                    <span style={{ display:"block", fontSize:10.5, color:G.textMuted, marginTop:1 }}>{m.sub}</span>
                  </span>
                  <span style={{ fontSize:8, fontFamily:G.fontMono, letterSpacing:"0.1em", color:G.textMuted, border:`1px solid ${G.border}`, borderRadius:4, padding:"2px 5px" }}>SOON</span>
                </div>
              ))}
            </div>
          </div>

          {/* Settings (previously the gear panel) */}
          <div style={{ marginBottom:20 }}>
            <div style={label}>{T("Settings")}</div>

            <div style={{ fontSize:11, color:G.textSec, marginBottom:7, fontWeight:500 }}>{T("Appearance")}</div>
            <div style={{ display:"flex", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:3, gap:3, marginBottom:16 }}>
              {[{ val:"dark", icon:"🌙", label:T("Dark Mode") },{ val:"light", icon:"☀️", label:T("Light Mode") }].map(o => (
                <button key={o.val} onClick={() => setTheme(o.val)} style={seg(theme===o.val, G.amber)}><span style={{ fontSize:13 }}>{o.icon}</span>{o.label}</button>
              ))}
            </div>

            <div style={{ fontSize:11, color:G.textSec, marginBottom:7, fontWeight:500 }}>{T("Language")}</div>
            <div style={{ display:"flex", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:3, gap:3, marginBottom:16 }}>
              {[{ val:"es", flag:"🇪🇸", label:"Español" },{ val:"en", flag:"🇺🇸", label:"English" }].map(o => (
                <button key={o.val} onClick={() => setLang(o.val)} style={seg(lang===o.val, G.amber)}><span style={{ fontSize:14 }}>{o.flag}</span>{o.label}</button>
              ))}
            </div>

            <div style={{ fontSize:11, color:G.textSec, marginBottom:7, fontWeight:500 }}>{T("Backend")}</div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:"11px 14px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:USE_SUPABASE?G.accent:G.yellow, boxShadow:`0 0 8px ${USE_SUPABASE?G.accent:G.yellow}` }}/>
                <span style={{ fontSize:12, fontFamily:G.fontMono, color:G.textPrimary, fontWeight:500 }}>{USE_SUPABASE ? "Supabase" : "Demo"}</span>
              </div>
              <span style={{ fontSize:9, fontFamily:G.fontMono, letterSpacing:"0.08em", color:USE_SUPABASE?G.accent:G.yellow, background:USE_SUPABASE?G.accentDim:G.yellowDim, borderRadius:5, padding:"2px 8px" }}>
                {USE_SUPABASE ? T("Connected") : "LOCAL"}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:"12px 20px 18px", borderTop:`1px solid ${G.border}` }}>
          <button onClick={() => { onClose?.(); signOut(); }} style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"center", gap:8, background:"transparent", border:`1px solid ${G.border}`, color:G.red, borderRadius:10, padding:"11px", cursor:"pointer", fontSize:12, fontWeight:500, fontFamily:G.fontUI }}>
            <Icon name="logout" size={15}/>{T("Cerrar sesión")}
          </button>
          <div style={{ textAlign:"center", fontSize:9, color:G.textMuted, fontFamily:G.fontMono, marginTop:10, letterSpacing:"0.08em" }}>DOERSX · v1.0</div>
        </div>
      </aside>
    </div>
  );
}

// ─── Period toggle: one compact toggle, popover with type + dynamic period ────
const MON_EN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PERIOD_TYPES = [
  { id:"annual",    label:"Annual" },
  { id:"quarterly", label:"Quarterly" },
  { id:"monthly",   label:"Monthly" },
  { id:"weekly",    label:"Weekly" },
];
const pad2 = n => String(n).padStart(2, "0");
const mondayOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + ((d.getDay() === 0 ? -6 : 1) - d.getDay()));
const mondayKey = m => `${m.getFullYear()}-${pad2(m.getMonth()+1)}-${pad2(m.getDate())}`;
function isoWeekInfo(mon) {
  const thu = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3);
  const jan1 = new Date(thu.getFullYear(), 0, 1);
  return { week: Math.ceil(((thu - jan1) / 86400000 + 1) / 7), year: thu.getFullYear() };
}
function periodLabel(tf, id) {
  if (tf === "alltime") return "All time";
  if (!id) return "—";
  if (tf === "annual") return id;
  if (tf === "quarterly") { const [y, q] = id.split("-Q"); return `Q${q} ${y}`; }
  if (tf === "monthly")   { const [y, m] = id.split("-").map(Number); return `${MON_EN[m]} ${y}`; }
  if (tf === "weekly")    { const [y, m, d] = id.split("-").map(Number); const w = isoWeekInfo(new Date(y, m-1, d)); return `Week ${w.week} · ${w.year}`; }
  return id;
}
function periodYear(tf, id) {
  if (!id) return null;
  if (tf === "weekly") { const [y, m, d] = id.split("-").map(Number); return isoWeekInfo(new Date(y, m-1, d)).year; }
  const y = parseInt(id); return isNaN(y) ? null : y;
}

function PeriodToggle({ tf, tfPeriod, trades, onPick }) {
  const [open, setOpen] = useState(false);
  useOverlay(open, () => setOpen(false));
  const [draftTf, setDraftTf] = useState(tf);
  const [year, setYear] = useState(null);
  const [offset, setOffset] = useState(0);
  const ref = useRef(null);

  // What exists in the data
  const avail = useMemo(() => {
    const months = new Set(), quarters = new Set(), years = new Set(), weeks = new Map();
    trades.forEach(t => {
      const d = parseLocalDate(t.date), y = d.getFullYear(), m = d.getMonth();
      months.add(`${y}-${m}`); quarters.add(`${y}-Q${Math.floor(m/3)+1}`); years.add(y);
      const mon = mondayOf(d), k = mondayKey(mon);
      if (!weeks.has(k)) weeks.set(k, { id:k, mon, ...isoWeekInfo(mon) });
    });
    return { months, quarters, years, weeks: [...weeks.values()].sort((a,b) => b.id.localeCompare(a.id)) };
  }, [trades]);

  const yearsFor = type => {
    const set = type === "weekly" ? new Set(avail.weeks.map(w => w.year)) : avail.years;
    return [...set].sort((a,b) => a - b);
  };

  useEffect(() => {
    if (!open) return;
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const k = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", h);
    document.addEventListener("touchstart", h, { passive:true });
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("touchstart", h); document.removeEventListener("keydown", k); };
  }, [open]);

  const POP_W = typeof window !== "undefined" ? Math.min(276, window.innerWidth - 16) : 276;
  function toggle() {
    if (!open) {
      // keep the popover inside the viewport
      const r = ref.current.getBoundingClientRect();
      const x = Math.max(8, Math.min(r.left, window.innerWidth - 8 - POP_W));
      setOffset(x - r.left);
      setDraftTf(tf === "alltime" ? "monthly" : tf);
      const ys = yearsFor(tf === "alltime" ? "monthly" : tf);
      setYear(periodYear(tf, tfPeriod) ?? ys[ys.length-1] ?? new Date().getFullYear());
    }
    setOpen(o => !o);
  }

  const ys = yearsFor(draftTf);
  const yi = ys.indexOf(year);
  const canPrev = yi > 0, canNext = yi >= 0 && yi < ys.length - 1;
  const isSel = id => draftTf === tf && id === tfPeriod;
  const pick = id => { onPick(draftTf, id); setOpen(false); };

  const chip = (key, label, id, enabled) => {
    const sel = isSel(id);
    return (
      <button key={key} disabled={!enabled} onClick={() => pick(id)}
        style={{
          border:"none", borderRadius:11, padding:"9px 4px", fontSize:12, fontFamily:G.fontUI, fontWeight: sel ? 500 : 400,
          background: sel ? G.amberDim : G.surfaceAlt, color: sel ? G.amber : enabled ? G.textSec : G.textMuted,
          opacity: enabled ? 1 : 0.4, cursor: enabled ? "pointer" : "default", transition:"background 0.15s",
        }}
        onMouseEnter={e => { if (enabled && !sel) e.currentTarget.style.background = G.surfaceHov; }}
        onMouseLeave={e => { if (enabled && !sel) e.currentTarget.style.background = G.surfaceAlt; }}>
        {label}
      </button>
    );
  };

  let body = null;
  if (draftTf === "annual") {
    body = <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:6 }}>
      {[...ys].reverse().map(y => chip(y, `${y}`, `${y}`, true))}
    </div>;
  } else if (draftTf === "quarterly") {
    body = <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:6 }}>
      {[1,2,3,4].map(q => chip(q, `Q${q}`, `${year}-Q${q}`, avail.quarters.has(`${year}-Q${q}`)))}
    </div>;
  } else if (draftTf === "monthly") {
    body = <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:6 }}>
      {MON_EN.map((m, i) => chip(i, m, `${year}-${i}`, avail.months.has(`${year}-${i}`)))}
    </div>;
  } else {
    const wk = avail.weeks.filter(w => w.year === year);
    body = <div style={{ display:"flex", flexDirection:"column", gap:4, maxHeight:188, overflowY:"auto", margin:"0 -2px", padding:"0 2px" }}>
      {wk.length === 0 && <div style={{ fontSize:11.5, color:G.textMuted, padding:"10px 4px" }}>No weeks</div>}
      {wk.map(w => {
        const sel = isSel(w.id), end = new Date(w.mon.getFullYear(), w.mon.getMonth(), w.mon.getDate()+6);
        const range = w.mon.getMonth() === end.getMonth() ? `${MON_EN[w.mon.getMonth()]} ${w.mon.getDate()}–${end.getDate()}` : `${MON_EN[w.mon.getMonth()]} ${w.mon.getDate()} – ${MON_EN[end.getMonth()]} ${end.getDate()}`;
        return (
          <button key={w.id} onClick={() => pick(w.id)}
            style={{ display:"flex", justifyContent:"space-between", alignItems:"center", border:"none", borderRadius:11, padding:"9px 11px", fontSize:12, fontFamily:G.fontUI, fontWeight: sel ? 500 : 400, background: sel ? G.amberDim : G.surfaceAlt, color: sel ? G.amber : G.textSec, cursor:"pointer" }}
            onMouseEnter={e => { if (!sel) e.currentTarget.style.background = G.surfaceHov; }}
            onMouseLeave={e => { if (!sel) e.currentTarget.style.background = G.surfaceAlt; }}>
            <span>Week {w.week}</span><span style={{ fontSize:10.5, color:sel ? G.amber : G.textMuted }}>{range}</span>
          </button>
        );
      })}
    </div>;
  }

  const arrow = (dir, on) => (
    <button disabled={!on} onClick={() => setYear(ys[yi + dir])} aria-label={dir < 0 ? "Previous year" : "Next year"}
      style={{ width:26, height:26, borderRadius:9, border:"none", background:G.surfaceAlt, color:G.textSec, opacity:on?1:0.3, cursor:on?"pointer":"default", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <span style={{ display:"flex", transform: dir < 0 ? "rotate(180deg)" : "none" }}><Icon name="chevR" size={13}/></span>
    </button>
  );

  return (
    <div ref={ref} style={{ position:"relative", flex:"0 1 auto", minWidth:0 }}>
      {/* Toggle — same visual treatment as the Account toggle */}
      <button onClick={toggle} aria-haspopup="dialog" aria-expanded={open}
        style={{
          width:"100%", display:"flex", alignItems:"center", gap:8, padding:"8px 13px",
          background: open ? G.surfaceHov : G.surface, border:"1px solid transparent", borderRadius:16,
          cursor:"pointer", color:G.textPrimary, transition:"all 0.15s", textAlign:"left",
        }}>
        <span style={{ display:"flex", flexDirection:"column", minWidth:0, flex:1 }}>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:10, color:G.textMuted, lineHeight:1, marginBottom:4 }}><span style={{ display:"flex", height:10 }}><MenuIcon name="calendar" size={10}/></span>Period</span>
          <span style={{ fontSize:12, fontWeight:500, fontFamily:G.fontUI, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", lineHeight:1.1 }}>{periodLabel(tf, tfPeriod)}</span>
        </span>
        <span style={{ color:G.textMuted, display:"flex", transform:open?"rotate(180deg)":"none", transition:"transform 0.15s" }}><Icon name="chevD" size={13}/></span>
      </button>

      {open && (
        <div className="menu-pop" role="dialog" aria-label="Period" style={{
          position:"absolute", top:"calc(100% + 6px)", left:offset, width:POP_W, maxHeight:"min(430px, calc(100vh - 130px))", overflowY:"auto",
          background:G.surfaceAlt, borderRadius:16, zIndex:200, boxShadow:"0 18px 50px rgba(0,0,0,0.6)", padding:10,
        }}>
          {/* Area 1 — period type */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
            {PERIOD_TYPES.map(o => {
              const sel = o.id === draftTf;
              return (
                <button key={o.id} role="radio" aria-checked={sel} onClick={() => {
                    setDraftTf(o.id);
                    const y2 = yearsFor(o.id);
                    if (!y2.includes(year)) setYear(y2[y2.length-1] ?? year);
                  }}
                  style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:6, padding:"9px 11px", borderRadius:11, border:"none", cursor:"pointer",
                    background: sel ? G.amberDim : "transparent", color: sel ? G.amber : G.textSec, fontSize:12, fontFamily:G.fontUI, fontWeight: sel ? 500 : 400 }}
                  onMouseEnter={e => { if (!sel) e.currentTarget.style.background = G.surfaceHov; }}
                  onMouseLeave={e => { if (!sel) e.currentTarget.style.background = "transparent"; }}>
                  <span>{o.label}</span>{sel && <Icon name="check" size={13}/>}
                </button>
              );
            })}
          </div>

          <div style={{ height:1, background:G.border, margin:"10px 0" }}/>

          {/* Area 2 — dynamic period selector */}
          {draftTf !== "annual" && (
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
              {arrow(-1, canPrev)}
              <span className="num" style={{ fontSize:13, fontWeight:500 }}>{year}</span>
              {arrow(1, canNext)}
            </div>
          )}
          {ys.length === 0 ? <div style={{ fontSize:11.5, color:G.textMuted, padding:"8px 4px" }}>No data</div> : body}
        </div>
      )}
    </div>
  );
}

// Record count: part of the page content (not sticky)
function PeriodCount({ count }) {
  const { T } = useContext(SettingsCtx);
  return (
    <div className="num count-line" style={{ fontSize:12, color:G.textSec, fontFamily:G.fontUI, margin:"0 0 14px" }}>
      <span style={{ color:G.textPrimary, fontWeight:500 }}>{count}</span>{" "}
      {count === 1 ? T("trade registrado en este período") : T("trades registrados en este período")}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODO DE DATOS
// ─────────────────────────────────────────────────────────────────────────────
// USE_SUPABASE = false  → datos de muestra locales (demo instantáneo, sin BD)
// USE_SUPABASE = true   → Supabase real (requiere schema.sql ejecutado y .env.local)
//
// Para migrar:
//   1. Ejecuta supabase/schema.sql en tu proyecto Supabase
//   2. Pon USE_SUPABASE = true
//   3. Corre: npm run dev
//   4. Click en "Migrar datos de muestra" para poblar la BD
// ─────────────────────────────────────────────────────────────────────────────
const USE_SUPABASE = true;

// Importación condicional del hook — sólo carga Supabase si está activado.
// En modo demo, usamos una implementación local que no toca la red.
import { WIDE_NAV } from "./components/SessionShell";
import { confirmAction, ConfirmHost } from "./lib/confirm";
import MenuIcon from "./components/MenuIcon";
import ValidityStars, { isValidModel } from "./components/document/ValidityStars";
import { useTrades } from "./hooks/useTrades";
import { TrackRecordPage, buildTrackRecordData, paginateRows, periodDisplayName, TR_PAGE_W, TR_PAGE_H } from "./components/TrackRecord";
import { captureNode, downloadCanvasPNG, canvasesToPDF, reportFileName } from "./lib/reportExport";
import Backtesting from "./components/Backtesting";
import DayModal from "./components/trades/DayModal";
import TradesToolbar from "./components/trades/TradesToolbar";
import { VALID_MIN_STARS } from "./lib/validity";
import { signOut } from "./lib/auth";
import RealTradeDocument from "./components/trades/RealTradeDocument";
import MarketBreakdownCard from "./components/overview/MarketBreakdownCard";
import SessionMapCard from "./components/overview/SessionMapCard";
import { normalizeSession } from "./lib/sessions";
import { deleteThreadMedia as deleteTradeThreadMedia } from "./services/tradeThreadService";
import { useLocation, useNavigate } from "react-router";
import { PATHS, parsePath } from "./routes";
import { useOverlay, useOverlayHost } from "./lib/overlays";
import { usePersistentState, useDraftState, freshUI, enterSection, leaveSection, touchSection, setUI, dropUI, setLastSection, getLastSection, restoreScroll, TTL } from "./lib/persist";
import { releaseBacktestingData } from "./lib/backtestingStore";
import { resetViews } from "./lib/viewScroll";

// ─── Design tokens (dark default — overridden reactively in App) ──────────────
let G = makeTokens("dark");

const pColor = v => v > 0 ? G.accent : v < 0 ? G.red : G.textSec;

// Clasificación visual COMPARTIDA por el calendario y la tabla/lista de
// Trades — basada en `rr` (el R/R real del trade), NO en pnl en dólares.
// Reemplaza las dos funciones separadas que existían antes (una para el
// calendario, otra para la tabla) — existían por separado porque tenían
// límites en dólares distintos entre sí; ahora que ambas usan la MISMA
// regla en R, se centralizan en una sola función, tal como pide esta
// tarea ("no crear otra definición diferente para cada componente").
// Los límites son INCLUSIVOS en ambos extremos.
//   rr >= 0.5   → "win"
//   rr <= -0.5  → "loss"
//   otherwise   → "be"
function tradeVisualResult(rr) {
  if (rr >= 0.5) return "win";
  if (rr <= -0.5) return "loss";
  return "be";
}
function tradeVisualColor(rr) {
  const r = tradeVisualResult(rr);
  return r === "win" ? G.accent : r === "loss" ? G.red : G.textSec;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const SETUPS   = ["IOF","EOF","Pullback","Mitigación","Continuación Interna","LQ Pool"];
const MERCADOS = ["Forex","Commodities","Índices"];
const SESIONES = ["Londres","New York","Asia","Overlap (Lon/NY)"];
const MESES_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DIAS_ES  = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const DIAS_SHORT = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const SETUP_COLORS = {
  "IOF":                  ["#4f8ef5","rgba(79,142,245,0.15)"],
  "EOF":                  ["#9f7aea","rgba(159,122,234,0.15)"],
  "Pullback":             ["#e8b320","rgba(232,179,32,0.15)"],
  "Mitigación":           ["#f06040","rgba(240,96,64,0.15)"],
  "Continuación Interna": ["#00c896","rgba(0,200,150,0.15)"],
  "LQ Pool":              ["#4fc3f7","rgba(79,195,247,0.15)"],
};
const mkTfOpts = T => [{id:"weekly",label:T("Semana")},{id:"monthly",label:T("Mes")},{id:"quarterly",label:T("Trimestre")},{id:"annual",label:T("Año")},{id:"alltime",label:"All‑Time"}];
const mkAnalTfOpts = T => [{id:"quarterly",label:T("Trimestre")},{id:"annual",label:T("Año")},{id:"alltime",label:"All‑Time"}];
const mkReportTfOpts = T => [{id:"monthly",label:T("Mensual")},{id:"quarterly",label:T("Trimestral")},{id:"annual",label:T("Anual")}];
// Keep static versions for legacy usage in non-reactive contexts
const TF_OPTS      = [{id:"weekly",label:"Semana"},{id:"monthly",label:"Mes"},{id:"quarterly",label:"Trimestre"},{id:"annual",label:"Año"},{id:"alltime",label:"All‑Time"}];
const ANAL_TF_OPTS = [{id:"quarterly",label:"Trimestre"},{id:"annual",label:"Año"},{id:"alltime",label:"All‑Time"}];
const REPORT_TF_OPTS = [{id:"monthly",label:"Mensual"},{id:"quarterly",label:"Trimestral"},{id:"annual",label:"Anual"}];
// ─── Pure helpers ─────────────────────────────────────────────────────────────
function detectMercado(pair) {
  const p = (pair||"").toUpperCase();
  if (["XAU","XAG","CL","NG","HG","OIL","GOLD","SILVER","CRUDE","GAS","CORN","WHEAT","ZC","ZW","ZS"].some(c=>p.includes(c))) return "Commodities";
  if (["DAX","NQ","ES","YM","NAS","DOW","SPX","FTSE","CAC","NIKKEI","NASDAQ","SP500","US500","DJ","MNQ","MES","MYM","US30","US100","NAS100","UK100","GER30","GER40","AUS200","JPN225","USTEC","USOIL","WTI"].some(c=>p.includes(c))) return "Índices";
  return "Forex";
}
function getResult(t) {
  if (!t.ejecutado) return null;
  if (Math.abs(t.pnl) < t.capital * 0.5) return "BE";
  return t.rr > 0 ? "Win" : "Loss";
}
// For Sistema metrics: evaluate ALL valid trades (executed or not) based on RR
function getSysResult(t) {
  if (Math.abs(t.rr) < 0.1) return "BE";
  return t.rr > 0 ? "Win" : "Loss";
}
const fmtD = v => `${v>=0?"+":"-"}$${Math.abs(v).toFixed(0)}`;
const fmtR = v => `${v>=0?"+":""}${parseFloat(v).toFixed(2)}R`;

function calcStats(trades) {
  const exec = trades.filter(t=>t.ejecutado);
  const zero = {total:0,wins:0,losses:0,bes:0,winRate:"0.0",totalPnl:0,totalR:"0.0",avgRR:"0.0",profitFactor:"0.00",maxDD:0,maxDDR:"0.00",expValue:"0.00",execRate:"0.0",execCount:0,nonExecCount:0,bestStreak:0,worstStreak:0,avgWin:0,avgLoss:0};
  if (!exec.length) return {...zero,nonExecCount:trades.length};
  const wins=exec.filter(t=>getResult(t)==="Win"), losses=exec.filter(t=>getResult(t)==="Loss"), bes=exec.filter(t=>getResult(t)==="BE");
  const totalPnl=exec.reduce((s,t)=>s+t.pnl,0), totalR=exec.reduce((s,t)=>s+t.rr,0);
  const avgWinR=wins.length?wins.reduce((s,t)=>s+t.rr,0)/wins.length:0;
  const avgLossR=losses.length?Math.abs(losses.reduce((s,t)=>s+t.rr,0)/losses.length):1;
  // WR based only on W and L (BE excluded from denominator)
  const wlTotal=wins.length+losses.length;
  const wr=wlTotal>0?wins.length/wlTotal:0;
  const expVal = exec.length ? (totalR/exec.length).toFixed(2) : "0.00";
  const gw=wins.reduce((s,t)=>s+t.pnl,0), gl=Math.abs(losses.reduce((s,t)=>s+t.pnl,0)), pf=gl>0?(gw/gl).toFixed(2):"∞";
  const maxDD=(()=>{let pk=0,cum=0,dd=0;exec.forEach(t=>{cum+=t.pnl;if(cum>pk)pk=cum;dd=Math.max(dd,pk-cum);});return dd;})();
  const maxDDR=(()=>{let pk=0,cum=0,dd=0;exec.forEach(t=>{cum+=t.rr;if(cum>pk)pk=cum;dd=Math.max(dd,pk-cum);});return dd;})();
  let best=0,worst=0,cur=0;
  exec.forEach(t=>{const r=getResult(t);if(r==="Win"){cur=cur>=0?cur+1:1;}else if(r==="Loss"){cur=cur<=0?cur-1:-1;}else{cur=0;}best=Math.max(best,cur);worst=Math.min(worst,cur);});
  const execRate=trades.length>0?((exec.length/trades.length)*100).toFixed(1):"0.0";
  const potentialPnl = trades.reduce((s,t)=>s+t.pnl,0);
  const potentialR   = trades.reduce((s,t)=>s+t.rr,0);
  return {total:exec.length,wins:wins.length,losses:losses.length,bes:bes.length,winRate:(wr*100).toFixed(1),totalPnl,totalR:totalR.toFixed(2),avgRR:avgWinR.toFixed(2),profitFactor:pf,maxDD:maxDD.toFixed(0),maxDDR:maxDDR.toFixed(2),expValue:expVal,execRate,execCount:exec.length,nonExecCount:trades.length-exec.length,bestStreak:best,worstStreak:worst,avgWin:wins.length?wins.reduce((s,t)=>s+t.pnl,0)/wins.length:0,avgLoss:losses.length?losses.reduce((s,t)=>s+t.pnl,0)/losses.length:0,potentialPnl:potentialPnl.toFixed(0),potentialR:potentialR.toFixed(2),validSetups:trades.length};
}

// Parse "YYYY-MM-DD" as LOCAL date (not UTC midnight which shifts day in UTC-X zones)
function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d); // local noon — no timezone shift
}

function filterByPeriod(trades, tf, periodId) {
  if (tf==="alltime"||!periodId) return trades;
  return trades.filter(t=>{
    const d = parseLocalDate(t.date);
    if(tf==="weekly"){
      // periodId is the Monday of the week as "YYYY-MM-DD"
      const [py, pm, pd] = periodId.split("-").map(Number);
      const monDate = new Date(py, pm - 1, pd);
      const sunDate = new Date(py, pm - 1, pd + 6);
      return d >= monDate && d <= sunDate;
    }
    if(tf==="monthly"){const[yr,mo]=periodId.split("-").map(Number);return d.getFullYear()===yr&&d.getMonth()===mo;}
    if(tf==="quarterly"){const[yr,qStr]=periodId.split("-Q");const q=parseInt(qStr);return d.getFullYear()===parseInt(yr)&&Math.floor(d.getMonth()/3)+1===q;}
    if(tf==="annual"){return d.getFullYear()===parseInt(periodId);}
    return true;
  });
}

function buildPeriodOptions(tf, trades) {
  const dates = trades.map(t => parseLocalDate(t.date));
  if(!dates.length) return [];
  if(tf==="weekly"){
    const seen=new Set(), opts=[];
    dates.forEach(d=>{
      const dow = d.getDay(); // 0=Sun
      const diff = (dow === 0 ? -6 : 1) - dow; // days to Monday
      const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
      const k = `${mon.getFullYear()}-${String(mon.getMonth()+1).padStart(2,"0")}-${String(mon.getDate()).padStart(2,"0")}`;
      if(!seen.has(k)){
        seen.add(k);
        opts.push({ id:k, label:`Sem ${mon.getDate()}/${mon.getMonth()+1}/${mon.getFullYear()}` });
      }
    });
    return opts.sort((a,b) => b.id.localeCompare(a.id));
  }
  if(tf==="monthly"){const seen=new Set(),opts=[];dates.forEach(d=>{const k=`${d.getFullYear()}-${d.getMonth()}`;if(!seen.has(k)){seen.add(k);opts.push({id:k,label:`${MESES_ES[d.getMonth()]} ${d.getFullYear()}`,yr:d.getFullYear(),mon:d.getMonth()});}});return opts.sort((a,b)=>b.yr!==a.yr?b.yr-a.yr:b.mon-a.mon);}
  if(tf==="quarterly"){const seen=new Set(),opts=[];dates.forEach(d=>{const q=Math.floor(d.getMonth()/3)+1,yr=d.getFullYear();const k=`${yr}-Q${q}`;if(!seen.has(k)){seen.add(k);opts.push({id:k,label:`Q${q} ${yr}`,yr,q});}});return opts.sort((a,b)=>b.yr!==a.yr?b.yr-a.yr:b.q-a.q);}
  if(tf==="annual"){const seen=new Set(),opts=[];dates.forEach(d=>{const yr=d.getFullYear();if(!seen.has(yr)){seen.add(yr);opts.push({id:`${yr}`,label:`${yr}`,yr});}});return opts.sort((a,b)=>b.yr-a.yr);}
  return [{id:"alltime",label:"All‑Time"}];
}

// Comparator for ranking periods: higher WR = better.
// Tiebreaks: 1) Total R (sumR), 2) Profit ($, sumPnl), 3) Trade count.
function periodCmp(a, b) {
  if (b.wr !== a.wr) return b.wr - a.wr;
  if (b.sumR !== a.sumR) return b.sumR - a.sumR;
  if (b.sumPnl !== a.sumPnl) return b.sumPnl - a.sumPnl;
  return b.count - a.count;
}
// Build a stats object for a period bucket. Returns null if the period has no
// wins or losses (only breakevens or zero trades) — excluded from Best/Worst.
function buildPeriodStats(label, wins, losses, sumR, sumPnl, totalTrades) {
  const wl = wins + losses;
  if (wl === 0) return null;
  const wr = (wins / wl) * 100;
  return { label, wins, losses, count: totalTrades, wr, sumR, sumPnl };
}
function statsByDayOfWeek(trades) {
  const m = {};
  trades.filter(t => t.ejecutado).forEach(t => {
    const dow = parseLocalDate(t.date).getDay();
    if (!m[dow]) m[dow] = { label: DIAS_ES[dow], wins: 0, losses: 0, sumR: 0, sumPnl: 0, total: 0 };
    const r = getResult(t);
    if (r === "Win")       m[dow].wins++;
    else if (r === "Loss") m[dow].losses++;
    m[dow].sumR   += t.rr;
    m[dow].sumPnl += (t.pnl ?? 0);
    m[dow].total++;
  });
  return Object.values(m)
    .map(v => buildPeriodStats(v.label, v.wins, v.losses, v.sumR, v.sumPnl, v.total))
    .filter(Boolean)
    .sort(periodCmp);
}
function statsByWeekOfMonth(trades){
  // Assign each trade date to a "week slot" 1-4 within its month.
  // A week is Mon–Fri. The week slot of a date = which Mon-based week of the month it falls in.
  // Short weeks (< 3 trading DAYS with trades) merge into the nearest week in the same month.

  const getSlot = (dateStr) => {
    const d = parseLocalDate(dateStr);
    const yr = d.getFullYear(), mo = d.getMonth();
    const day = d.getDay(); // 0=Sun, 6=Sat
    if (day === 0 || day === 6) return null; // skip weekends
    // Monday of this week
    const diff = (day === 0 ? -6 : 1) - day;
    const mon = new Date(yr, mo, d.getDate() + diff);
    // Week slot within the month (1-based, Mon-based)
    const firstOfMonth = new Date(yr, mo, 1);
    const firstDow = firstOfMonth.getDay(); // 0=Sun
    const daysBeforeFirstMon = (firstDow === 0 ? 6 : firstDow - 1);
    const slot = Math.floor((d.getDate() - 1 + daysBeforeFirstMon) / 7) + 1;
    return { yr, mo, slot, monStr: `${yr}-${mo}-${slot}` };
  };

  // Build raw buckets per slot
  const buckets = {}; // key -> { yr, mo, slot, tradeDays: Set<dateStr>, wins, losses, sumR }
  trades.filter(t => t.ejecutado).forEach(t => {
    const s = getSlot(t.date);
    if (!s) return;
    const k = s.monStr;
    if (!buckets[k]) buckets[k] = { yr:s.yr, mo:s.mo, slot:s.slot, tradeDays: new Set(), wins:0, losses:0, sumR:0, sumPnl:0, total:0 };
    buckets[k].tradeDays.add(t.date);
    const r = getResult(t);
    if (r === "Win")  buckets[k].wins++;
    else if (r === "Loss") buckets[k].losses++;
    buckets[k].sumR   += t.rr;
    buckets[k].sumPnl += (t.pnl ?? 0);
    buckets[k].total++;
  });

  // For each (yr, mo), determine which slots are "short" (< 3 distinct trade days)
  // and merge them into the best adjacent slot in the same month.
  // A slot is only short if it also has < 3 calendar Mon-Fri days in that month.
  const countWeekdaysInSlot = (yr, mo, slot) => {
    // How many Mon-Fri days does this slot have inside this month?
    const firstOfMonth = new Date(yr, mo, 1);
    const firstDow = firstOfMonth.getDay();
    const daysBeforeFirstMon = (firstDow === 0 ? 6 : firstDow - 1);
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    let count = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const dow = new Date(yr, mo, day).getDay();
      if (dow >= 1 && dow <= 5) { // Mon-Fri
        const s = Math.floor((day - 1 + daysBeforeFirstMon) / 7) + 1;
        if (s === slot) count++;
      }
    }
    return count;
  };

  // Group buckets by month
  const byMonth = {};
  Object.keys(buckets).forEach(k => {
    const b = buckets[k];
    const mk = `${b.yr}-${b.mo}`;
    if (!byMonth[mk]) byMonth[mk] = [];
    byMonth[mk].push(k);
  });

  const merged = {}; // finalKey -> { label, wins, losses, sumR }

  Object.entries(byMonth).forEach(([, slotKeys]) => {
    // Sort slots ascending
    slotKeys.sort((a, b) => buckets[a].slot - buckets[b].slot);

    // Build slot objects with isShort flag
    const slots = slotKeys.map(k => {
      const b = buckets[k];
      const calDays = countWeekdaysInSlot(b.yr, b.mo, b.slot);
      return { k, b, calDays, isShort: calDays < 3 };
    });

    // Merge short slots into nearest non-short neighbor (same month), or neighbor if all short
    const targetSlot = {}; // k -> targetSlot number
    slots.forEach((s, i) => {
      if (!s.isShort) { targetSlot[s.k] = s.b.slot; return; }
      // Find prev non-short
      let prev = null, next = null;
      for (let j = i - 1; j >= 0; j--) if (!slots[j].isShort) { prev = slots[j].b.slot; break; }
      for (let j = i + 1; j < slots.length; j++) if (!slots[j].isShort) { next = slots[j].b.slot; break; }
      if (prev !== null) targetSlot[s.k] = prev;
      else if (next !== null) targetSlot[s.k] = next;
      else targetSlot[s.k] = s.b.slot; // no non-short neighbor, keep
    });

    // Now re-number final slots to 1–4 (compact, ordered)
    const usedSlots = [...new Set(Object.values(targetSlot))].sort((a,b) => a - b);
    const slotLabel = {};
    usedSlots.forEach((s, i) => { slotLabel[s] = `Semana ${i + 1}`; });

    slotKeys.forEach(k => {
      const b = buckets[k];
      const tgt = targetSlot[k];
      const label = slotLabel[tgt];
      const mk2 = `${b.yr}-${b.mo}-${label}`;
      if (!merged[mk2]) merged[mk2] = { label, wins:0, losses:0, sumR:0, sumPnl:0, total:0 };
      merged[mk2].wins   += b.wins;
      merged[mk2].losses += b.losses;
      merged[mk2].sumR   += b.sumR;
      merged[mk2].sumPnl += b.sumPnl;
      merged[mk2].total  += b.total;
    });
  });

  return Object.values(merged)
    .map(v => buildPeriodStats(v.label, v.wins, v.losses, v.sumR, v.sumPnl, v.total))
    .filter(Boolean)
    .sort(periodCmp);
}
function statsByMonth(trades) {
  const m = {};
  trades.filter(t => t.ejecutado).forEach(t => {
    const mon = parseLocalDate(t.date).getMonth();
    const k = MESES_ES[mon];
    if (!m[k]) m[k] = { label: k, wins: 0, losses: 0, sumR: 0, sumPnl: 0, total: 0 };
    const r = getResult(t);
    if (r === "Win")       m[k].wins++;
    else if (r === "Loss") m[k].losses++;
    m[k].sumR   += t.rr;
    m[k].sumPnl += (t.pnl ?? 0);
    m[k].total++;
  });
  return Object.values(m)
    .map(v => buildPeriodStats(v.label, v.wins, v.losses, v.sumR, v.sumPnl, v.total))
    .filter(Boolean)
    .sort(periodCmp);
}

function getMentalPolarity(val) {
  const found = MENTAL_STATES.find(m => m.value === val);
  return found ? found.polarity : null;
}

// ─── Sample data ──────────────────────────────────────────────────────────────
function mkT(id,date,hora,pair,sesion,capital,rr,setup,ejecutado,validez,confluencias,estado_mental) {
  const pnl = parseFloat((rr * capital).toFixed(2));
  return { id, date, hora, pair, mercado: detectMercado(pair), sesion, capital, rr, pnl, setup, ejecutado, validez, confluencias, estado_mental, link: "", notas: "", tags: [] };
}
const SAMPLE = [
  mkT(1,"2026-01-06","08:15","EUR/USD","Londres",100,2.1,"IOF",true,5,["Candle Bias","Daily Cycle"],"Enfocado"),
  mkT(2,"2026-01-08","10:00","XAU/USD","New York",120,-1,"Mitigación",true,4,["Daily Cycle"],"Disciplinado"),
  mkT(3,"2026-01-09","09:45","GBP/USD","Londres",80,1.8,"Pullback",true,5,["Candle Bias"],"Disciplinado"),
  mkT(4,"2026-01-13","08:30","DAX","Londres",150,-1,"EOF",true,3,["Candle Bias"],"Impaciente/FOMO"),
  mkT(5,"2026-01-14","11:00","EUR/USD","New York",100,0,"LQ Pool",true,4,["Candle Bias","Daily Cycle"],"Inseguro"),
  mkT(6,"2026-01-15","14:00","CL/USD","New York",100,0,"Continuación Interna",false,3,["Daily Cycle"],"Temeroso"),
  mkT(7,"2026-01-20","09:00","GBP/USD","Londres",90,2.5,"IOF",true,5,["Candle Bias","Daily Cycle"],"Confiado"),
  mkT(8,"2026-01-22","13:30","XAG/USD","New York",100,-1,"EOF",true,4,["Daily Cycle"],"Vengativo"),
  mkT(9,"2026-02-03","09:15","EUR/USD","Londres",100,1.9,"Pullback",true,5,["Candle Bias"],"Enfocado"),
  mkT(10,"2026-02-04","10:30","XAU/USD","New York",130,2.8,"Mitigación",true,5,["Candle Bias","Daily Cycle"],"Confiado"),
  mkT(11,"2026-02-05","08:45","DAX","Londres",120,-1,"LQ Pool",true,3,["Daily Cycle"],"Frustrado"),
  mkT(12,"2026-02-10","12:00","GBP/JPY","Overlap (Lon/NY)",100,0,"IOF",true,4,["Candle Bias"],"Inseguro"),
  mkT(13,"2026-02-11","15:00","CL/USD","New York",100,0,"EOF",false,3,["Daily Cycle"],"Temeroso"),
  mkT(14,"2026-02-17","09:30","EUR/USD","Londres",100,2.2,"Continuación Interna",true,5,["Candle Bias","Daily Cycle"],"Disciplinado"),
  mkT(15,"2026-02-18","11:15","XAU/USD","New York",150,-1,"Pullback",true,4,["Daily Cycle"],"Impaciente/FOMO"),
  mkT(16,"2026-03-03","08:00","DAX","Londres",120,1.7,"IOF",true,4,["Candle Bias"],"Disciplinado"),
  mkT(17,"2026-03-04","10:45","EUR/USD","New York",100,-1,"EOF",true,3,["Daily Cycle"],"Frustrado"),
  mkT(18,"2026-03-05","13:00","XAG/USD","New York",80,3.1,"LQ Pool",true,5,["Candle Bias","Daily Cycle"],"Confiado"),
  mkT(19,"2026-03-10","09:20","GBP/USD","Londres",100,0,"Mitigación",true,4,["Candle Bias"],"Inseguro"),
  mkT(20,"2026-03-11","14:30","CL/USD","New York",110,0,"Continuación Interna",false,3,["Daily Cycle"],"Evitativo/Distraído"),
  mkT(21,"2026-03-16","09:00","EUR/USD","Londres",100,2.0,"Pullback",true,5,["Candle Bias","Daily Cycle"],"Paciente"),
  mkT(22,"2026-03-17","11:30","XAU/USD","New York",130,-1,"IOF",true,4,["Candle Bias"],"Disciplinado"),
  mkT(23,"2026-04-01","08:30","DAX","Londres",120,1.5,"EOF",true,4,["Candle Bias"],"Selectivo"),
  mkT(24,"2026-04-02","10:00","EUR/USD","New York",100,-1,"LQ Pool",true,3,["Daily Cycle"],"Impaciente/FOMO"),
  mkT(25,"2026-04-03","09:45","XAU/USD","New York",150,2.4,"IOF",true,5,["Candle Bias","Daily Cycle"],"Confiado"),
  mkT(26,"2026-04-07","08:15","GBP/USD","Londres",100,0,"Mitigación",true,4,["Candle Bias"],"Temeroso"),
  mkT(27,"2026-04-08","13:00","CL/USD","New York",100,-1,"Pullback",false,3,["Daily Cycle"],"Temeroso"),
  mkT(28,"2026-04-09","09:00","DAX","Londres",120,2.6,"Continuación Interna",true,5,["Candle Bias","Daily Cycle"],"Enfocado"),
  mkT(29,"2026-04-14","12:30","EUR/USD","Overlap (Lon/NY)",90,0,"EOF",false,3,["Candle Bias"],"Evitativo/Distraído"),
  mkT(30,"2026-04-15","10:15","XAG/USD","New York",80,1.9,"IOF",true,4,["Daily Cycle"],"Paciente"),
  mkT(31,"2026-04-22","09:30","GBP/USD","Londres",100,-1,"LQ Pool",true,4,["Candle Bias"],"Eufórico"),
  mkT(32,"2026-04-28","11:00","XAU/USD","New York",150,2.2,"Pullback",true,5,["Candle Bias","Daily Cycle"],"Disciplinado"),
  mkT(33,"2026-05-05","09:00","EUR/USD","Londres",100,2.1,"IOF",true,5,["Candle Bias","Daily Cycle"],"Confiado"),
  mkT(34,"2026-05-06","10:30","XAU/USD","New York",130,-1,"Mitigación",true,4,["Daily Cycle"],"Neutral"),
];

// ─── Mental States ────────────────────────────────────────────────────────────
const MENTAL_STATES = [
  { value:"Confiado",            polarity:"positive" },
  { value:"Enfocado",            polarity:"positive" },
  { value:"Disciplinado",        polarity:"positive" },
  { value:"Paciente",            polarity:"positive" },
  { value:"Proactivo",           polarity:"positive" },
  { value:"Neutral",             polarity:"positive" },
  { value:"Selectivo",           polarity:"positive" },
  { value:"Temeroso",            polarity:"negative" },
  { value:"Inseguro",            polarity:"negative" },
  { value:"Evitativo/Distraído", polarity:"negative" },
  { value:"Impaciente/FOMO",     polarity:"negative" },
  { value:"Frustrado",           polarity:"negative" },
  { value:"Eufórico",            polarity:"negative" },
  { value:"Vengativo",           polarity:"negative" },
];

// ─── Primitive components ─────────────────────────────────────────────────────
function MentalStateChip({ val, size = "sm" }) {
  if (!val || val === "—") return <span style={{ color:G.textMuted, fontSize:10 }}>—</span>;
  const pol = getMentalPolarity(val);
  const col  = pol === "positive" ? G.accent : pol === "negative" ? G.red : G.textSec;
  const bg   = pol === "positive" ? G.accentDim : pol === "negative" ? G.redDim : "transparent";
  const fs   = size === "lg" ? 12 : 9;
  return (
    <span style={{ fontSize:fs, background:bg, color:col, borderRadius:20, padding:size==="lg"?"3px 11px":"2px 8px", border:`1px solid ${col}44`, whiteSpace:"nowrap", fontFamily:G.fontMono }}>
      {pol === "positive" ? "▲ " : pol === "negative" ? "▼ " : ""}{val}
    </span>
  );
}

// ─── Number formatting (finance style) ────────────────────────────────────────
const fmtNum1 = v => Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1});
const fmtMoney1 = v => `${v<0?"-":""}$${fmtNum1(v)}`;
const fmtMoneySigned = v => `${v<0?"-":"+"}$${fmtNum1(v)}`;
const fmtR1 = v => { const n = parseFloat(v); return `${n<0?"-":""}${Math.abs(n).toFixed(1)}r`; };
const fmtRSigned = v => { const n = parseFloat(v); return `${n<0?"-":"+"}${Math.abs(n).toFixed(2)}r`; };
const fmtAxis = v => { const a = Math.abs(v); const s = a>=1000 ? `${(a/1000).toFixed(a>=10000?0:1)}k` : `${Math.round(a)}`; return v===0 ? "$0" : `${v<0?"-":""}$${s}`; };

// Small, quiet contextual label
function MicroLabel({ children, hot=false, style }) {
  return <span style={{ fontSize:11.5, fontFamily:G.fontUI, fontWeight:400, letterSpacing:"0.01em", color:hot?G.textSec:G.textMuted, ...style }}>{children}</span>;
}

// Thin number with a small, muted unit (reference style: 10,850 $)
function BigNum({ value, unit, prefix, col, size=28, fluid, unitBase=false }) {
  return (
    <span className="num" style={{ fontFamily:G.fontUI, fontWeight:300, fontSize:fluid||size, lineHeight:1.05, letterSpacing:"-0.03em", color:col||G.textPrimary, whiteSpace:"nowrap" }}>
      {prefix && <span style={{ fontSize:"0.5em", color:G.textMuted, marginRight:2, fontWeight:400 }}>{prefix}</span>}
      {value}
      {unit && <span style={{ fontSize:"0.42em", color:G.textMuted, marginLeft:3, fontWeight:400, ...(unitBase ? {} : { verticalAlign:"top", position:"relative", top:"0.2em" }) }}>{unit}</span>}
    </span>
  );
}

function KpiCard({ label, val, unit, sub, col, tag, children, hot=false }) {
  return (
    <div style={{ background:G.surface, borderRadius:20, padding:"16px 18px 15px", display:"flex", flexDirection:"column", gap:8, minWidth:0, overflow:"hidden" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:6 }}>
        <MicroLabel hot={hot}>{label}</MicroLabel>
        {tag && <span style={{ fontSize:10, background:G.surfaceAlt, color:G.textMuted, borderRadius:999, padding:"2px 8px", whiteSpace:"nowrap" }}>{tag}</span>}
      </div>
      {children ?? <BigNum value={val} unit={unit} col={col} size={26}/>}
      {sub && <span style={{ fontSize:11, color:G.textMuted, fontFamily:G.fontUI }}>{sub}</span>}
    </div>
  );
}

// Segmented circular distribution (ticks around a ring)
function SegRing({ segments, size=72, center, centerSub }) {
  const total = segments.reduce((s,x)=>s+x.n,0);
  const TICKS = 44, r = size/2 - 2, len = size*0.095;
  const colors = [];
  if (total > 0) {
    let acc = 0;
    segments.forEach(seg => { const cnt = Math.round((seg.n/total)*TICKS); for (let k=0;k<cnt && colors.length<TICKS;k++) colors.push(seg.color); acc += cnt; });
    while (colors.length < TICKS) colors.push(segments[segments.length-1].color);
  }
  return (
    <div style={{ position:"relative", width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} style={{ display:"block" }}>
        {Array.from({length:TICKS}).map((_,i) => {
          const a = (i/TICKS)*2*Math.PI - Math.PI/2, cx=size/2, cy=size/2;
          return <line key={i} x1={cx+Math.cos(a)*(r-len)} y1={cy+Math.sin(a)*(r-len)} x2={cx+Math.cos(a)*r} y2={cy+Math.sin(a)*r}
            stroke={total>0 ? colors[i] : G.surfaceHov} strokeWidth={size*0.04} strokeLinecap="round"/>;
        })}
      </svg>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", pointerEvents:"none" }}>
        <span className="num" style={{ fontSize:size*0.26, fontWeight:400, color:G.textPrimary, lineHeight:1 }}>{center}</span>
        {centerSub && <span style={{ fontSize:size*0.12, color:G.textMuted, marginTop:2 }}>{centerSub}</span>}
      </div>
    </div>
  );
}

// Big headline stat (Win Rate / Profit)
function HeroStat({ label, value, unit, prefix, col, tint, sub, ring }) {
  return (
    <div style={{ position:"relative", background:`linear-gradient(120deg, ${G.surface} 28%, ${(tint||G.accent)}3a 135%)`, borderRadius:24, padding:"18px 20px 18px", overflow:"hidden", minWidth:0 }}>
      <MicroLabel hot>{label}</MicroLabel>
      {ring && <div className="hero-ring">{ring}</div>}
      <div style={{ margin:"14px 0 10px" }}><BigNum value={value} unit={unit} prefix={prefix} col={col} fluid={(String(value).length + (prefix?1:0)) >= 9 ? "clamp(21px, 5.6vw, 38px)" : "clamp(27px, 7.2vw, 46px)"} unitBase/></div>
      <div className="num" style={{ fontFamily:G.fontUI, fontSize:13, color:G.textSec, display:"flex", gap:6, flexWrap:"wrap", alignItems:"baseline" }}>{sub}</div>
    </div>
  );
}

// Best trade of the period — ranked by R (size-independent), shown in r and $
function BestTradeCard({ trades }) {
  const { T } = useContext(SettingsCtx);
  const best = useMemo(() => {
    const ex = trades.filter(t => t.ejecutado);
    if (!ex.length) return null;
    const b = ex.reduce((a, t) => (t.rr > a.rr || (t.rr === a.rr && t.pnl > a.pnl)) ? t : a, ex[0]);
    return b.rr > 0 ? b : null;
  }, [trades]);
  let when = "";
  if (best) { const d = parseLocalDate(best.date); when = `${d.getDate()} ${MESES_ES[d.getMonth()].slice(0,3)}`; }
  return (
    <KpiCard label={T("Best Trade")} hot>
      {best ? (
        <>
          <div style={{ display:"flex", alignItems:"baseline", gap:10, flexWrap:"wrap" }}>
            <BigNum value={fmtRSigned(best.rr)} col={G.accent} size={26}/>
            <span className="num" style={{ fontSize:13, color:G.textSec, fontFamily:G.fontUI }}>{fmtMoneySigned(best.pnl)}</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:7, flexWrap:"wrap" }}>
            <span style={{ fontSize:10.5, fontWeight:500, color:G.accent, background:G.accentDim, borderRadius:999, padding:"2px 9px" }}>{best.pair}</span>
            <span style={{ fontSize:11, color:G.textMuted }}>{when}{best.setup ? ` · ${best.setup}` : ""}</span>
          </div>
        </>
      ) : <BigNum value="—" col={G.textMuted} size={26}/>}
    </KpiCard>
  );
}

// ─── Equity curve: smooth, thin, crosshair + soft tooltip ─────────────────────
function niceStep(raw) {
  const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}
// Monotone cubic interpolation (passes through every point, never overshoots)
function smoothPath(xs, ys) {
  const n = xs.length;
  if (n < 3) return xs.map((x,i) => `${i?"L":"M"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  const dx = [], sl = [];
  for (let i=0;i<n-1;i++) { dx[i] = xs[i+1]-xs[i]; sl[i] = (ys[i+1]-ys[i])/(dx[i]||1); }
  const m = [sl[0]];
  for (let i=1;i<n-1;i++) m[i] = sl[i-1]*sl[i] <= 0 ? 0 : (sl[i-1]+sl[i])/2;
  m[n-1] = sl[n-2];
  for (let i=0;i<n-1;i++) {
    if (sl[i] === 0) { m[i] = 0; m[i+1] = 0; continue; }
    const a = m[i]/sl[i], b = m[i+1]/sl[i], h = a*a + b*b;
    if (h > 9) { const t = 3/Math.sqrt(h); m[i] = t*a*sl[i]; m[i+1] = t*b*sl[i]; }
  }
  let d = `M${xs[0].toFixed(1)},${ys[0].toFixed(1)}`;
  for (let i=0;i<n-1;i++) d += ` C${(xs[i]+dx[i]/3).toFixed(1)},${(ys[i]+m[i]*dx[i]/3).toFixed(1)} ${(xs[i+1]-dx[i]/3).toFixed(1)},${(ys[i+1]-m[i+1]*dx[i]/3).toFixed(1)} ${xs[i+1].toFixed(1)},${ys[i+1].toFixed(1)}`;
  return d;
}
function EquityCurve({ trades, H=240 }) {
  const wrapRef = useRef(null);
  const [W, setW] = useState(640);
  const [hi, setHi] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setW(Math.max(240, Math.round(el.clientWidth)));
    measure();
    if (typeof ResizeObserver === "undefined") { window.addEventListener("resize", measure); return () => window.removeEventListener("resize", measure); }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pts = useMemo(() => {
    const exec = [...trades.filter(t => t.ejecutado)].sort((a,b) => parseLocalDate(a.date) - parseLocalDate(b.date) || (a.hora||"").localeCompare(b.hora||""));
    let eq = 0, eqR = 0;
    const arr = [{ n:0, eq:0, eqR:0, start:true }];
    exec.forEach((t, i) => { eq += t.pnl; eqR += t.rr; arr.push({ n:i+1, eq, eqR, pnl:t.pnl, rr:t.rr, pair:t.pair, date:t.date, hora:t.hora }); });
    return arr;
  }, [trades]);

  const has = pts.length >= 2;
  const padL = 40, padR = 8, padT = 30, padB = 26;
  const pw = W - padL - padR, ph = H - padT - padB;
  const vals = pts.map(p => p.eq);
  const mn0 = Math.min(...vals, 0), mx0 = Math.max(...vals, 0);
  const step = niceStep((mx0 - mn0 || 1) / 3);
  const yMin = Math.floor(mn0 / step) * step, yMax = Math.ceil(mx0 / step) * step || step;
  const ticks = []; for (let v = yMin; v <= yMax + step*0.001; v += step) ticks.push(Math.round(v*1e6)/1e6);
  const X = i => padL + (pts.length === 1 ? 0 : (i/(pts.length-1)) * pw);
  const Y = v => padT + (1 - (v - yMin)/((yMax - yMin) || 1)) * ph;
  const final = pts[pts.length-1].eq;
  const col = final >= 0 ? G.accent : G.red;
  const xs = pts.map((_,i) => X(i)), ys = pts.map(p => Y(p.eq));
  const line = smoothPath(xs, ys);
  const area = `${line} L${xs[xs.length-1].toFixed(1)},${(padT+ph).toFixed(1)} L${xs[0].toFixed(1)},${(padT+ph).toFixed(1)} Z`;

  function pick(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const i = Math.round(((x - padL) / (pw || 1)) * (pts.length - 1));
    setHi(Math.max(0, Math.min(pts.length - 1, i)));
  }

  const active = hi != null ? pts[hi] : null;
  const TIP_W = 196;
  let tipLeft = 0;
  if (active) { const ax = X(hi); tipLeft = ax + 14 + TIP_W > W - 4 ? ax - 14 - TIP_W : ax + 14; tipLeft = Math.max(4, tipLeft); }
  const dateLbl = d => { const x = parseLocalDate(d); return `${x.getDate()} ${MESES_ES[x.getMonth()].slice(0,3)}`; };
  const longDate = d => { const x = parseLocalDate(d); return `${DIAS_SHORT[x.getDay()]}, ${x.getDate()} ${MESES_ES[x.getMonth()].slice(0,3)}`; };
  const xTickIdx = has ? Array.from(new Set(Array.from({length: Math.min(5, pts.length-1)}, (_,k) => 1 + Math.round(k*(pts.length-2)/Math.max(1,Math.min(5,pts.length-1)-1))))) : [];
  const gid = "eqFill";

  return (
    <div ref={wrapRef} style={{ position:"relative", width:"100%", userSelect:"none" }}>
      {!has ? (
        <div style={{ color:G.textMuted, fontSize:12, padding:"60px 0", textAlign:"center" }}>Sin datos</div>
      ) : (
        <>
          <svg width={W} height={H} role="img" aria-label="Equity curve" style={{ display:"block", touchAction:"pan-y", cursor:"crosshair", overflow:"visible" }}
            onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHi(null)}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={col} stopOpacity="0.28"/>
                <stop offset="70%" stopColor={col} stopOpacity="0.05"/>
                <stop offset="100%" stopColor={col} stopOpacity="0"/>
              </linearGradient>
            </defs>
            {ticks.map(t => (
              <g key={t}>
                <line x1={padL} x2={W-padR} y1={Y(t)} y2={Y(t)} stroke={G.border} strokeWidth="1" opacity={t===0?1:0.7}/>
                <text x={padL-10} y={Y(t)+3} textAnchor="end" fontSize="10" fill={G.textMuted} fontFamily="Satoshi, Inter, sans-serif">{fmtAxis(t)}</text>
              </g>
            ))}
            <path d={area} fill={`url(#${gid})`}/>
            <path d={line} fill="none" stroke={col} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round"/>
            {xTickIdx.map(i => (
              <text key={i} x={X(i)} y={H-6} textAnchor={i===xTickIdx[0]?"start":i===xTickIdx[xTickIdx.length-1]?"end":"middle"} fontSize="10" fill={G.textMuted} fontFamily="Satoshi, Inter, sans-serif">{dateLbl(pts[i].date)}</text>
            ))}
            {hi == null && <circle cx={xs[xs.length-1]} cy={ys[ys.length-1]} r="3.5" fill={col}/>}
            {active && (
              <g pointerEvents="none">
                <line x1={X(hi)} x2={X(hi)} y1={padT-14} y2={padT+ph} stroke="#fff" strokeWidth="1" opacity="0.85"/>
                <circle cx={X(hi)} cy={padT-14} r="3" fill="#fff"/>
                <circle cx={X(hi)} cy={Y(active.eq)} r="8" fill={col} opacity="0.18"/>
                <circle cx={X(hi)} cy={Y(active.eq)} r="3.5" fill="#fff"/>
              </g>
            )}
          </svg>
          {active && (
            <div style={{ position:"absolute", top:padT-6, left:tipLeft, width:TIP_W, pointerEvents:"none", zIndex:5, background:G.surfaceAlt, borderRadius:14, padding:"11px 13px", boxShadow:"0 12px 32px rgba(0,0,0,0.55)" }}>
              <BigNum value={fmtNum1(active.eq)} unit="$" col={active.eq<0?G.red:G.textPrimary} size={22}/>
              <div style={{ fontSize:10.5, color:G.textMuted, marginTop:3 }}>
                {active.start ? "Inicio del período" : longDate(active.date)}
                <span className="num" style={{ marginLeft:8, color:G.textSec }}>{fmtR1(active.eqR)}</span>
              </div>
              {!active.start && (
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"2px 8px", marginTop:9, paddingTop:8, borderTop:`1px solid ${G.border}` }}>
                  <span style={{ fontSize:10.5, fontWeight:500, color:G.textSec }}>#{active.n} · {active.pair}</span>
                  <span className="num" style={{ fontSize:11, fontWeight:500, color:pColor(active.pnl), whiteSpace:"nowrap" }}>{fmtMoneySigned(active.pnl)} · {fmtRSigned(active.rr)}</span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ExecutionAlignment({ analTrades, G }) {
  const W = 600, H = 360, PAD = { t:14, r:16, b:32, l:42 };
  const chartW = W - PAD.l - PAD.r;
  const chartH = H - PAD.t - PAD.b;

  const sysT  = useMemo(() => [...analTrades.filter(t => t.validez>=VALID_MIN_STARS)].sort((a,b) => new Date(a.date) - new Date(b.date)), [analTrades]);
  const execT = useMemo(() => [...analTrades.filter(t => t.ejecutado)].sort((a,b) => new Date(a.date) - new Date(b.date)), [analTrades]);

  const { allPoints, sysTotalR, execTotalR } = useMemo(() => {
    const allDates = [...new Set([...sysT.map(t=>t.date), ...execT.map(t=>t.date)])].sort();
    const sysMap = {}, execMap = {};
    sysT.forEach(t  => { sysMap[t.date]  = (sysMap[t.date]  || 0) + t.rr; });
    execT.forEach(t => { execMap[t.date] = (execMap[t.date] || 0) + t.rr; });
    let sysR = 0, exR = 0;
    const points = [];
    allDates.forEach(d => {
      if (sysMap[d]  !== undefined) sysR += sysMap[d];
      if (execMap[d] !== undefined) exR  += execMap[d];
      if (points.length && points[points.length-1].date === d) {
        points[points.length-1] = { date:d, sysR, execR:exR };
      } else {
        points.push({ date:d, sysR, execR:exR });
      }
    });
    const ap = allDates.length ? [{ date:allDates[0], sysR:0, execR:0 }, ...points] : [];
    return { allPoints:ap, sysTotalR:sysR, execTotalR:exR };
  }, [sysT, execT]);

  const [tip, setTip] = useState(null);
  const svgRef = useRef(null);

  const allR   = allPoints.flatMap(p => [p.sysR, p.execR]);
  const minR   = Math.min(0, ...allR.length ? allR : [0]);
  const maxR   = Math.max(0, ...allR.length ? allR : [0]);
  const rangeR = maxR - minR || 1;

  const xScale = (i) => (i / Math.max(1, allPoints.length - 1)) * chartW;
  const yScale = (r)  => chartH - ((r - minR) / rangeR) * chartH;
  const zero_y = yScale(0);

  const makePath = (key) => allPoints.map((p, i) =>
    `${i===0?"M":"L"}${(xScale(i)+PAD.l).toFixed(1)},${(yScale(p[key])+PAD.t).toFixed(1)}`
  ).join(" ");

  const makeArea = (key) => {
    if (!allPoints.length) return "";
    const pts = allPoints.map((p,i) => `L${(xScale(i)+PAD.l).toFixed(1)},${(yScale(p[key])+PAD.t).toFixed(1)}`);
    const last = allPoints.length - 1;
    return `M${PAD.l},${(zero_y+PAD.t).toFixed(1)} ${pts.join(" ")} L${(xScale(last)+PAD.l).toFixed(1)},${(zero_y+PAD.t).toFixed(1)} Z`;
  };

  const yTicks = Array.from({length:6}, (_,i) => {
    const v = minR + (rangeR / 5) * i;
    return { v, y: yScale(v) };
  });

  const xLabelIdxs = allPoints.length <= 5
    ? allPoints.map((_,i)=>i)
    : [0, Math.floor((allPoints.length-1)/4), Math.floor((allPoints.length-1)/2), Math.floor((allPoints.length-1)*3/4), allPoints.length-1];

  const fmtDateShort = d => {
    if (!d) return "";
    const [, m, day] = d.split("-");
    const months = ["","Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
    return `${parseInt(day)} ${months[parseInt(m)]||m}`;
  };

  const alignment  = sysTotalR > 0 ? Math.min(999, (execTotalR / sysTotalR) * 100) : (execTotalR >= 0 ? 100 : 0);
  const alignColor = alignment >= 85 ? G.accent : alignment >= 60 ? G.yellow : G.red;
  const hasData    = allPoints.length >= 2;

  const handleMove = (e) => {
    const svg = svgRef.current;
    if (!svg || !allPoints.length) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = W / rect.width;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const mx = (clientX - rect.left) * scaleX - PAD.l;
    const idx = Math.round((mx / chartW) * (allPoints.length - 1));
    const clamped = Math.max(0, Math.min(allPoints.length - 1, idx));
    setTip({ x: xScale(clamped) + PAD.l, ...allPoints[clamped] });
  };

  return (
    <div style={{ marginBottom:28 }}>
      <div style={{ fontSize:11, fontWeight:500, color:G.textSec, fontFamily:G.fontDisplay, letterSpacing:"0.04em", marginBottom:12, paddingLeft:2 }}>
        Execution Alignment
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:12 }}>
        {[
          { label:"System Total R",  val:`${sysTotalR>=0?"+":""}${sysTotalR.toFixed(2)}R`,  col: sysTotalR>=0 ? G.accent : G.red },
          { label:"Executor Total R", val:`${execTotalR>=0?"+":""}${execTotalR.toFixed(2)}R`, col: execTotalR>=0 ? G.blue : G.red },
          { label:"Alignment",        val:`${alignment.toFixed(1)}%`,                          col: alignColor },
        ].map(m => (
          <div key={m.label} style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"10px 12px" }}>
            <div style={{ fontSize:8, color:G.textSec, letterSpacing:"0.1em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:4 }}>{m.label}</div>
            <div style={{ fontSize:15, fontWeight:500, color:m.col, fontFamily:G.fontMono, letterSpacing:"-0.02em" }}>{m.val}</div>
          </div>
        ))}
      </div>

      <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:"14px 14px 10px" }}>
        <div style={{ display:"flex", gap:16, marginBottom:10, paddingLeft:4 }}>
          {[{col:G.accent,label:"Sistema (válidos)"},{col:G.blue,label:"Ejecutor"}].map(l => (
            <div key={l.label} style={{ display:"flex", alignItems:"center", gap:6 }}>
              <div style={{ width:14, height:2, borderRadius:1, background:l.col }}/>
              <span style={{ fontSize:9, color:G.textSec, fontFamily:G.fontDisplay }}>{l.label}</span>
            </div>
          ))}
        </div>

        {!hasData
          ? <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:"28px 0" }}>Sin datos suficientes para graficar</div>
          : <div style={{ position:"relative" }}>
              <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`}
                style={{ width:"100%", height:"auto", display:"block", overflow:"visible", cursor:"crosshair" }}
                onMouseMove={handleMove} onTouchMove={handleMove}
                onMouseLeave={()=>setTip(null)} onTouchEnd={()=>setTip(null)}>
                {yTicks.map((t,i) => (
                  <g key={i}>
                    <line x1={PAD.l} y1={t.y+PAD.t} x2={PAD.l+chartW} y2={t.y+PAD.t}
                      stroke={G.border} strokeWidth="0.5" strokeDasharray="3,4" opacity="0.6"/>
                    <text x={PAD.l-5} y={t.y+PAD.t+3.5} textAnchor="end"
                      fontSize="11" fill={G.textMuted} fontFamily="DM Mono, monospace">
                      {t.v>=0?"+":""}{t.v.toFixed(1)}R
                    </text>
                  </g>
                ))}
                <line x1={PAD.l} y1={zero_y+PAD.t} x2={PAD.l+chartW} y2={zero_y+PAD.t}
                  stroke={G.border} strokeWidth="1" opacity="0.9"/>
                <path d={makePath("sysR")}  fill="none" stroke={G.accent} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.9"/>
                <path d={makePath("execR")} fill="none" stroke={G.blue}   strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.9"/>
                {xLabelIdxs.map(i => (
                  <text key={i} x={xScale(i)+PAD.l} y={H-PAD.b+16}
                    textAnchor="middle" fontSize="11" fill={G.textMuted} fontFamily="DM Mono, monospace">
                    {fmtDateShort(allPoints[i]?.date)}
                  </text>
                ))}
                {tip && <>
                  <line x1={tip.x} y1={PAD.t} x2={tip.x} y2={PAD.t+chartH}
                    stroke={G.borderHov} strokeWidth="1" strokeDasharray="3,3" opacity="0.8"/>
                  <circle cx={tip.x} cy={yScale(tip.sysR)+PAD.t}  r="3.5" fill={G.accent} stroke={G.bg} strokeWidth="1.5"/>
                  <circle cx={tip.x} cy={yScale(tip.execR)+PAD.t} r="3.5" fill={G.blue}   stroke={G.bg} strokeWidth="1.5"/>
                </>}
              </svg>
              {tip && (() => {
                const tipW = 148;
                const svgW = svgRef.current?.getBoundingClientRect().width || W;
                const pct  = tip.x / W;
                const left = Math.min(Math.max(0, pct*100 - 12), 100 - (tipW/svgW*100));
                return (
                  <div style={{ position:"absolute", top:0, left:`${left}%`, pointerEvents:"none",
                    background:G.surfaceAlt, border:`1px solid ${G.borderHov}`, borderRadius:8,
                    padding:"8px 11px", fontSize:10, fontFamily:"DM Mono, monospace",
                    boxShadow:"0 6px 24px rgba(0,0,0,0.35)", minWidth:148, zIndex:10 }}>
                    <div style={{ color:G.textSec, marginBottom:5, fontSize:9, letterSpacing:"0.08em", textTransform:"uppercase" }}>{fmtDateShort(tip.date)}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
                      <div style={{ width:8, height:2, borderRadius:1, background:G.accent, flexShrink:0 }}/>
                      <span style={{ color:G.textSec }}>Sistema</span>
                      <span style={{ marginLeft:"auto", color:tip.sysR>=0?G.accent:G.red, fontWeight:500 }}>{tip.sysR>=0?"+":""}{tip.sysR.toFixed(2)}R</span>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <div style={{ width:8, height:2, borderRadius:1, background:G.blue, flexShrink:0 }}/>
                      <span style={{ color:G.textSec }}>Ejecutor</span>
                      <span style={{ marginLeft:"auto", color:tip.execR>=0?G.accent:G.red, fontWeight:500 }}>{tip.execR>=0?"+":""}{tip.execR.toFixed(2)}R</span>
                    </div>
                    {tip.sysR !== 0 && (
                      <div style={{ marginTop:5, paddingTop:5, borderTop:`1px solid ${G.border}`, display:"flex", justifyContent:"space-between" }}>
                        <span style={{ color:G.textSec }}>Gap</span>
                        <span style={{ color:G.textMuted }}>{(tip.execR-tip.sysR).toFixed(2)}R</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
        }
        {hasData && (
          <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${G.border}`, display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background:alignColor, flexShrink:0 }}/>
            <span style={{ fontSize:9, color:G.textSec, lineHeight:1.5 }}>
              {alignment >= 100
                ? "Ejecutor captura todo el edge del sistema — alineaci\u00f3n perfecta."
                : alignment >= 85
                ? `Brecha de ${(sysTotalR - execTotalR).toFixed(2)}R — ejecuci\u00f3n muy alineada con el sistema.`
                : alignment >= 60
                ? `Brecha de ${(sysTotalR - execTotalR).toFixed(2)}R — hay oportunidades de mejora en la ejecuci\u00f3n.`
                : `Brecha de ${(sysTotalR - execTotalR).toFixed(2)}R — la ejecuci\u00f3n est\u00e1 divergiendo significativamente del sistema.`
              }
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// Orden cronológico real (fecha, hora, registro): base de toda serie acumulada.
const chronoCmp = (a, b) => a.date.localeCompare(b.date) || (a.hora||"").localeCompare(b.hora||"") || (a.created_at||"").localeCompare(b.created_at||"");

// ─── Desglose en barras finas (Setup · Confluencias · Validez) ───────────────
function BreakdownBars({ title, rows, onSelect }) {
  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:12 }}>
      <SectionHeader title={title}/>
      {!rows.length && <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:"18px 0" }}>Sin datos</div>}
      <div style={{ display:"flex", flexDirection:"column", gap:10, marginTop:8 }}>
        {rows.map(row => {
          const decided = row.wins + row.losses > 0;   // solo BE → no hay win rate
          return (
            <button key={row.name} type="button" onClick={() => onSelect(row)} style={{ display:"block", width:"100%", background:"none", border:"none", padding:0, cursor:"pointer", textAlign:"left", fontFamily:G.fontUI }}>
              <span style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:10, marginBottom:5 }}>
                <span className="num" style={{ minWidth:0, fontSize:12, fontWeight:500, color:G.textPrimary }}>
                  {row.name} <span style={{ fontSize:10, fontWeight:400, color:G.textMuted, marginLeft:4, whiteSpace:"nowrap" }}>{row.total} {row.total === 1 ? "trade" : "trades"}</span>
                </span>
                <span className="num" style={{ flexShrink:0, fontSize:11, fontWeight:500, color:decided ? G.textPrimary : G.textMuted }}>{decided ? `${row.wr}% WR` : "—"}</span>
              </span>
              {/* La barra reparte solo W y L (los BE no entran en el win rate) */}
              <span className="num" style={{ display:"flex", gap:2, height:14, borderRadius:4, background:G.surfaceAlt, overflow:"hidden" }}>
                {[[row.wins, G.accent, "ganados"], [row.losses, G.red, "perdidos"]].map(([count, color, label]) => count > 0 && (
                  <span key={label} aria-label={`${count} ${label}`} style={{ flex:`${count} 1 0`, minWidth:18, background:color, color:G.bg, fontSize:10, fontWeight:700, lineHeight:"14px", textAlign:"center" }}>{count}</span>
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Detalle de un grupo (Setup · Confluencias · Validez) ────────────────────
function GroupModal({ title, data, onClose, onViewTrades }) {
  const be = data.total - data.wins - data.losses;
  const money = `${data.pnl>=0?"+":""}$${data.pnl.toFixed(0)}`;
  const rows = [
    ["Total Trades", `${data.total}`, G.textPrimary],
    ["Profit / Loss", money, pColor(data.pnl)],
    ["Total R", fmtR(data.r), pColor(data.r)],
    ["Average R", fmtR(data.r / data.total), pColor(data.r / data.total)],
  ];
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:24, width:"100%", maxWidth:300 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
          <span style={{ fontSize:14, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary, display:"flex", alignItems:"center", gap:8 }}>{title}</span>
          <button onClick={onClose} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:18, lineHeight:1 }}>×</button>
        </div>
        <div style={{ textAlign:"center", marginBottom:16, padding:"12px 0", background:G.surfaceAlt, borderRadius:9 }}>
          <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>Win Rate</div>
          <div style={{ fontSize:36, fontWeight:500, fontFamily:G.fontUI, letterSpacing:"-0.04em", color:data.wr>=60?G.accent:data.wr>=40?G.yellow:G.red }}>{data.wr}%</div>
          <div style={{ fontSize:10, color:G.textMuted, marginTop:2 }}>{data.wins}W · {data.losses}L · {be} BE</div>
        </div>
        {rows.map(([label, val, col]) => (
          <div key={label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${G.border}` }}>
            <span style={{ fontSize:11, color:G.textSec, fontFamily:G.fontDisplay }}>{label}</span>
            <span style={{ fontSize:13, fontWeight:500, color:col, fontFamily:G.fontMono }}>{val}</span>
          </div>
        ))}
        <button type="button" onClick={onViewTrades} style={{ display:"block", margin:"14px auto 0", background:"none", border:"none", color:G.accent, cursor:"pointer", fontSize:12, fontWeight:500, fontFamily:G.fontUI, padding:"4px 8px" }}>Ver trades</button>
      </div>
    </div>
  );
}

// ─── Underwater Drawdown (R) ─────────────────────────────────────────────────
// cum parte de 0 (igual que la tarjeta Drawdown) · peak[i] = max(cum[0..i]) · dd[i] = min(0, cum[i] − peak[i])
function drawdownSeries(trades) {
  let cum = 0, peak = 0;
  const sorted = [...trades].sort(chronoCmp);
  const points = sorted.map(t => {
    cum += t.rr; peak = Math.max(peak, cum);
    return { date:t.date, dd:Math.min(0, Math.round((cum - peak) * 1e6) / 1e6) };
  });
  return sorted.length ? [{ date:sorted[0].date, dd:0 }, ...points] : [];
}
const daysBetween = (a, b) => Math.round((parseLocalDate(b) - parseLocalDate(a)) / 864e5);
// Valle = tramo con dd < 0: va del último pico hasta recuperarlo; si no lo recupera, queda abierto.
function drawdownValleys(points) {
  const valleys = [];
  for (let i = 1; i < points.length; i++) {
    if (points[i].dd >= 0) continue;
    const start = i - 1;
    let trough = i;
    for (; i < points.length && points[i].dd < 0; i++) if (points[i].dd < points[trough].dd) trough = i;
    const open = i === points.length, end = open ? i - 1 : i;
    valleys.push({ id:valleys.length + 1, start, end, trough, open, depth:points[trough].dd, days:daysBetween(points[start].date, points[end].date) });
  }
  return valleys;
}
const VALLEY_ROWS = 4;
function UnderwaterDrawdown({ trades }) {
  const wrapRef = useRef(null), gradId = useId();
  const [W, setW] = useState(320);
  const [hover, setHover] = useState(null), [selected, setSelected] = useState(null), [all, setAll] = useState(false);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(Math.max(240, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const points = useMemo(() => drawdownSeries(trades), [trades]);
  const valleys = useMemo(() => drawdownValleys(points), [points]);
  const signature = points.map(p => `${p.date}:${p.dd}`).join("|");   // `trades` es un array nuevo en cada render: reiniciar solo si cambia la serie
  useEffect(() => { setHover(null); setSelected(null); setAll(false); }, [signature]);

  const n = points.length, min = Math.min(0, ...points.map(p => p.dd));
  const day = d => parseLocalDate(d).toLocaleDateString("es-ES", { day:"numeric", month:"short" });
  const plural = d => `${d} ${d === 1 ? "día" : "días"}`;

  const closed = valleys.filter(v => !v.open);
  const avg = closed.length ? closed.reduce((s, v) => s + v.days, 0) / closed.length : null;
  const span = n ? daysBetween(points[0].date, points[n-1].date) : 0;   // del primer al último trade del corte
  const under = span ? Math.round(valleys.reduce((s, v) => s + v.days, 0) / span * 100) : null;
  const deepest = valleys.find(v => v.depth === min);
  const longest = closed.reduce((m, v) => !m || v.days > m.days ? v : m, null);
  const ranked = [...valleys].sort((a, b) => a.depth - b.depth || a.id - b.id);
  const rows = all ? ranked : ranked.slice(0, VALLEY_ROWS);

  const H = 150, padL = 44, padR = 8, padT = 8, padB = 22, ph = H - padT - padB, pw = W - padL - padR;
  const low = min < 0 ? min : -1;
  const xs = points.map((_, i) => padL + i / Math.max(1, n - 1) * pw);
  const ys = points.map(p => padT + p.dd / low * ph);
  const tone = i => points[i].dd === 0 || points[i].dd > points[i-1].dd ? G.accent : G.red;   // verde: recupera o en pico
  const line = n > 1 ? smoothPath(xs, ys) : "";
  const every = Math.max(1, Math.ceil((n - 1) / 8));
  const pick = e => {
    const box = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - box.left) / box.width * W - padL) / pw * (n - 1)))));
  };
  const sel = valleys.find(v => v.id === selected);
  const at = hover !== null && hover < n ? hover : null;
  const atValley = at === null ? null : valleys.find(v => at > v.start && (v.open ? at <= v.end : at < v.end));
  const mark = at ?? sel?.trough ?? null;

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:12 }}>
      <SectionHeader title="Underwater Drawdown (R)"/>
      {n > 0 && <div className="num" style={{ fontSize:11, color:G.textSec, marginBottom:10, lineHeight:1.5 }}>
        Prom. recuperación: {avg === null ? "—" : `${+avg.toFixed(1)} ${avg === 1 ? "día" : "días"}`}{under !== null && ` (${under}% del período)`}
        {valleys.some(v => v.open) && <div style={{ fontSize:10, color:G.textMuted }}>El promedio excluye el valle abierto.</div>}
      </div>}
      {!n && <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:"18px 0" }}>Sin datos</div>}
      <div ref={wrapRef} style={{ position:"relative" }}>
        {n > 1 && <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Curva de drawdown en R"
          onPointerMove={pick} onPointerDown={pick} onPointerLeave={e => { if (e.pointerType === "mouse") setHover(null); }}
          style={{ display:"block", touchAction:"pan-y", cursor:"crosshair" }}>
          <defs>
            <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={xs[0]} x2={xs[n-1]} y1="0" y2="0">
              {points.slice(1).flatMap((_, k) => [k, k+1].map(j => <stop key={`${k}-${j}`} offset={(xs[j]-xs[0])/(xs[n-1]-xs[0])} stopColor={tone(k+1)}/>))}
            </linearGradient>
          </defs>
          {sel && <rect x={xs[sel.start]} y={padT} width={xs[sel.end]-xs[sel.start]} height={ph} fill={G.textPrimary} opacity="0.07"/>}
          {[0, low/2, low].map(v => <g key={v}>
            <line x1={padL} x2={W-padR} y1={padT + v/low*ph} y2={padT + v/low*ph} stroke={G.borderHov} strokeWidth="0.7"/>
            <text x={padL-8} y={padT + v/low*ph + 3} textAnchor="end" fontSize="9" fill={G.textMuted}>{v === 0 ? "0R" : `${v.toFixed(2)}R`}</text>
          </g>)}
          <path d={`${line} L${xs[n-1]},${padT} L${xs[0]},${padT} Z`} fill={`url(#${gradId})`} opacity="0.14"/>
          <path d={line} fill="none" stroke={`url(#${gradId})`} strokeWidth="1.8"/>
          {mark !== null && <g>
            <line x1={xs[mark]} x2={xs[mark]} y1={padT} y2={padT+ph} stroke={G.textMuted} strokeWidth="0.8"/>
            <circle cx={xs[mark]} cy={ys[mark]} r="4" fill={G.surface} stroke={G.accent} strokeWidth="2"/>
          </g>}
          {points.map((_, i) => i > 0 && (i - 1) % every === 0 && <text key={i} x={xs[i]} y={H-6} textAnchor="middle" fontSize="9" fill={G.textMuted}>{i}</text>)}
        </svg>}
        {at !== null && (
          <div className="num" style={{ position:"absolute", top:4, ...(xs[at] > W/2 ? { right:W - xs[at] + 10 } : { left:xs[at] + 10 }), maxWidth:W/2 + 20, pointerEvents:"none", background:G.surfaceAlt, border:`1px solid ${G.borderHov}`, borderRadius:12, padding:"8px 10px", fontSize:10, lineHeight:1.6, color:G.textSec }}>
            <div style={{ color:G.textPrimary, fontWeight:500, fontSize:11 }}>{atValley ? `Valle #${atValley.id} · ` : ""}{at ? `Índice ${at}` : "Inicio"} ({day(points[at].date)})</div>
            <div>Caída: {fmtR(points[at].dd)}{min < 0 && points[at].dd === min && " (Máx DD)"}</div>
            {atValley ? (atValley.open
              ? <div>Recuperación: Abierto</div>
              : <div>Recuperación: {plural(atValley.days)}{atValley.days === longest.days && " (Máx)"}</div>)
              : <div>Sin drawdown</div>}
          </div>
        )}
      </div>
      {deepest && <div className="num" style={{ fontSize:10, color:G.textMuted, lineHeight:1.6, margin:"8px 0 12px" }}>
        Extremos: Máx DD {fmtR(min)} ({day(points[deepest.trough].date)}){longest && ` · Mayor recuperación: ${plural(longest.days)} (${longest.id === deepest.id ? "mismo valle" : `Valle #${longest.id}`})`}
      </div>}
      {n > 0 && !valleys.length && <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:"14px 0 2px" }}>Sin drawdowns en este período</div>}
      {valleys.length > 0 && <div style={{ borderTop:`1px solid ${G.border}`, paddingTop:12 }}>
        <div style={{ fontSize:12, fontWeight:500, color:G.textPrimary, marginBottom:6 }}>Historial de Valles (Drawdowns)</div>
        {rows.map(v => (
          <button key={v.id} type="button" aria-pressed={selected === v.id} onClick={() => { setHover(null); setSelected(selected === v.id ? null : v.id); }} className="num"
            style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) auto 60px", gap:10, width:"100%", alignItems:"center", background:selected === v.id ? G.surfaceHov : "transparent", border:"none", borderRadius:8, padding:"7px 6px", cursor:"pointer", textAlign:"left", fontSize:11, fontFamily:G.fontUI, color:G.textSec }}>
            <span>Valle #{v.id} · {day(points[v.start].date)} – {v.open ? "abierto" : day(points[v.end].date)}</span>
            <span style={{ color:G.red, fontWeight:500 }}>{fmtR(v.depth)}</span>
            <span style={{ textAlign:"right", color:v.open ? G.yellow : G.textSec }}>{v.open ? "Abierto" : plural(v.days)}</span>
          </button>
        ))}
        {valleys.length > VALLEY_ROWS && <button type="button" aria-expanded={all} onClick={() => setAll(a => !a)} style={{ display:"block", margin:"6px auto 0", background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:11, fontFamily:G.fontUI }}>
          {all ? "Ver menos" : `Ver más (${valleys.length - VALLEY_ROWS})`}
        </button>}
      </div>}
    </div>
  );
}

// ─── Distribución de R-Múltiple ──────────────────────────────────────────────
// BE usa el mismo criterio que getSysResult (|R| < 0.1). Pérdidas incluyen el límite inferior; ganancias, el superior.
const R_BUCKETS = [
  { name:"Menos de -1.5R", axis:["<-1.5"],        has:r => r < -1.5 },
  { name:"-1.5R a -0.5R",  axis:["-1.5","-0.5"],  has:r => r >= -1.5 && r < -0.5 },
  { name:"-0.5R a 0R",     axis:["-0.5","0"],     has:r => r >= -0.5 && r < 0 },
  { name:"Breakeven (0R)", axis:["BE"],           be:true },
  { name:"0R a +1R",       axis:["0","+1"],       has:r => r > 0 && r <= 1 },
  { name:"+1R a +2R",      axis:["+1","+2"],      has:r => r > 1 && r <= 2 },
  { name:"+2R a +3R",      axis:["+2","+3"],      has:r => r > 2 && r <= 3 },
  { name:"+3R a +4R",      axis:["+3","+4"],      has:r => r > 3 && r <= 4 },
  { name:"Más de +4R",     axis:[">+4"],          has:r => r > 4 },
];
const sumR = list => list.reduce((s, t) => s + t.rr, 0);
function rDistribution(trades) {
  const n = trades.length;
  const wins = trades.filter(t => getSysResult(t) === "Win"), losses = trades.filter(t => getSysResult(t) === "Loss");
  const buckets = R_BUCKETS.map(b => {
    const list = trades.filter(t => b.be ? getSysResult(t) === "BE" : getSysResult(t) !== "BE" && b.has(t.rr));
    const values = list.map(t => t.rr);
    return { ...b, count:list.length, sum:sumR(list), min:Math.min(...values), max:Math.max(...values) };
  });
  const mean = n ? sumR(trades) / n : null;
  const moment = p => trades.reduce((s, t) => s + (t.rr - mean) ** p, 0) / n;
  const m2 = n ? moment(2) : 0;
  const skew = n >= 3 && m2 > 1e-9 ? moment(3) / m2 ** 1.5 : null;   // coeficiente de Fisher
  const avgWin = wins.length ? sumR(wins) / wins.length : null;
  const avgLoss = losses.length ? sumR(losses) / losses.length : null;
  return { n, buckets, mean, skew, avgWin, avgLoss,
    winShare: n ? wins.length / n * 100 : null,
    payoff: avgWin !== null && avgLoss !== null ? avgWin / Math.abs(avgLoss) : null,
    tail: trades.filter(t => t.rr > 3).length };
}
function RDistribution({ trades }) {
  const [active, setActive] = useState(null);
  const d = rDistribution(trades);
  const top = Math.max(1, ...d.buckets.map(b => b.count));
  const skew = d.skew === null ? "—" : d.skew >= 0.5 ? "Positiva" : d.skew <= -0.5 ? "Negativa" : "Neutra";
  const pct = v => `${+v.toFixed(1)}%`;
  const chips = [
    ["R Promedio", d.mean === null ? "—" : fmtR(d.mean)],
    ["Asimetría", skew],
    ["Trades Ganadores", d.winShare === null ? "—" : pct(d.winShare)],
  ];
  const foot = [
    ["Pérdida Promedio", d.avgLoss === null ? "—" : fmtR(d.avgLoss), d.avgLoss === null ? G.textMuted : G.red],
    ["Ganancia Promedio", d.avgWin === null ? "—" : fmtR(d.avgWin), d.avgWin === null ? G.textMuted : G.accent],
    ["Factor de Asimetría (Payoff)", d.payoff === null ? "—" : d.payoff.toFixed(2), d.payoff === null ? G.textMuted : G.textPrimary],
    ["Cola Derecha (>+3R)", d.n ? `${pct(d.tail / d.n * 100)} (${d.tail})` : "—", d.n ? G.textPrimary : G.textMuted],
  ];
  const b = active === null ? null : d.buckets[active];
  const color = i => i < 3 ? G.red : i === 3 ? G.textMuted : G.accent;

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:12 }}>
      <SectionHeader title="Distribución de R-Múltiple"/>
      <div style={{ fontSize:11, color:G.textSec, marginTop:-8, marginBottom:10, lineHeight:1.5 }}>Frecuencia de resultados en R · {d.n} {d.n === 1 ? "trade válido" : "trades válidos"}</div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:14 }}>
        {chips.map(([label, val]) => (
          <span key={label} className="num" style={{ border:`1px solid ${G.border}`, borderRadius:999, padding:"4px 10px", fontSize:10, color:G.textSec, whiteSpace:"nowrap" }}>{label}: <span style={{ color:G.textPrimary, fontWeight:500 }}>{val}</span></span>
        ))}
      </div>
      {!d.n && <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:"28px 0" }}>Sin datos</div>}
      {d.n > 0 && <div style={{ position:"relative" }} onPointerLeave={e => { if (e.pointerType === "mouse") setActive(null); }}>
        <div style={{ display:"grid", gridTemplateColumns:`repeat(${R_BUCKETS.length}, minmax(0,1fr))`, gap:4 }}>
          {d.buckets.map((x, i) => (
            <button key={x.name} type="button" aria-label={`${x.name}: ${x.count} trades`} aria-pressed={active === i}
              onPointerEnter={e => { if (e.pointerType === "mouse") setActive(i); }}
              onClick={() => setActive(a => a === i && !window.matchMedia?.("(hover: hover)").matches ? null : i)}
              onFocus={e => { if (e.target.matches(":focus-visible")) setActive(i); }} onBlur={() => setActive(null)}
              className="num" style={{ display:"flex", flexDirection:"column", minWidth:0, padding:0, background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI }}>
              <span style={{ display:"flex", flexDirection:"column", justifyContent:"flex-end", alignItems:"center", height:140, borderBottom:`1px solid ${G.borderHov}` }}>
                <span style={{ fontSize:10, fontWeight:500, color:x.count ? G.textSec : G.textMuted, marginBottom:3 }}>{x.count}</span>
                <span style={{ width:"100%", maxWidth:56, height:x.count ? Math.max(4, x.count / top * 118) : 0, background:color(i), borderRadius:"5px 5px 0 0", opacity:active === null || active === i ? 1 : 0.45 }}/>
              </span>
              <span style={{ display:"flex", flexDirection:"column", alignItems:"center", paddingTop:5, fontSize:9, lineHeight:1.35, color:active === i ? G.textPrimary : G.textMuted }}>
                {x.axis.map(line => <span key={line}>{line}</span>)}
              </span>
            </button>
          ))}
        </div>
        {b && (
          <div className="num" role="status" style={{ position:"absolute", bottom:"100%", ...(active < 4 ? { left:`${active / 9 * 100}%` } : active > 4 ? { right:`${(8 - active) / 9 * 100}%` } : { left:"50%", transform:"translateX(-50%)" }), marginBottom:4, width:"max-content", maxWidth:220, pointerEvents:"none", zIndex:2, background:G.surfaceAlt, border:`1px solid ${G.borderHov}`, borderRadius:12, padding:"8px 10px", fontSize:10, lineHeight:1.6, color:G.textSec }}>
            <div style={{ color:G.textPrimary, fontWeight:500, fontSize:11 }}>{b.name}</div>
            <div>Trades: {b.count} ({pct(b.count / d.n * 100)} del total)</div>
            {b.count > 0 && <>
              <div>Acumulado: {fmtR(b.sum)}</div>
              <div>Promedio: {fmtR(b.sum / b.count)}</div>
              <div>Rango: {b.min === b.max ? fmtR(b.min) : `${fmtR(b.min)} a ${fmtR(b.max)}`}</div>
            </>}
          </div>
        )}
      </div>}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(130px, 1fr))", gap:8, marginTop:14 }}>
        {foot.map(([label, val, col]) => (
          <div key={label} style={{ border:`1px solid ${G.border}`, borderRadius:12, padding:"8px 10px" }}>
            <div style={{ fontSize:10, color:G.textSec, marginBottom:3, lineHeight:1.35 }}>{label}</div>
            <div className="num" style={{ fontSize:13, fontWeight:500, color:col }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Sistema vs Ejecutor (vive en Analytics) ─────────────────────────────────
function SystemVsExecutor({ analTrades }) {
  const sysT  = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);  // all valid setups
  const execT = analTrades.filter(t=>t.ejecutado);   // all executed trades

  const calcMetrics = (ts, resultFn) => {
    const wins   = ts.filter(t=>resultFn(t)==="Win");
    const losses = ts.filter(t=>resultFn(t)==="Loss");
    const wl     = wins.length + losses.length;
    const wr     = wl ? (wins.length/wl)*100 : null;
    const allR   = ts.map(t=>t.rr);
    const exp    = allR.length ? allR.reduce((s,v)=>s+v,0)/allR.length : null;
    const grossW = wins.reduce((s,t)=>s+t.rr,0);
    const grossL = Math.abs(losses.reduce((s,t)=>s+t.rr,0));
    const pf     = grossL>0 ? grossW/grossL : grossW>0 ? Infinity : null;
    const avgW   = wins.length   ? grossW/wins.length   : null;
    const avgL   = losses.length ? -(Math.abs(losses.reduce((s,t)=>s+t.rr,0))/losses.length) : null;
    // Max drawdown on R equity curve
    let peak=0, dd=0, running=0;
    [...ts].sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(t=>{
      running+=t.rr; if(running>peak)peak=running;
      const cur=peak-running; if(cur>dd)dd=cur;
    });
    return { count:ts.length, wr, exp, pf, avgW, avgL, dd };
  };

  const sys  = calcMetrics(sysT, getSysResult);
  const exec = calcMetrics(execT, getResult);

  const fmtR  = v => v===null?"—":`${v>=0?"+":""}${v.toFixed(2)}R`;
  const fmtPct= v => v===null?"—":`${v.toFixed(1)}%`;
  const fmtPF = v => v===null?"—":v===Infinity?"∞":v.toFixed(2);
  const fmtDD = v => v===null||v===0?"—":`-${v.toFixed(2)}R`;

  const delta = (s,e) => {
    if(s===null||e===null||s===Infinity||e===Infinity) return null;
    return e-s;
  };
  const devIcon = d => {
    if(d===null) return "";
    const abs=Math.abs(d);
    if(abs<0.05) return "→";
    return d>0?"↑":"↓";
  };
  const devColor = (d, label) => {
    if(d===null) return G.textMuted;
    const abs=Math.abs(d);
    if(abs<0.05) return G.textSec;
    // For Drawdown, lower executor value (negative delta) is better → green
    if(label==="Drawdown") return d<0?G.accent:G.red;
    return d>0?G.accent:G.red;
  };

  const fmtPnl = v => v===null?"—":`${v>=0?"+":"-"}$${Math.abs(v).toFixed(0)}`;
  const sysPnl  = sysT.reduce((s,t)=>s+t.pnl,0);
  const execPnl = execT.reduce((s,t)=>s+t.pnl,0);

  const metrics = [
    { label:"Trades",      sys:sys.count,  exec:exec.count,  fmtS:`${sys.count}`,  fmtE:`${exec.count}`,  d:exec.count-sys.count,  unit:"" },
    { label:"Win Rate",    sys:sys.wr,     exec:exec.wr,     fmtS:fmtPct(sys.wr),  fmtE:fmtPct(exec.wr),  d:delta(sys.wr,exec.wr),  unit:"%" },
    { label:"Expectancy",  sys:sys.exp,    exec:exec.exp,    fmtS:fmtR(sys.exp),   fmtE:fmtR(exec.exp),   d:delta(sys.exp,exec.exp), unit:"R" },
    { label:"Prof. Factor",sys:sys.pf,     exec:exec.pf,     fmtS:fmtPF(sys.pf),   fmtE:fmtPF(exec.pf),   d:delta(sys.pf,exec.pf),  unit:"" },
    { label:"P&L",         sys:sysPnl,     exec:execPnl,     fmtS:fmtPnl(sysPnl),  fmtE:fmtPnl(execPnl),  d:delta(sysPnl,execPnl),  unit:"$" },
    { label:"Avg Win",     sys:sys.avgW,   exec:exec.avgW,   fmtS:fmtR(sys.avgW),  fmtE:fmtR(exec.avgW),  d:delta(sys.avgW,exec.avgW), unit:"R" },
    { label:"Avg Loss",    sys:sys.avgL,   exec:exec.avgL,   fmtS:fmtR(sys.avgL),  fmtE:fmtR(exec.avgL),  d:delta(sys.avgL,exec.avgL), unit:"R" },
    { label:"Drawdown",    sys:sys.dd,     exec:exec.dd,     fmtS:fmtDD(sys.dd),   fmtE:fmtDD(exec.dd),   d:delta(sys.dd,exec.dd),  unit:"R" },
  ];

  // Insight
  const wrDev  = delta(sys.wr, exec.wr);
  const expDev = delta(sys.exp, exec.exp);
  const exRate = sys.count>0?(exec.count/sys.count)*100:null;
  const insight = (() => {
    if(!sysT.length) return "Sin datos suficientes para comparar sistema vs ejecutor.";
    const deviations = [];
    if(wrDev!==null&&Math.abs(wrDev)>5)  deviations.push(`win rate (${wrDev>0?"+":""}${wrDev.toFixed(1)}%)`);
    if(expDev!==null&&Math.abs(expDev)>0.3) deviations.push(`expectancy (${expDev>0?"+":""}${expDev.toFixed(2)}R)`);
    if(exRate!==null&&exRate<70) deviations.push(`ejecución baja (${exRate.toFixed(0)}% de setups válidos ejecutados)`);
    if(!deviations.length) return "El ejecutor está siguiendo el sistema fielmente. No se detectan desviaciones significativas en la captura del edge.";
    if(deviations.length===1) return `Se detecta una desviación en ${deviations[0]}. Monitorea esta métrica para evitar pérdida de edge.`;
    return `Se detectan desviaciones en: ${deviations.join(", ")}. La ejecución está divergiendo del sistema — revisa tu proceso de toma de decisiones.`;
  })();

  return (<>
  <div style={{ marginBottom:8 }}>
    <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
      <div style={{ width:3, height:18, background:`linear-gradient(180deg,${G.accent},${G.blue})`, borderRadius:2 }}/>
      <span style={{ fontSize:13, fontWeight:500, fontFamily:G.fontDisplay, letterSpacing:"-0.01em" }}>Sistema vs Ejecutor</span>
      <div style={{ flex:1, height:1, background:G.border, marginLeft:4 }}/>
    </div>
  </div>

  {/* Column headers */}
  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 60px", gap:8, marginBottom:6, paddingLeft:4, paddingRight:4 }}>
    {["Métrica","Sistema","Ejecutor","Δ"].map((h,i)=>(
      <div key={h} style={{ fontSize:9, color:G.textPrimary, fontFamily:G.fontDisplay, letterSpacing:"0.08em", textTransform:"uppercase", textAlign:i>0?"center":"left", fontWeight:500 }}>{h}</div>
    ))}
  </div>

  {/* Metric rows */}
  <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:16 }}>
    {metrics.map((m,i)=>{
      const d   = m.d;
      const ico = devIcon(d);
      const col = devColor(d, m.label);
      const devLabel = d===null?"—":m.label==="Trades"?`${d>0?"+":""}${d}`
        :m.unit==="%"?`${d>0?"+":""}${d.toFixed(1)}%`
        :m.unit==="R"?`${d>0?"+":""}${d.toFixed(2)}R`
        :m.unit==="$"?`${d>=0?"+":"-"}$${Math.abs(d).toFixed(0)}`
        :`${d>0?"+":""}${d.toFixed(2)}`;
      return (
        <div key={m.label} style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 60px", gap:8, background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"10px 12px", alignItems:"center" }}>
          <div style={{ fontSize:10, color:G.textPrimary, fontFamily:G.fontDisplay, fontWeight:500 }}>{m.label}</div>
          <div style={{ fontSize:12, color:G.textSec, fontFamily:G.fontMono, textAlign:"center", fontWeight:400 }}>{m.fmtS}</div>
          <div style={{ fontSize:12, color:G.textSec, fontFamily:G.fontMono, textAlign:"center", fontWeight:400 }}>{m.fmtE}</div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:3 }}>
            <span style={{ fontSize:10, color:col, fontFamily:G.fontMono, whiteSpace:"nowrap", fontWeight:400 }}>{ico} {devLabel}</span>
          </div>
        </div>
      );
    })}
  </div>

  <ExecutionAlignment analTrades={analTrades} G={G}/>

  {/* Insight */}
  <div style={{ background:`${G.accent}0a`, border:`1px solid ${G.accent}30`, borderRadius:10, padding:"13px 16px", marginBottom:32, display:"flex", gap:12, alignItems:"flex-start" }}>
    <span style={{ fontSize:15, flexShrink:0 }}>🔍</span>
    <div>
      <div style={{ fontSize:9, color:G.accent, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>Sistema Insight</div>
      <div style={{ fontSize:12, color:G.textPrimary, lineHeight:1.65 }}>{insight}</div>
    </div>
  </div>
  </>);
}

function BWCard({ label, arr, best }) {
  // Best = highest WR (arr[0] after sort desc). Worst = lowest WR (arr[arr.length-1]).
  // If only 1 period exists, show it for Best but show "Sin datos" for Worst
  // (can't be simultaneously best and worst).
  let item;
  if (best) {
    item = arr.length > 0 ? arr[0] : null;
  } else {
    item = arr.length > 1 ? arr[arr.length - 1] : null;
  }
  const col = best ? G.accent : G.red;
  const wrDisplay = item ? Math.round(item.wr) + "%" : null;
  return (
    <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"12px 14px" }}>
      <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:6, fontFamily:G.fontDisplay }}>{label}</div>
      {item ? (
        <>
          <div style={{ fontSize:12, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary, marginBottom:2 }}>{item.label}</div>
          <div style={{ fontSize:13, fontWeight:500, color:col }}>{wrDisplay} WR</div>
          <div style={{ fontSize:9, color:G.textSec }}>{item.count} trades · {item.wins}W {item.losses}L</div>
        </>
      ) : <div style={{ color:G.textMuted, fontSize:11 }}>Sin datos</div>}
    </div>
  );
}

function SetupChip({ setup }) {
  const [col, bg] = SETUP_COLORS[setup] || [G.textSec, G.border];
  return <span style={{ fontSize:9, background:bg, color:col, borderRadius:20, padding:"2px 9px", whiteSpace:"nowrap", border:`1px solid ${col}44`, fontFamily:G.fontDisplay, fontWeight:500 }}>{setup}</span>;
}

function ValidityDots({ n }) {
  return (
    <div style={{ display:"flex", gap:4 }}>
      {[1,2,3,4].map(i => <div key={i} style={{ width:7, height:7, borderRadius:"50%", background:i<=n ? G.blue : G.border }}/>)}
    </div>
  );
}

function SectionHeader({ title }) {
  return <div style={{ fontSize:14, color:G.textPrimary, letterSpacing:"-0.01em", marginBottom:14, fontFamily:G.fontUI, fontWeight:500 }}>{title}</div>;
}

function TFSelector({ value, onChange, options }) {
  return (
    <div style={{ display:"flex", gap:2, background:"rgba(255,255,255,0.04)", border:`1px solid ${G.border}`, borderRadius:10, padding:4 }}>
      {options.map(({ id, label }) => (
        <button key={id} onClick={() => onChange(id)}
          style={{ background:value===id?"rgba(255,255,255,0.10)":"transparent", border:value===id?"1px solid rgba(255,255,255,0.15)":"1px solid transparent", color:value===id?G.white:G.textSec, borderRadius:7, padding:"6px 14px", cursor:"pointer", fontSize:12, fontFamily:G.fontUI, fontWeight:value===id?600:400, transition:"all 0.15s", whiteSpace:"nowrap" }}>
          {label}
        </button>
      ))}
    </div>
  );
}

function PeriodSelector({ tf, periodId, onChange, trades }) {
  const options = useMemo(() => buildPeriodOptions(tf, trades), [tf, trades]);
  const [open, setOpen] = useState(false);
  useOverlay(open, () => setOpen(false));
  if (tf === "alltime" || !options.length) return null;
  const current = options.find(o => o.id === periodId) || options[0];
  return (
    <div style={{ position:"relative", width:"100%" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width:"100%", display:"flex", alignItems:"center", gap:12, background:"rgba(255,255,255,0.04)", border:`1px solid ${open?"rgba(255,255,255,0.18)":G.border}`, borderRadius:12, padding:"13px 16px", cursor:"pointer" }}>
        <span style={{ fontSize:16, opacity:0.5, flexShrink:0 }}>📅</span>
        <span style={{ flex:1, textAlign:"left", fontSize:14, fontFamily:G.fontUI, fontWeight:500, color:G.white }}>{current ? current.label : "—"}</span>
        <span style={{ fontSize:12, color:G.textSec, transform:open?"rotate(180deg)":"rotate(0deg)", display:"inline-block" }}>▾</span>
      </button>
      {open && (
        <div style={{ position:"absolute", top:"calc(100% + 6px)", left:0, right:0, zIndex:100, background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, overflow:"hidden", boxShadow:"0 8px 32px rgba(0,0,0,0.5)" }}>
          {options.map(o => (
            <button key={o.id} onClick={() => { onChange(o.id); setOpen(false); }}
              style={{ width:"100%", display:"block", textAlign:"left", padding:"10px 16px", background:o.id===periodId?"rgba(255,255,255,0.06)":"transparent", border:"none", borderBottom:`1px solid ${G.border}`, color:o.id===periodId?G.white:G.textSec, fontSize:13, fontFamily:G.fontUI, fontWeight:o.id===periodId?600:400, cursor:"pointer" }}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Sparkline({ trades, H=60 }) {
  const exec = useMemo(() => [...trades.filter(t => t.ejecutado)].sort((a,b)=>new Date(a.date)-new Date(b.date)||(a.hora||"").localeCompare(b.hora||"")), [trades]);
  const pts = useMemo(() => {
    let c = 0;
    const arr = [0]; // start from zero
    exec.forEach(t => { c += t.pnl; arr.push(c); });
    return arr;
  }, [exec]);
  if (pts.length < 2) return <div style={{ color:G.textMuted, fontSize:10, padding:"18px 0", textAlign:"center" }}>Sin datos</div>;
  const W = 1000;
  const mn=Math.min(...pts,0), mx=Math.max(...pts,1), rng=mx-mn||1, p=8;
  const xs = pts.map((_,i) => p + (i/(pts.length-1)) * (W-p*2));
  const ys = pts.map(v => H-p - ((v-mn)/rng) * (H-p*2));
  const d  = xs.map((x,i) => `${i===0?"M":"L"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  // Zero line
  const zeroY = (H-p - ((0-mn)/rng) * (H-p*2)).toFixed(1);
  const fill = `${d} L${W-p},${H} L${p},${H} Z`;
  const col = pts[pts.length-1] >= 0 ? G.accent : G.red;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} style={{ display:"block" }}>
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={col} stopOpacity="0.28"/>
          <stop offset="100%" stopColor={col} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <line x1={p} y1={zeroY} x2={W-p} y2={zeroY} stroke={G.border} strokeWidth="1" strokeDasharray="4 4"/>
      <path d={fill} fill="url(#sg)"/>
      <path d={d} fill="none" stroke={col} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <circle cx={xs[xs.length-1]} cy={ys[ys.length-1]} r="6" fill={col} stroke={G.bg} strokeWidth="3"/>
    </svg>
  );
}

function DonutChart({ exec, nonExec }) {
  const total = exec + nonExec;
  const pct   = total > 0 ? Math.round((exec / total) * 100) : 0;
  const R=36, cx=48, cy=48, sw=9, circ=2*Math.PI*R;
  const dash = (pct / 100) * circ;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:20 }}>
      <svg width={96} height={96} style={{ flexShrink:0 }}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={G.border} strokeWidth={sw}/>
        {pct > 0 && (<circle cx={cx} cy={cy} r={R} fill="none" stroke={G.accent} strokeWidth={sw} strokeDasharray={`${dash} ${circ-dash}`} strokeDashoffset={circ/4} strokeLinecap="round"/>)}
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fill={G.textPrimary} style={{ fontSize:14, fontWeight:500, fontFamily:G.fontDisplay }}>{pct}%</text>
      </svg>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        <div><div style={{ fontSize:12, color:G.accent, fontWeight:500 }}>{exec} ejecutados</div><div style={{ fontSize:10, color:G.textSec }}>Execution Rate</div></div>
        <div><div style={{ fontSize:12, color:G.textSec }}>{nonExec} no ejecutados</div><div style={{ fontSize:10, color:G.textMuted }}>setups vistos</div></div>
      </div>
    </div>
  );
}

function ExecSequence({ trades, year, month }) {
  const fallback = useMemo(() => {
    const sorted = [...trades].sort((a,b) => new Date(b.date) - new Date(a.date));
    const latest = sorted.length ? new Date(sorted[0].date) : new Date("2026-05-07");
    return { yr: latest.getFullYear(), mon: latest.getMonth() };
  }, [trades]);
  const yr  = year  !== undefined ? year  : fallback.yr;
  const mon = month !== undefined ? month : fallback.mon;

  // All trades for this month (executed + missed valid), sorted chronologically
  const monthAll = trades.filter(t => {
    const [yrS,moS] = t.date.split("-");
    return parseInt(yrS)===yr && parseInt(moS)-1===mon;
  }).sort((a,b) => new Date(a.date)-new Date(b.date));

  const executed   = monthAll.filter(t => t.ejecutado);
  const missedValid= monthAll.filter(t => !t.ejecutado && t.validez>=VALID_MIN_STARS);
  const invalidExec= monthAll.filter(t => t.ejecutado && t.validez<VALID_MIN_STARS);

  const { theme } = useContext(SettingsCtx);

  const validCount = monthAll.filter(t=>t.validez>=VALID_MIN_STARS&&t.ejecutado).length;
  const achieved   = monthAll.filter(t=>t.validez>=VALID_MIN_STARS).length >= 6;

  const beCol = theme === "light" ? "#6b7280" : "#e8edf8";
  const resC  = r => r==="Win"?G.accent:r==="Loss"?G.red:r==="BE"?beCol:G.border;
  const resBg = r => r==="Win"?`${G.accent}22`:r==="Loss"?`${G.red}22`:r==="BE"?"rgba(150,150,160,0.12)":"transparent";
  const resLetter = r => r==="Win"?"W":r==="Loss"?"L":r==="BE"?"BE":"";

  // Build display list: executed + missed valid, sorted by date
  const allDisplay = [
    ...executed.map(t => ({ t, type: t.validez>=VALID_MIN_STARS ? "exec_valid" : "exec_invalid" })),
    ...missedValid.map(t => ({ t, type: "missed" })),
  ].sort((a,b) => new Date(a.t.date)-new Date(b.t.date));

  const boxes = Math.max(10, allDisplay.length + (10 - allDisplay.length%10 === 10 ? 0 : 10 - allDisplay.length%10));

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:"16px 18px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
        <span style={{ fontSize:11, fontWeight:500, fontFamily:G.fontDisplay }}>{MESES_ES[mon]} {yr}</span>
        {achieved && <span style={{ fontSize:14 }}>🏆</span>}
        <span style={{ fontSize:9, color:G.textSec, marginLeft:"auto" }}>Varianza · {validCount}/6</span>
      </div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
        {Array.from({length:boxes}).map((_,i) => {
          const item = allDisplay[i];
          if (!item) return (
            <div key={i} style={{ width:28, height:28, borderRadius:"50%", background:G.surfaceAlt, border:`2px solid ${G.border}`, flexShrink:0 }}/>
          );
          const { t, type } = item;
          const r = type==="missed" ? getSysResult(t) : getResult(t);
          const col = resC(r);
          const bg  = resBg(r);

          if (type === "exec_valid") {
            return (
              <div key={i} title={`${t.date} · ${t.pair} · ${r||"?"}`}
                style={{ width:28, height:28, borderRadius:"50%", background:bg, border:`2px solid ${col}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:r==="BE"?7:9, color:col, fontWeight:500, flexShrink:0,
                  boxShadow:`0 0 7px ${col}55` }}>
                {resLetter(r)}
              </div>
            );
          }
          if (type === "exec_invalid") {
            return (
              <div key={i} title={`${t.date} · ${t.pair} · Inválido ejecutado`}
                style={{ width:28, height:28, borderRadius:"50%", background:bg,
                  border:`2px dashed ${col}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:r==="BE"?7:9, color:col, fontWeight:500, flexShrink:0 }}>
                {resLetter(r)}
              </div>
            );
          }
          // missed valid — solid circle, reduced opacity (same as old "invalid" look)
          return (
            <div key={i} title={`${t.date} · ${t.pair} · No ejecutado`}
              style={{ width:28, height:28, borderRadius:"50%", background:bg, border:`2px solid ${col}`,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:r==="BE"?7:9, color:col, fontWeight:500, flexShrink:0, opacity:0.4 }}>
              {resLetter(r)}
            </div>
          );
        })}
      </div>
      {/* Leyenda: mismos círculos que la secuencia */}
      {(() => {
        const dot = st => <span aria-hidden style={{ display:"inline-block", width:11, height:11, borderRadius:"50%", boxSizing:"border-box", marginRight:5, verticalAlign:"-2px", ...st }}/>;
        return (
          <div style={{ display:"flex", gap:14, marginTop:10, fontSize:9, color:G.textSec, flexWrap:"wrap", alignItems:"center" }}>
            <span>{dot({ background:`${G.accent}22`, border:`2px solid ${G.accent}`, boxShadow:`0 0 6px ${G.accent}55` })}Win</span>
            <span>{dot({ background:`${G.red}22`, border:`2px solid ${G.red}`, boxShadow:`0 0 6px ${G.red}55` })}Loss</span>
            <span>{dot({ background:"rgba(150,150,160,0.12)", border:`2px solid ${beCol}`, boxShadow:`0 0 6px ${beCol}55` })}BE</span>
            <span>{dot({ background:"rgba(150,150,160,0.12)", border:`2px solid ${beCol}`, opacity:0.4 })}Missed</span>
            <span>{dot({ border:`2px dashed ${G.textSec}` })}Off-Plan</span>
          </div>
        );
      })()}
    </div>
  );
}

// Clasificación visual del calendario ahora vive en tradeVisualResult()
// (definida arriba, junto a pColor) — compartida con la tabla de Trades.
// Sigue siendo independiente de getResult()/getSysResult() (Winrate,
// Stats, streaks, desgloses por mercado/sesión/estado mental): esta regla
// nunca debe usarse para ningún cálculo estadístico, solo para el color
// visual de cada día del calendario y de cada fila de la tabla.
function TradingCalendar({ trades, viewYear: extYear, viewMonth: extMonth, onMonthChange, hideNav, onDayClick }) {
  const [nowNY, setNowNY] = useState(()=>{const d=new Date(new Date().toLocaleString("en-US",{timeZone:"America/New_York"}));return{y:d.getFullYear(),m:d.getMonth(),d:d.getDate()};});
  useEffect(()=>{const tick=()=>{const d=new Date(new Date().toLocaleString("en-US",{timeZone:"America/New_York"}));setNowNY({y:d.getFullYear(),m:d.getMonth(),d:d.getDate()});};const id=setInterval(tick,60_000);return()=>clearInterval(id);},[]);
  const [intYear,setIntYear]=useState(nowNY.y);
  const [intMonth,setIntMonth]=useState(nowNY.m);
  const controlled = extYear!==undefined && extMonth!==undefined;
  const viewYear  = controlled ? extYear  : intYear;
  const viewMonth = controlled ? extMonth : intMonth;
  const setViewYear  = v => { if(controlled) onMonthChange?.(typeof v==="function"?v(viewYear):v, viewMonth); else setIntYear(v); };
  const setViewMonth = v => { if(controlled) onMonthChange?.(viewYear, typeof v==="function"?v(viewMonth):v); else setIntMonth(v); };
  const goCalPrev = ()=>{ if(viewMonth===0) onMonthChange?.(viewYear-1,11)||(!controlled&&(setIntYear(y=>y-1),setIntMonth(11))); else onMonthChange?.(viewYear,viewMonth-1)||(!controlled&&setIntMonth(m=>m-1)); };
  const goCalNext = ()=>{ if(viewMonth===11) onMonthChange?.(viewYear+1,0)||(!controlled&&(setIntYear(y=>y+1),setIntMonth(0))); else onMonthChange?.(viewYear,viewMonth+1)||(!controlled&&setIntMonth(m=>m+1)); };
  const dayMap=useMemo(()=>{const m={};trades.filter(t=>t.ejecutado).forEach(t=>{const[yrS,moS,dyS]=t.date.split("-");const yr2=parseInt(yrS),mo2=parseInt(moS)-1,dy2=parseInt(dyS);if(yr2===viewYear&&mo2===viewMonth){if(!m[dy2])m[dy2]={pnl:0,count:0,rr:0};m[dy2].pnl+=t.pnl;m[dy2].count++;m[dy2].rr+=(Number(t.rr)||0);}});return m;},[trades,viewYear,viewMonth]);
  const firstDow=new Date(viewYear,viewMonth,1).getDay();
  const daysInMonth=new Date(viewYear,viewMonth+1,0).getDate();
  const totalPnl=Object.values(dayMap).reduce((s,v)=>s+v.pnl,0);
  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          {!hideNav && <button onClick={goCalPrev} style={{ background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:6, width:28, height:28, cursor:"pointer", fontSize:13 }}>‹</button>}
          <span style={{ fontSize:13, fontWeight:500, fontFamily:G.fontDisplay }}>{MESES_ES[viewMonth]} {viewYear}</span>
          {!hideNav && <button onClick={goCalNext} style={{ background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:6, width:28, height:28, cursor:"pointer", fontSize:13 }}>›</button>}
        </div>
        <div style={{ textAlign:"right" }}><span style={{ fontSize:11, color:G.textSec }}>Total: </span><span style={{ fontSize:13, fontWeight:500, color:pColor(totalPnl), fontFamily:G.fontDisplay }}>{fmtD(totalPnl)}</span></div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4, marginBottom:4 }}>{DIAS_SHORT.map(d=><div key={d} style={{ textAlign:"center", fontSize:9, color:G.textSec, padding:"4px 0", letterSpacing:"0.06em" }}>{d}</div>)}</div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4 }}>
        {Array.from({length:firstDow}).map((_,i)=><div key={`e${i}`}/>)}
        {Array.from({length:daysInMonth}).map((_,i)=>{const day=i+1,data=dayMap[day],isToday=viewYear===nowNY.y&&viewMonth===nowNY.m&&day===nowNY.d;let bg=G.surfaceAlt,border=G.border,pnlColor=G.textSec;if(data){const cr=tradeVisualResult(data.rr);if(cr==="win"){bg="rgba(0,200,150,0.14)";border=`${G.accent}55`;pnlColor=G.accent;}else if(cr==="loss"){bg="rgba(240,64,96,0.14)";border=`${G.red}55`;pnlColor=G.red;}else{bg="rgba(232,237,248,0.06)";border=`${G.white}33`;pnlColor=G.textSec;}}return(<div key={day} role="button" tabIndex={0} aria-label={`Ver trades del día ${day}`} onClick={()=>onDayClick?.(`${viewYear}-${String(viewMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.currentTarget.click();}}} style={{cursor:"pointer",background:bg,border:`1px solid ${border}`,borderRadius:7,padding:"8px 6px",minHeight:70,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-start",gap:3,textAlign:"center"}}><span style={{fontSize:11,color:isToday?G.blue:G.textSec,fontWeight:isToday?700:400}}>{day}</span>{data&&<><span style={{fontSize:10,fontWeight:500,color:pnlColor,lineHeight:1}}>{fmtD(data.pnl)}</span><span style={{fontSize:9,color:G.textSec,lineHeight:1}}>{data.count} trade{data.count>1?"s":""}</span></>}</div>);})}
      </div>
      <div style={{ display:"flex", gap:14, marginTop:12, fontSize:9, color:G.textSec }}><span style={{ color:G.accent }}>▮ Día positivo</span><span style={{ color:G.red }}>▮ Día negativo</span><span style={{ color:G.white }}>▮ Breakeven</span></div>
    </div>
  );
}

function OverviewSection({ trades, tf: analTf, period: analPeriod, unit: unitProp, onUnit }) {
  const { T: Tr } = useContext(SettingsCtx);
  const [chartType, setChartType] = useState("bar");
  // El toggle R/USD puede ser compartido con las tarjetas del Overview (unit/onUnit); sin props funciona por su cuenta.
  const [localUnit, setLocalUnit] = useState("R");
  const unit = unitProp ?? localUnit, setUnit = onUnit ?? setLocalUnit;
  const { theme } = useContext(SettingsCtx);
  const labelColor = theme === "light" ? "#555" : "#ccc";

  const buckets = useMemo(() => {
    const exec = trades.filter(t => t.ejecutado);
    // WEEKLY → one bucket per day (Mon–Sun)
    if (analTf === "weekly") {
      if (!analPeriod) return [];
      const [py, pm, pd] = analPeriod.split("-").map(Number);
      return [0,1,2,3,4,5,6].map(i => {
        const day = new Date(py, pm - 1, pd + i);
        const ts = exec.filter(t => { try { const d=parseLocalDate(t.date); return d.getTime()===day.getTime(); } catch(e){ return false; } });
        return { label: DIAS_SHORT[day.getDay()], r: ts.reduce((s,t)=>s+t.rr,0), pnl: ts.reduce((s,t)=>s+t.pnl,0), count: ts.length };
      });
    }
    // MONTHLY → one bucket per calendar week (Mon-start) inside the month
    if (analTf === "monthly") {
      if (!analPeriod) return [];
      const [year, mo] = analPeriod.split("-").map(Number);
      if (isNaN(year) || isNaN(mo)) return [];
      const daysIn = new Date(year, mo + 1, 0).getDate();
      const out = [];
      let startDay = 1;
      while (startDay <= daysIn) {
        const dow = new Date(year, mo, startDay).getDay();               // 0=Sun
        const endDay = Math.min(daysIn, startDay + (dow === 0 ? 0 : 7 - dow)); // through Sunday
        const ts = exec.filter(t => { try { const d=parseLocalDate(t.date); return d.getFullYear()===year && d.getMonth()===mo && d.getDate()>=startDay && d.getDate()<=endDay; } catch(e){ return false; } });
        out.push({ label: startDay===endDay ? `${startDay}` : `${startDay}–${endDay}`, r: ts.reduce((s,t)=>s+t.rr,0), pnl: ts.reduce((s,t)=>s+t.pnl,0), count: ts.length });
        startDay = endDay + 1;
      }
      return out;
    }
    // QUARTERLY
    if (analTf === "quarterly") {
      if (!analPeriod || !analPeriod.includes("-Q")) return [];
      const parts = analPeriod.split("-Q");
      if (parts.length < 2) return [];
      const year = parseInt(parts[0]), q = parseInt(parts[1]);
      if (isNaN(year) || isNaN(q)) return [];
      const startMonth = (q - 1) * 3;
      return [0,1,2].map(i => {
        const mo = startMonth + i;
        const ts = exec.filter(t => { try { const d=parseLocalDate(t.date); return d.getFullYear()===year && d.getMonth()===mo; } catch(e){ return false; } });
        return { label: (MESES_ES[mo]||"?").slice(0,3), r: ts.reduce((s,t)=>s+t.rr,0), pnl: ts.reduce((s,t)=>s+t.pnl,0), count: ts.length };
      });
    }
    // ANNUAL
    if (analTf === "annual") {
      if (!analPeriod) return [];
      const year = parseInt(analPeriod);
      if (isNaN(year)) return [];
      return MESES_ES.map((name, mo) => {
        const ts = exec.filter(t => { try { const d=parseLocalDate(t.date); return d.getFullYear()===year && d.getMonth()===mo; } catch(e){ return false; } });
        return { label: name.slice(0,3), r: ts.reduce((s,t)=>s+t.rr,0), pnl: ts.reduce((s,t)=>s+t.pnl,0), count: ts.length };
      });
    }
    // ALL-TIME
    const yearMap = {};
    exec.forEach(t => { try { const y=parseLocalDate(t.date).getFullYear(); if(!yearMap[y]) yearMap[y]={label:`${y}`,r:0,pnl:0,count:0}; yearMap[y].r+=t.rr; yearMap[y].pnl+=t.pnl; yearMap[y].count++; } catch(e){} });
    return Object.values(yearMap).sort((a,b)=>parseInt(a.label)-parseInt(b.label));
  }, [trades, analTf, analPeriod]);

  const vals  = buckets.map(b => unit==="R" ? b.r : b.pnl);
  const total = vals.reduce((s,v)=>s+v, 0);
  const best  = vals.length ? vals.reduce((bi,v,i)=>v>vals[bi]?i:bi, 0) : 0;
  const worst = vals.length ? vals.reduce((wi,v,i)=>v<vals[wi]?i:wi, 0) : 0;
  const activeVals = vals.filter(v => v !== 0);
  const avg = activeVals.length > 1 ? total / activeVals.length : null;   // promedio por período activo (con 2+ períodos)
  const fmt   = v => unit==="R" ? `${v>=0?"+":""}${v.toFixed(2)}R` : fmtD(v);
  const fmtShort = v => unit==="R" ? `${v>=0?"+":""}${Math.abs(v)<10?v.toFixed(1):Math.round(v)}R` : `${v>=0?"+":"-"}$${Math.abs(v)<1000?Math.abs(v).toFixed(0):(Math.abs(v)/1000).toFixed(1)+"k"}`;
  const PALETTE = [G.accent,"#60a5fa","#a78bfa",G.yellow,"#f97316","#ec4899","#06b6d4","#84cc16","#f43f5e","#8b5cf6","#14b8a6","#eab308"];

  // ── Bar Chart with Y-axis, gridlines, value labels ──────────────────────
  const BarChart = () => {
    const TOTAL_H = 320; // total chart height in px (shared between pos + neg zones)
    const Y_W     = 46;
    const GAP     = buckets.length > 8 ? 3 : buckets.length > 4 ? 6 : 10;

    const rawMax  = Math.max(...vals, 0);
    const rawMin  = Math.min(...vals, 0);
    const hasNeg  = rawMin < 0;
    const hasPos  = rawMax > 0;

    // Single step for the whole axis
    const absMax  = Math.max(Math.abs(rawMax), Math.abs(rawMin), 0.01);
    const step = (() => {
      const mag  = Math.pow(10, Math.floor(Math.log10(absMax)));
      for (const n of [1, 2, 5, 10]) {
        const s   = n * mag;
        const top = Math.ceil(rawMax  / s) * s;
        const bot = Math.floor(rawMin / s) * s;
        if (top > rawMax && bot < rawMin) return s;
        if (!hasNeg && top > rawMax)      return s;
        if (!hasPos && bot < rawMin)      return s;
      }
      return 10 * mag;
    })();

    const yMax = hasPos ? Math.ceil(rawMax  / step) * step : 0;
    const yMin = hasNeg ? Math.floor(rawMin / step) * step : 0;
    const yRange = yMax - yMin; // total domain

    // px helpers — unified scale
    const zeroY  = (yMax / yRange) * TOTAL_H;          // px from top where zero sits
    const valToY = v => (yMax - v) / yRange * TOTAL_H; // px from top

    // Ticks: every step from yMin to yMax
    const ticks = [];
    for (let t = yMin; t <= yMax + step * 0.01; t = Math.round((t + step) * 1e9) / 1e9) {
      ticks.push(Math.round(t * 1e9) / 1e9);
    }

    const fmtTick = v => {
      if (unit === "R") return v === 0 ? "0" : `${v > 0 ? "" : ""}${Number.isInteger(v) ? v : v.toFixed(1)}R`;
      if (v === 0) return "$0";
      return Math.abs(v) >= 1000 ? `${v<0?"-":""}$${(Math.abs(v)/1000).toFixed(1)}k` : `${v<0?"-":""}$${Math.abs(v)}`;
    };

    return (
      <div style={{ width:"100%", userSelect:"none", paddingTop:20 }}>
        <div style={{ display:"flex", width:"100%" }}>

          {/* Y-axis */}
          <div style={{ width:Y_W, flexShrink:0, position:"relative", height:TOTAL_H }}>
            {ticks.map(t => (
              <div key={t} style={{ position:"absolute", right:8, top: valToY(t) - 5,
                fontSize:8, color: t===0 ? G.textSec : G.textMuted,
                fontFamily:G.fontMono, textAlign:"right", whiteSpace:"nowrap", lineHeight:1,
                fontWeight: t===0 ? 600 : 400 }}>
                {fmtTick(t)}
              </div>
            ))}
          </div>

          {/* Chart area */}
          <div style={{ flex:1, minWidth:0, position:"relative", height:TOTAL_H }}>

            {/* Grid lines */}
            {ticks.map(t => (
              <div key={t} style={{ position:"absolute", left:0, right:0, top: valToY(t), height: t===0 ? 2 : 1,
                background: t===0 ? G.borderHov : G.border, pointerEvents:"none", zIndex:0 }}/>
            ))}

            {/* Promedio: línea punteada sobre las barras + pill en el lado con más espacio libre */}
            {avg !== null && (() => {
              const avgY = valToY(avg), band = 20;   // zona que ocupan las etiquetas de valor de una barra
              const busy = i => { const v = vals[i]; if (v === 0) return false; const y = v >= 0 ? valToY(v) - band : zeroY; return avgY > y - 9 && avgY < y + band + 9; };
              const side = [0, 1].some(busy) && ![buckets.length - 1, buckets.length - 2].some(i => i >= 0 && busy(i)) ? "right" : "left";
              return (<>
                <div aria-hidden style={{ position:"absolute", left:0, right:0, top:avgY, height:0, borderTop:`1px dashed ${G.accent}99`, pointerEvents:"none", zIndex:2 }}/>
                <div style={{ position:"absolute", [side]:4, top:avgY - 8, height:16, display:"flex", alignItems:"center", padding:"0 7px", borderRadius:8, background:G.surface, border:`1px solid ${G.accent}66`, color:G.accent, fontSize:8, fontFamily:G.fontMono, fontWeight:600, letterSpacing:"0.04em", whiteSpace:"nowrap", fontVariantNumeric:"tabular-nums", pointerEvents:"none", zIndex:3 }}>AVG {fmt(avg)}</div>
              </>);
            })()}
            {/* Bars */}
            <div style={{ display:"flex", gap:GAP, height:"100%", position:"relative", zIndex:1, alignItems:"flex-start" }}>
              {buckets.map((b, i) => {
                const v   = vals[i];
                const col = v > 0 ? G.accent : v < 0 ? G.red : G.textMuted;
                const isB = i === best  && v > 0;
                const isW = i === worst && v < 0;
                const fs  = buckets.length > 8 ? 6 : 8;

                // Bar geometry in unified px space
                const barTop    = v >= 0 ? valToY(v)    : zeroY;
                const barBottom = v >= 0 ? zeroY        : valToY(v);
                const barH      = Math.max(barBottom - barTop, v !== 0 ? 2 : 0);

                return (
                  <div key={b.label} style={{ flex:1, minWidth:0, position:"relative", height:"100%" }}>

                    {/* Bar */}
                    <div style={{
                      position:"absolute", left:"16%", right:"16%",
                      top: barTop, height: barH,
                      background: v > 0
                        ? `linear-gradient(180deg,${col},${col}55)`
                        : `linear-gradient(180deg,${col}55,${col})`,
                      border:"none",
                      borderRadius: v >= 0 ? "10px 10px 3px 3px" : "3px 3px 10px 10px",
                      opacity: (isB || isW) ? 1 : 0.8,
                      transition:"all 0.4s cubic-bezier(.4,0,.2,1)"
                    }}/>

                    {/* Value label — above positive, below negative */}
                    {v !== 0 && (
                      <div style={{
                        position:"absolute",
                        top: v > 0 ? barTop - 16 : barTop + barH + 4,
                        left:"50%", transform:"translateX(-50%)",
                        fontSize:fs, color:labelColor, fontFamily:G.fontMono, fontWeight:400,
                        whiteSpace:"nowrap", pointerEvents:"none", zIndex:3,
                        textShadow: theme==="light" ? "none" : "0 1px 3px rgba(0,0,0,0.6)"
                      }}>
                        {fmtShort(v)}
                      </div>
                    )}

                    {/* X label */}
                    <div style={{
                      position:"absolute", bottom:-20, left:"50%", transform:"translateX(-50%)",
                      fontSize: buckets.length>8?7:9, color:G.textSec,
                      whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis",
                      fontFamily:G.fontDisplay, textAlign:"center", width:"100%"
                    }}>
                      {b.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {/* spacer for X labels */}
        <div style={{ height:24 }}/>
      </div>
    );
  };

  // ── Donut Chart ────────────────────────────────────────────────────────
  const DonutChart = () => {
    const size=180, stroke=28, r=(size-stroke)/2, cx=size/2, cy=size/2, circ=2*Math.PI*r;
    const absVals=vals.map(Math.abs);
    const absTotal=absVals.reduce((s,v)=>s+v,0);
    let offset=0;
    const segments=absTotal===0?[]:buckets.map((b,i)=>{
      const frac=absVals[i]/absTotal; const dash=frac*circ;
      const seg={frac,dash,offset,color:vals[i]>=0?PALETTE[i%PALETTE.length]:G.red,label:b.label,val:vals[i]};
      offset+=dash; return seg;
    }).filter(s=>s.frac>0);
    const showLegend=buckets.length>3;
    return(
      <div style={{display:"flex",flexDirection:showLegend?"row":"column",alignItems:"center",gap:showLegend?24:12,flexWrap:"wrap",justifyContent:"center",width:"100%"}}>
        <div style={{position:"relative",flexShrink:0}}>
          <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={G.border} strokeWidth={stroke}/>
            {segments.length===0&&<circle cx={cx} cy={cy} r={r} fill="none" stroke={G.textMuted} strokeWidth={stroke} strokeDasharray={`${circ} ${circ}`}/>}
            {segments.map((s,i)=>(
              <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={stroke}
                strokeDasharray={`${s.dash-1.5} ${circ-(s.dash-1.5)}`} strokeDashoffset={-s.offset}
                style={{transition:"all 0.5s cubic-bezier(.4,0,.2,1)"}}/>
            ))}
          </svg>
          <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",pointerEvents:"none"}}>
            <div style={{fontSize:9,color:G.textSec,fontFamily:G.fontDisplay,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:2}}>Total</div>
            <div style={{fontSize:15,fontWeight:500,color:pColor(total),fontFamily:G.fontUI,letterSpacing:"-0.03em",lineHeight:1}}>{fmt(total)}</div>
          </div>
        </div>
        {showLegend?(
          <div style={{display:"flex",flexDirection:"column",gap:5,minWidth:120,maxWidth:180}}>
            {segments.map((s,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:7}}>
                <div style={{width:8,height:8,borderRadius:2,background:s.color,flexShrink:0}}/>
                <span style={{fontSize:10,color:G.textSec,fontFamily:G.fontDisplay,flex:1}}>{s.label}</span>
                <span style={{fontSize:10,color:pColor(s.val),fontFamily:G.fontMono,whiteSpace:"nowrap"}}>{fmt(s.val)}</span>
              </div>
            ))}
          </div>
        ):(
          <div style={{display:"flex",gap:16,flexWrap:"wrap",justifyContent:"center"}}>
            {buckets.map((b,i)=>(
              <div key={i} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                <div style={{width:8,height:8,borderRadius:2,background:PALETTE[i%PALETTE.length]}}/>
                <span style={{fontSize:10,color:G.textSec,fontFamily:G.fontDisplay}}>{b.label}</span>
                <span style={{fontSize:10,color:pColor(vals[i]),fontFamily:G.fontMono}}>{fmt(vals[i])}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const noData = !buckets.length || buckets.every(b=>b.count===0);

  return(
    <div style={{marginBottom:14}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
        <span style={{fontSize:17,fontWeight:500,letterSpacing:"-0.01em"}}>{Tr("Rendimiento por período")}</span>
      </div>
      <div style={{background:G.surface,borderRadius:24,padding:"20px 16px"}}>
        {/* Controls */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}>
          <div style={{display:"flex",background:G.surfaceAlt,border:`1px solid ${G.border}`,borderRadius:14,padding:3,gap:3}}>
            {[{v:"bar",label:"▮ Bar"},{v:"donut",label:"◉ Donut"}].map(o=>(
              <button key={o.v} onClick={()=>setChartType(o.v)} style={{padding:"5px 14px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10,fontFamily:G.fontDisplay,fontWeight:500,transition:"all 0.15s",background:chartType===o.v?G.surfaceAlt:"transparent",color:chartType===o.v?G.textPrimary:G.textSec,outline:chartType===o.v?`1px solid ${G.border}`:"none"}}>{o.label}</button>
            ))}
          </div>
          <div style={{display:"flex",background:G.surfaceAlt,border:`1px solid ${G.border}`,borderRadius:14,padding:3,gap:3}}>
            {["R","USD"].map(u=>(
              <button key={u} onClick={()=>setUnit(u)} style={{padding:"5px 16px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10,fontFamily:G.fontMono,fontWeight:500,transition:"all 0.15s",background:unit===u?G.accent:"transparent",color:unit===u?G.bg:G.textSec}}>{u}</button>
            ))}
          </div>
        </div>
        {/* Summary cards */}
        {vals.length>0&&(
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:20}}>
            {[
              {label:"Total",val:total,sub:`${buckets.filter((_,i)=>vals[i]!==0).length} períodos`},
              {label:"Best Period",val:vals[best]??0,sub:buckets[best]?.label??"-"},
              {label:"Worst Period",val:vals[worst]??0,sub:buckets[worst]?.label??"-"},
            ].map(card=>(
              <div key={card.label} style={{background:G.surfaceAlt,borderRadius:16,padding:"13px 15px"}}>
                <div style={{fontSize:8,color:G.textSec,fontFamily:G.fontDisplay,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:6}}>{card.label}</div>
                <div style={{fontSize:22,fontWeight:300,color:pColor(card.val),fontFamily:G.fontUI,letterSpacing:"-0.03em",lineHeight:1,marginBottom:3}}>{fmt(card.val)}</div>
                <div style={{fontSize:10,color:G.textMuted,fontFamily:G.fontDisplay}}>{card.sub}</div>
              </div>
            ))}
          </div>
        )}
        {/* Chart */}
        <div style={{minHeight:200,display:"flex",alignItems:"center",justifyContent:"center"}}>
          {noData
            ?<div style={{color:G.textMuted,fontSize:12,textAlign:"center",padding:"32px 0"}}>Sin trades en este período</div>
            :chartType==="bar"?<BarChart/>:<DonutChart/>
          }
        </div>
      </div>
    </div>
  );
}

function GroupBars({ data, barColor }) {
  const col = barColor || G.accent;
  if (!data.length) return <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:16 }}>Sin datos</div>;
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
      {data.map(d=>{const wl=(d.wins||0)+(d.losses||0);const wr=wl?((d.wins/wl)*100).toFixed(0):0;return(<div key={d.label}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4,fontSize:11}}><span>{d.label}<span style={{color:G.textSec,fontSize:10}}> ({d.total})</span></span><div style={{display:"flex",gap:10}}><span style={{color:pColor(d.pnl)}}>{fmtD(d.pnl)}</span><span style={{color:pColor(d.r)}}>{fmtR(d.r)}</span><span style={{color:G.textSec,width:30,textAlign:"right"}}>{wr}%</span></div></div><div style={{height:4,background:G.border,borderRadius:2,overflow:"hidden"}}><div style={{width:`${wr}%`,height:"100%",background:col,borderRadius:2}}/></div></div>);})}
    </div>
  );
}

// Selector desplegable de selección múltiple (mismo aspecto que los selects de Setup y Estado mental).
function MultiSelect({ G, style, options, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false), ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = e => { if (!ref.current?.contains(e.target)) setOpen(false); }, esc = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away); document.addEventListener("touchstart", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("touchstart", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const toggle = o => onChange(value.includes(o) ? value.filter(x => x !== o) : [...value, o]);
  return (
    <div ref={ref} style={{ position:"relative" }}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}
        style={{ ...style, width:"100%", textAlign:"left", display:"flex", alignItems:"center", justifyContent:"space-between", gap:6, cursor:"pointer", color:value.length ? G.textPrimary : G.textMuted }}>
        <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{value.length ? value.join(", ") : placeholder}</span>
        <span aria-hidden style={{ fontSize:9, color:G.textSec }}>▾</span>
      </button>
      {open && (
        <div role="listbox" aria-multiselectable="true" style={{ position:"absolute", zIndex:30, top:"calc(100% + 4px)", left:0, minWidth:"100%", background:G.surfaceAlt, border:`1px solid ${G.borderHov}`, borderRadius:10, padding:4, boxShadow:"0 12px 30px rgba(0,0,0,0.5)" }}>
          {options.map(o => (
            <label key={o} role="option" aria-selected={value.includes(o)} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 10px", borderRadius:8, cursor:"pointer", fontSize:12, color:value.includes(o) ? G.textPrimary : G.textSec, whiteSpace:"nowrap" }}>
              <input type="checkbox" checked={value.includes(o)} onChange={() => toggle(o)}/>{o}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// Formulario de Trades reales: los campos de Backtesting + los propios de Trades (Mental State, Link). Sin P&L (se calcula solo) ni posts (van en el Thread).
// Obligatorios: Activo, Setup, Ejecución y Dirección. Fecha y hora arrancan en el momento actual y la sesión se deduce de la hora.
function RealTradeForm({ initial, onSave, onCancel, saving, draftId }) {
  const { T, lang } = useContext(SettingsCtx);
  const now = new Date();
  const nowHora = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const empty = { date:now.toLocaleDateString("en-CA"), hora:nowHora, pair:"", sesion:sessionAt(nowHora) || "New York", direction:null, cuentas:[], setup:"", modelo:"", ejecucion:"yes", validez:4, confluencias:[], estado_mental:"", link:"", capital:"", rr:"", mfe:"", mae:"", entry_price:"", exit_price:"", exit_time:"", journey:[] };
  const makeInitial = () => ({ ...empty, ...initial });
  const [f, setF, dr] = useDraftState(draftId || `tf2:${initial?.id ?? "new"}`, initial, makeInitial);
  const finish = async r => { if ((await r) !== false) dr.clear(); };   // el borrador solo se borra si Supabase guardó
  const cancel = async () => { if (dr.dirty && !(await confirmAction({ message:T("¿Descartar los cambios sin guardar?"), confirmLabel:T("Descartar") }))) return; dr.clear(); onCancel(); };
  const [formError, setFormError] = useState("");
const [tried, setTried] = useState(false);   // se intentó guardar con datos pendientes
  const inp = { background:G.bg, border:`1px solid ${G.border}`, borderRadius:6, padding:"8px 11px", color:G.textPrimary, fontSize:11, fontFamily:G.fontMono, width:"100%", outline:"none" };
  const lbl = { fontSize:9, color:G.textSec, textTransform:"uppercase", letterSpacing:"0.12em", display:"block", marginBottom:4, fontFamily:G.fontDisplay };
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  function toggleConf(c){setF(p=>({...p,confluencias:p.confluencias.includes(c)?p.confluencias.filter(x=>x!==c):[...p.confluencias,c]}));}
  const ejec = f.ejecucion || (f.ejecutado === false ? "no" : "yes");
  const noEntry = ejec === "no_entry";
  const missingNow = [!String(f.pair || "").trim() && ["pair","Activo"], !f.setup && ["setup","Setup"], !f.direction && ["direction","Dirección"] ].filter(Boolean);
  const reqMsg = tried && missingNow.length ? "Completa los campos obligatorios pendientes: " + missingNow.map(m => m[1]).join(", ") + "." : "";
  const bad = k => tried && missingNow.some(m => m[0] === k) ? { border:`1px solid ${G.red}` } : {};
  function submit(){
    const num=v=>noEntry||String(v??"").trim()===""?null:Number(v);
    const capital=String(f.capital??"").trim()===""?0:Number(f.capital), rr=num(f.rr), mfe=num(f.mfe), mae=num(f.mae);
    const entry_price=num(f.entry_price), exit_price=num(f.exit_price), exit_time=noEntry?null:(f.exit_time||null);
    const evs=noEntry?[]:(f.journey||[]).filter(e=>e.time||String(e.price??"").trim()!==""||String(e.pct??"").trim()!=="");
    if(evs.some(e=>!e.time)) return setFormError("Indica la hora de cada evento del Trade journey.");
    const journey=evs.map(e=>({id:e.id,type:e.type,time:e.time,price:num(e.price),pct:num(e.pct)}));
    if([entry_price,exit_price,...journey.flatMap(e=>[e.price,e.pct])].some(v=>v!==null&&!Number.isFinite(v))) return setFormError("Hay precios o porcentajes no válidos (usa punto decimal).");
    if(missingNow.length){setTried(true);return;}
    if(!Number.isFinite(capital)||capital<0||[rr,mfe,mae].some(v=>v!==null&&!Number.isFinite(v))) return setFormError("Capital, R, MFE o MAE no válidos (usa punto decimal).");
    setFormError("");
    const pair=f.pair.trim();
    finish(onSave({...f, pair, mercado:detectMercado(pair), ejecucion:ejec, ejecutado:ejec==="yes", hora:f.hora||null, modelo:(f.modelo||"").trim(), capital, rr:rr??0, mfe, mae, entry_price, exit_time, exit_price, journey}));
  }
  const dirColor = v => v === "long" ? [G.accent, G.accentDim] : [G.red, G.redDim];   // colores de Backtesting
const star = <span style={{ color:G.red }}> *</span>;
const setWhen = k => e => { const v = e.target.value; setF(p => { const n = { ...p, [k]:v }; const ses = p.sesionManual ? null : sessionAt(n.hora); return ses ? { ...n, sesion:ses } : n; }); };
const heading = t => <div style={{ gridColumn:"1 / -1", fontSize:10, color:G.textMuted, textTransform:"uppercase", letterSpacing:"0.12em", fontFamily:G.fontDisplay, marginTop:6 }}>{t}</div>;
const numField = (k, label, ph, req) => <div><label style={lbl}>{label}{req && star}</label><input value={f[k] ?? ""} onChange={set(k)} placeholder={ph} disabled={noEntry && k !== "capital"} style={{ ...inp, ...bad(k) }}/></div>;
const dirField = (<div><label style={lbl}>{T("Dirección")}{star}</label><div style={{display:"flex",gap:6,paddingTop:2}}>{[{v:"short",l:"Short"},{v:"long",l:"Long"}].map(d=>{const sel=f.direction===d.v;return(<button key={d.v} type="button" onClick={()=>setF(p=>({...p,direction:p.direction===d.v?null:d.v}))} style={{flex:1,padding:"8px 4px",background:sel?dirColor(d.v)[1]:G.bg,border:`1px solid ${sel?dirColor(d.v)[0]:(bad("direction").border?G.red:G.border)}`,borderRadius:5,color:sel?dirColor(d.v)[0]:G.textSec,cursor:"pointer",fontSize:11,fontFamily:G.fontDisplay,fontWeight:500}}>{T(d.l)}</button>);})}</div></div>);
const pick = v => setF(p => ({ ...p, ejecucion:v, ...(v === "no_entry" ? { rr:"", mfe:"", mae:"", entry_price:"", exit_time:"", exit_price:"", journey:[] } : {}) }));
const ejecField = (<div style={{ gridColumn:"span 2" }}><label style={lbl}>{T("Ejecución")}{star}</label><div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:14, paddingTop:6 }}>{[["yes","Ejecutado"],["no","No ejecutado"],["no_entry","No entry"]].map(([v, l]) => <label key={v} style={{ display:"flex", alignItems:"center", gap:8, fontSize:11, cursor:"pointer", color:ejec === v ? (v === "yes" ? G.accent : G.textPrimary) : G.textSec }}><input type="checkbox" checked={ejec === v} onChange={() => pick(v)} style={{ accentColor:G.accent }}/>{T(l)}</label>)}</div></div>);
const validezField = (<div><label style={lbl}>{T("Validez")} — <span style={{color:isValidModel(f.validez)?G.accent:G.red}}>{isValidModel(f.validez)?"Modelo válido":"Modelo no válido"}</span></label><ValidityStars G={G} size={22} value={f.validez} onChange={n=>setF(p=>({...p,validez:n}))}/></div>);
const confField = (<div><label style={lbl}>{T("Confluencias")}</label><div style={{display:"flex",gap:6,paddingTop:2}}>{["Candle Bias","Daily Cycle","CRT"].map(c=>{const sel=f.confluencias.includes(c);return(<button key={c} onClick={()=>toggleConf(c)} style={{flex:1,padding:"7px 4px",background:sel?G.blueDim:G.bg,border:`1px solid ${sel?G.blue:G.border}`,borderRadius:5,color:sel?G.blue:G.textSec,cursor:"pointer",fontSize:9,fontFamily:G.fontMono,lineHeight:1.3}}>{c}</button>);})}</div></div>);
const pnlCalc = !noEntry && String(f.rr ?? "").trim() !== "" && String(f.capital ?? "").trim() !== "" && Number.isFinite(Number(f.rr)) && Number.isFinite(Number(f.capital)) ? Number(f.rr) * Number(f.capital) : null;
const mentalField = <div><label style={lbl}>{T("Mental State")}</label><select value={f.estado_mental} onChange={set("estado_mental")} style={inp}><option value="">{T("— Sin etiquetar —")}</option><optgroup label={T("▲ Positivo")}>{MENTAL_STATES.filter(m=>m.polarity==="positive").map(m=><option key={m.value} value={m.value}>{m.value}</option>)}</optgroup><optgroup label={T("▼ Negativo")}>{MENTAL_STATES.filter(m=>m.polarity==="negative").map(m=><option key={m.value} value={m.value}>{m.value}</option>)}</optgroup></select></div>;
const fields = <>
{heading(T("Identificación"))}
<div><label style={lbl}>{T("Fecha")}</label><input type="date" value={f.date} onChange={setWhen("date")} style={inp}/></div>
<div><label style={lbl}>{T("Hora")}</label><input type="time" value={f.hora} onChange={setWhen("hora")} style={inp}/></div>
<div><label style={lbl}>{T("Activo")}{star}</label><input value={f.pair} onChange={e=>setF(p=>({...p,pair:e.target.value.toUpperCase()}))} placeholder="EUR/USD, XAU..." style={{...inp,...bad("pair")}}/></div>
<div><label style={lbl}>{T("Sesión")}</label><select value={f.sesion} onChange={e=>{const v=e.target.value;setF(p=>({...p,sesion:v,sesionManual:true}));}} style={inp}>{[...new Set([...BT_SESIONES, f.sesion])].map(s=><option key={s}>{s}</option>)}</select></div>
{dirField}
<div><label style={lbl}>{lang === "en" ? "Account" : "Cuenta"}</label><MultiSelect G={G} style={inp} options={["Live","Funded","Demo"]} value={f.cuentas||[]} onChange={v=>setF(p=>({...p,cuentas:v}))} placeholder={lang === "en" ? "Select…" : "Selecciona…"}/></div>
{heading(T("Setup y ejecución"))}
<div><label style={lbl}>{T("Setup")}{star}</label><select value={f.setup} onChange={set("setup")} style={{...inp,...bad("setup")}}><option value="">{T("— Selecciona —")}</option>{[...new Set([...SETUPS, f.setup].filter(Boolean))].map(s=><option key={s}>{s}</option>)}</select></div>
<div><label style={lbl}>{T("Modelo de ejecución")}</label><input value={f.modelo || ""} onChange={set("modelo")} style={inp}/></div>
{ejecField}
<div style={{ gridColumn:"1 / -1", display:"grid", gridTemplateColumns:"minmax(0,1.3fr) minmax(0,1fr)", gap:10 }}>{validezField}{mentalField}</div>
<div style={{ gridColumn:"1 / -1" }}>{confField}</div>
{heading(T("Resultado"))}
{numField("capital", T("Capital invertido ($)"), "100")}
{numField("rr", T("Resultado (R)"), "2.5 o -1")}
<div><label style={lbl}>{T("P&L ($)")}</label><input value={pnlCalc === null ? "—" : pnlCalc.toFixed(2)} readOnly disabled style={{ ...inp, opacity:0.7 }}/></div>
{numField("mfe", "MFE (R)", "3")}
{numField("mae", "MAE (R)", "-0.5")}
{heading("Trade journey")}
{numField("entry_price", "Precio de entrada", "1.09120")}
{numField("exit_price", "Precio de salida", "1.09440")}
<div><label style={lbl}>{T("Hora de salida")}</label><input type="time" value={f.exit_time || ""} onChange={set("exit_time")} disabled={noEntry} style={inp}/></div>
{[["sl","Modificaciones del SL","+ Modificación del SL"],["partial","Salidas parciales","+ Salida parcial"]].map(([type, title, add]) => <div key={type} style={{ gridColumn:"1 / -1" }}>
  {(f.journey || []).some(e => e.type === type) && <label style={lbl}>{title}</label>}
  {(f.journey || []).filter(e => e.type === type).map(e => { const upd = (k, v) => setF(p => ({ ...p, journey:p.journey.map(x => x.id === e.id ? { ...x, [k]:v } : x) }));
    return <div key={e.id} style={{ display:"flex", gap:6, marginBottom:6, alignItems:"center" }}>
      <input type="time" aria-label="Hora" value={e.time || ""} onChange={ev => upd("time", ev.target.value)} style={{ ...inp, flex:"1 1 0" }}/>
      <input aria-label={type === "sl" ? "Nuevo SL" : "Precio"} placeholder={type === "sl" ? "Nuevo SL" : "Precio"} value={e.price ?? ""} onChange={ev => upd("price", ev.target.value)} style={{ ...inp, flex:"1 1 0" }}/>
      {type === "partial" && <input aria-label="% cerrado" placeholder="% cerrado" value={e.pct ?? ""} onChange={ev => upd("pct", ev.target.value)} style={{ ...inp, flex:"1 1 0" }}/>}
      <button type="button" aria-label="Eliminar evento" onClick={() => setF(p => ({ ...p, journey:p.journey.filter(x => x.id !== e.id) }))} style={{ background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:14 }}>✕</button>
    </div>; })}
  {!noEntry && <button type="button" onClick={() => setF(p => ({ ...p, journey:[...(p.journey || []), { id:`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, time:"", price:"", pct:"" }] }))} style={{ background:"none", border:"none", color:G.blue, cursor:"pointer", fontSize:11, padding:"2px 0" }}>{add}</button>}
</div>)}
<div style={{ gridColumn:"1 / -1" }}><label style={lbl}>{T("Link TradingView")}</label><input value={f.link} onChange={set("link")} placeholder="https://www.tradingview.com/..." style={inp}/></div>
</>;
return (
    <div className="fade-up" style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:20, marginBottom:18 }}>
      {(dr.restored || dr.pending) && <div role="status" style={{ background:G.yellowDim, color:G.yellow, borderRadius:10, padding:"10px 14px", fontSize:11, marginBottom:12, display:"flex", flexWrap:"wrap", gap:10, alignItems:"center" }}>
        <span style={{ flex:"1 1 220px" }}>{dr.pending ? T("Hay un borrador, pero este registro cambió después de guardarlo.") : T("Borrador sin guardar recuperado.")}</span>
        {dr.pending && <button onClick={dr.keep} style={{ background:"none", border:"none", color:G.yellow, cursor:"pointer", fontSize:11, textDecoration:"underline" }}>{T("Restaurar borrador")}</button>}
        <button onClick={async () => { if (await confirmAction({ message:T("¿Descartar el borrador?"), confirmLabel:T("Descartar") })) dr.discard(); }} style={{ background:"none", border:"none", color:G.yellow, cursor:"pointer", fontSize:11, textDecoration:"underline" }}>{T("Descartar borrador")}</button>
      </div>}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(138px,1fr))", gap:10 }}>
{fields}
</div>
      <div style={{ display:"flex", gap:10, marginTop:14 }}>
      {(reqMsg || formError) && <div role="alert" style={{ color:G.red, fontSize:11, marginTop:10 }}>{reqMsg || formError}</div>}
        <button onClick={submit} disabled={saving} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>{initial?.id?T("Actualizar"):T("Guardar")}</button>
        <button onClick={cancel} style={{ background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:7, padding:"10px 16px", cursor:"pointer", fontSize:11 }}>{T("Cancelar")}</button>
      </div>
    </div>
  );
}

// Galería horizontal EN BUCLE: flechas, puntos y deslizamiento; tras el último vuelve al primero (y viceversa).
// Para el bucle se añaden copias de los extremos ([último, ...items, primero]) y, al asentarse el scroll sobre una copia, se salta al original.
function LoopGallery({ items, startIndex = 0, sig, renderItem }) {
  const n = items.length, loop = n > 1;
  const pages = useMemo(() => loop ? [items[n - 1], ...items, items[0]] : items, [sig]);
  const ref = useRef(null), timer = useRef(null), [idx, setIdx] = useState(startIndex);
  const nearest = () => { const el = ref.current; let best = 0, d = Infinity; if (el) [...el.children].forEach((c, i) => { const x = Math.abs(c.offsetLeft - el.scrollLeft); if (x < d) { d = x; best = i; } }); return best; };
  const jump = (page, smooth) => { const c = ref.current?.children[page]; if (c) ref.current.scrollTo({ left:c.offsetLeft, behavior:smooth ? "smooth" : "auto" }); };
  useLayoutEffect(() => { jump(loop ? 1 + startIndex : 0, false); setIdx(startIndex); }, [sig]);   // al cambiar de periodo arranca en el mes actual (o el más reciente)
  useEffect(() => () => clearTimeout(timer.current), []);
  const onScroll = () => {
    const p = nearest();
    setIdx(loop ? (p - 1 + n) % n : p);
    if (!loop) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { const q = nearest(); if (q === 0) jump(n, false); else if (q === n + 1) jump(1, false); }, 120);
  };
  const arrow = dir => (
    <button type="button" onClick={() => jump(nearest() + dir, true)} aria-label={dir < 0 ? "Anterior" : "Siguiente"}
      style={{ width:32, height:32, borderRadius:"50%", background:G.surface, border:`1px solid ${G.border}`, color:G.textPrimary, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
      <span style={{ display:"flex", transform:dir < 0 ? "rotate(180deg)" : "none" }}><Icon name="chevR" size={14}/></span>
    </button>
  );
  return (
    <div>
      {loop && (
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginBottom:10 }}>
          {arrow(-1)}
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            {items.map((_, i) => <button key={i} type="button" onClick={() => jump(1 + i, true)} aria-label={`${i + 1}/${n}`} style={{ width:i === idx ? 18 : 6, height:6, borderRadius:3, border:"none", padding:0, cursor:"pointer", background:i === idx ? G.accent : G.border, transition:"width 0.2s, background 0.2s" }}/>)}
          </div>
          {arrow(1)}
        </div>
      )}
      <div ref={ref} onScroll={onScroll} className="cal-gallery" style={{ position:"relative", display:"flex", gap:12, overflowX:"auto", scrollSnapType:"x mandatory", alignItems:"flex-start" }}>
        {pages.map((it, i) => <div key={i} aria-hidden={loop && (i === 0 || i === n + 1) ? true : undefined} style={{ flex:"0 0 100%", minWidth:0, scrollSnapAlign:"start" }}>{renderItem(it, i)}</div>)}
      </div>
    </div>
  );
}
const startMonthIndex = ms => { const n = new Date(), i = ms.findIndex(m => m.y === n.getFullYear() && m.m === n.getMonth()); return i >= 0 ? i : ms.length - 1; };
const sortMonths = months => [...months].sort((a, b) => (a.y - b.y) || (a.m - b.m));   // de más antiguo a más reciente

// Varios meses en un periodo: calendarios en galería en bucle.
function CalendarGallery({ months, renderMonth }) {
  const ms = sortMonths(months), sig = ms.map(m => `${m.y}-${m.m}`).join(",");
  return <LoopGallery items={ms} startIndex={startMonthIndex(ms)} sig={sig} renderItem={renderMonth}/>;
}
// Varianza de varios meses: mismo sistema de galería.
function VarianceGallery({ months, trades }) {
  const ms = sortMonths(months), sig = ms.map(m => `${m.y}-${m.m}`).join(",");
  return <LoopGallery items={ms} startIndex={startMonthIndex(ms)} sig={sig} renderItem={m => <ExecSequence trades={trades} year={m.y} month={m.m}/>}/>;
}
// Meses que abarca el periodo activo (misma regla que el calendario de Trades).
function periodMonthList(tf, tfPeriod, list) {
  const ym = d => ({ y:d.getFullYear(), m:d.getMonth() });
  const withData = [...new Map(list.map(t => { const d = parseLocalDate(t.date); return [`${d.getFullYear()}-${d.getMonth()}`, ym(d)]; })).values()];
  const latest = () => { const s = [...list].sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date)); return [ym(s.length ? parseLocalDate(s[0].date) : new Date())]; };
  if (tf === "monthly" && tfPeriod) { const [y, m] = tfPeriod.split("-").map(Number); return [{ y, m }]; }
  if (tf === "quarterly" && tfPeriod) { const [y, q] = tfPeriod.split("-Q").map(Number); return [0, 1, 2].map(i => ({ y, m:(q - 1) * 3 + i })); }
  if (tf === "weekly" && tfPeriod) { const [y, m, d] = tfPeriod.split("-").map(Number); const a = ym(new Date(y, m - 1, d)), z = ym(new Date(y, m - 1, d + 6)); return a.m === z.m ? [a] : [a, z]; }
  if (tf === "annual") return withData.length ? withData : [ym(new Date())];
  return latest();
}

// Devuelve la página a `y`; reintenta mientras el contenido (hilos, imágenes) aún no tiene altura y se cancela si la persona interactúa.
function settleScroll(y) {
  if (!y) return;
  const evs = ["wheel", "touchstart", "keydown", "pointerdown"]; let tries = 0;
  const done = () => { clearInterval(id); evs.forEach(e => window.removeEventListener(e, done)); };
  const id = setInterval(() => { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) < 2 || ++tries > 25) done(); }, 100);
  evs.forEach(e => window.addEventListener(e, done, { passive:true }));
}
// Formato solo visual para la pestaña Trades (miles separados) y mercado mostrado.
const fmtMoneyTrade = v => `${v>=0?"+":"-"}$${Math.abs(v).toLocaleString("en-US",{maximumFractionDigits:0})}`;
const marketLabel = t => /BTC|ETH|SOL|XRP|USDT|USDC/.test((t.pair||"").toUpperCase()) ? "Crypto" : (t.mercado || detectMercado(t.pair));

// `stacked`: celdas de dos líneas (pestaña Trades). Sin él, la tabla se ve como siempre.
function TradeTable({ trades, onDelete, onEdit, showDelete=true, stacked=false, onOpen }) {
  const [confirmId, setConfirmId] = useState(null);
  useOverlay(!!confirmId, () => setConfirmId(null));
  const confirmTrade = confirmId ? trades.find(t => t.id === confirmId) : null;

  return (
    <div style={{ overflowX:"auto" }}>
      {/* ── Modal de confirmación ── */}
      {confirmId && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
          <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"28px 28px 22px", maxWidth:380, width:"100%", boxShadow:"0 20px 60px rgba(0,0,0,0.6)" }}>
            <div style={{ fontSize:28, textAlign:"center", marginBottom:12 }}>🗑</div>
            <div style={{ fontSize:14, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay, textAlign:"center", marginBottom:6 }}>
              ¿Eliminar este trade?
            </div>
            {confirmTrade && (
              <div style={{ background:G.bg, border:`1px solid ${G.border}`, borderRadius:8, padding:"10px 14px", marginBottom:18, fontSize:11, color:G.textSec, textAlign:"center" }}>
                <span style={{ color:G.textPrimary, fontWeight:500 }}>{confirmTrade.pair}</span>
                {" · "}{confirmTrade.date}
                {" · "}<span style={{ color:pColor(confirmTrade.pnl), fontWeight:500 }}>{fmtD(confirmTrade.pnl)}</span>
              </div>
            )}
            <p style={{ fontSize:11, color:G.textSec, textAlign:"center", marginBottom:20, lineHeight:1.5 }}>
              Esta acción no se puede deshacer.
            </p>
            <div style={{ display:"flex", gap:10 }}>
              <button
                onClick={() => setConfirmId(null)}
                style={{ flex:1, background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:8, padding:"10px 0", cursor:"pointer", fontSize:12, fontFamily:G.fontDisplay, fontWeight:500 }}>
                Cancelar
              </button>
              <button
                onClick={() => { onDelete(confirmId); setConfirmId(null); }}
                style={{ flex:1, background:G.red, border:"none", color:"#fff", borderRadius:8, padding:"10px 0", cursor:"pointer", fontSize:12, fontFamily:G.fontDisplay, fontWeight:500 }}>
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11, ...(stacked?{minWidth:880}:{}) }}>
        <thead><tr style={{ borderBottom:`1px solid ${G.border}` }}>{(stacked?["Fecha / Hora","Activo / Mercado","Sesión","Cap","P&L / R","Ejec","Setup","Valid","Confluencias","Mental","Acciones"]:["Fecha","Hora","Activo","Sesión","Cap","R:R","P&L","Ejec","Setup","Valid","Confluencias","Mental","Link",...(showDelete?[""]:[])]).map(h=><th key={h} style={{padding:"7px 10px",textAlign:"left",color:G.textSec,fontWeight:400,fontSize:9,letterSpacing:"0.1em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead>
        <tbody>
          {trades.map(t=>(
            <tr key={t.id} className="rh" onClick={onOpen ? e => { if (!e.target.closest("a,button")) onOpen(t); } : undefined} style={{ borderBottom:`1px solid ${G.border}`, transition:"background 0.1s", cursor:onOpen ? "pointer" : undefined }}>
              <td style={{padding:"8px 10px",color:G.textSec,whiteSpace:"nowrap"}}>{(d=>{const[y,m,d2]=d.split("-");const mn=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];return`${parseInt(d2)} ${mn[parseInt(m)-1]} ${y}`;})(t.date)}{stacked&&<div style={{fontSize:10,color:G.textMuted,marginTop:2}}>{t.hora?.slice(0,5)||"—"}</div>}</td>
              {!stacked&&<td style={{padding:"8px 10px",color:G.textSec,fontSize:10}}>{t.hora||"—"}</td>}
              <td style={{padding:"8px 10px",fontWeight:500,whiteSpace:"nowrap"}}>{t.pair}{stacked&&<div style={{fontSize:10,fontWeight:400,color:G.textMuted,marginTop:2}}>{marketLabel(t)}</div>}</td>
              <td style={{padding:"8px 10px",color:G.textSec,fontSize:10,whiteSpace:"nowrap"}}>{t.sesion}</td>
              <td style={{padding:"8px 10px"}}>${t.capital}</td>
              {!stacked&&<td style={{padding:"8px 10px",fontWeight:500,color:pColor(t.rr)}}>{fmtR(t.rr)}</td>}
              <td style={{padding:"8px 10px",fontWeight:500,color:tradeVisualColor(t.rr),whiteSpace:"nowrap"}}>{stacked?(t.ejecucion==="no_entry"?"—":<>{fmtMoneyTrade(t.pnl)}<div style={{fontSize:10,fontWeight:400,marginTop:2}}>{fmtR(t.rr)}</div></>):fmtD(t.pnl)}</td>
              <td style={{padding:"8px 10px",textAlign:"center"}}>{t.ejecutado?<span style={{color:G.accent,fontSize:13}}>✓</span>:t.ejecucion==="no_entry"?<span style={{color:G.textMuted,fontSize:9,letterSpacing:"0.06em",textTransform:"uppercase",whiteSpace:"nowrap"}}>No entry</span>:<span style={{color:G.textMuted,fontSize:13}}>—</span>}</td>
              <td style={{padding:"8px 10px"}}><SetupChip setup={t.setup}/></td>
              <td style={{padding:"8px 10px"}}><ValidityStars G={G} value={Number(t.validez)||0} size={12}/></td>
              <td style={{padding:"8px 10px"}}><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{(t.confluencias||[]).map(c=><span key={c} style={{fontSize:9,background:G.blueDim,color:G.blue,borderRadius:10,padding:"1px 7px",border:`1px solid ${G.blue}33`,whiteSpace:"nowrap"}}>{c}</span>)}</div></td>
              <td style={{padding:"8px 10px"}}><MentalStateChip val={t.estado_mental||"—"}/></td>
              {stacked ? (
                <td style={{padding:"8px 6px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:2}}>
                    {t.link?<a href={t.link} target="_blank" rel="noreferrer" aria-label="Link" style={{fontSize:11,textDecoration:"none",padding:4}}>🔗</a>:<span style={{color:G.textMuted,padding:4}}>—</span>}
                    {onEdit&&<button onClick={()=>onEdit(t)} aria-label="Editar" style={{background:"none",border:"none",color:G.textSec,cursor:"pointer",fontSize:12,padding:4}}>✎</button>}
                    {onDelete&&<button onClick={()=>setConfirmId(t.id)} aria-label="Eliminar" style={{background:"none",border:"none",color:G.textMuted,cursor:"pointer",fontSize:14,lineHeight:1,padding:4}}>×</button>}
                  </div>
                </td>
              ) : (<>
              <td style={{padding:"8px 10px"}}>{t.link?<a href={t.link} target="_blank" rel="noreferrer" style={{color:G.blue,fontSize:10,textDecoration:"none"}}>🔗</a>:<span style={{color:G.textMuted}}>—</span>}</td>
              {showDelete&&<td style={{padding:"8px 10px"}}><div style={{display:"flex",gap:6}}>{onEdit&&<button onClick={()=>onEdit(t)} style={{background:"none",border:"none",color:G.textSec,cursor:"pointer",fontSize:12}}>✎</button>}{onDelete&&<button onClick={()=>setConfirmId(t.id)} style={{background:"none",border:"none",color:G.textMuted,cursor:"pointer",fontSize:14,lineHeight:1}}>×</button>}</div></td>}
              </>)}
            </tr>
          ))}
        </tbody>
      </table>
      {!stacked&&!trades.length&&<div style={{textAlign:"center",padding:"40px 0",color:G.textMuted,fontSize:12}}>Sin trades</div>}
    </div>
  );
}

// `backtest`: mismo formulario para el Journal de Backtesting.
// Sesiones de Backtesting según la hora de entrada, que se interpreta como hora de Nueva York (ET).
// Se compara la hora escrita, sin convertir zonas, así el horario de verano/invierno no influye.
const BT_SESIONES = ["Asia","Frankfurt","London","New York"];
function sessionAt(hora) {
  const m = /^(\d{2}):(\d{2})/.exec(hora || ""); if (!m) return null;
  const t = +m[1] * 60 + +m[2];
  if (t >= 20 * 60 || t <= 1 * 60 + 59) return "Asia";          // 20:00–01:59 (cruza la medianoche)
  if (t >= 2 * 60 && t <= 2 * 60 + 59) return "Frankfurt";      // 02:00–02:59
  if (t >= 3 * 60 && t <= 7 * 60 + 30) return "London";         // 03:00–07:30
  if (t >= 8 * 60 + 30 && t <= 16 * 60) return "New York";      // 08:30–16:00
  return null;                                                  // fuera de rango: se conserva la sesión actual
}
function TradeForm({ initial, onSave, onCancel, backtest, saving, draftId }) {
  const { T } = useContext(SettingsCtx);
  const todayISO = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
  const empty = { date: todayISO, hora:"09:30", pair:"", sesion:"New York", capital:"", rr:"", setup:"IOF", ejecutado:true, validez:backtest?3:4, confluencias:[], estado_mental:"", link:"", direction:null };
  // Merge, not replace: `initial` can now be a PARTIAL object (e.g. just
  // { link: postUrl } when opened via Registrar from a Post — see
  // App.jsx's TradeForm render site) as well as the full trade object the
  // existing edit flow has always passed. A plain `initial || empty` would
  // have silently dropped every other field (date, pair, ejecutado...) the
  // moment a partial object was passed instead of replaced-or-nothing.
  const makeInitial = () => ({ ...empty, ...(backtest ? { ejecutado:"yes", modelo:"", mfe:"", mae:"", entry_price:"", exit_time:"", exit_price:"", journey:[] } : {}), ...initial });
  const [f, setF, dr] = useDraftState(draftId || `trade:${initial?.id ?? "new"}`, initial, makeInitial);
  const finish = async r => { if ((await r) !== false) dr.clear(); };   // el borrador solo se borra si Supabase guardó
  const cancel = async () => { if (dr.dirty && !(await confirmAction({ message:T("¿Descartar los cambios sin guardar?"), confirmLabel:T("Descartar") }))) return; dr.clear(); onCancel(); };
  const [formError, setFormError] = useState("");
const [tried, setTried] = useState(false);   // se intentó guardar con datos pendientes
  const inp = { background:G.bg, border:`1px solid ${G.border}`, borderRadius:6, padding:"8px 11px", color:G.textPrimary, fontSize:11, fontFamily:G.fontMono, width:"100%", outline:"none" };
  const lbl = { fontSize:9, color:G.textSec, textTransform:"uppercase", letterSpacing:"0.12em", display:"block", marginBottom:4, fontFamily:G.fontDisplay };
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  function toggleConf(c){setF(p=>({...p,confluencias:p.confluencias.includes(c)?p.confluencias.filter(x=>x!==c):[...p.confluencias,c]}));}
  function submitBacktest(){
const noEntry=f.ejecutado==="no_entry";
const num=v=>noEntry||String(v??"").trim()===""?null:Number(v);
const capital=Number(f.capital), rr=num(f.rr), mfe=num(f.mfe), mae=num(f.mae);
const entry_price=num(f.entry_price), exit_price=num(f.exit_price), exit_time=noEntry?null:(f.exit_time||null);
const evs=noEntry?[]:(f.journey||[]).filter(e=>e.time||String(e.price??"").trim()!==""||String(e.pct??"").trim()!=="");   // las filas vacías se descartan
if(evs.some(e=>!e.time)) return setFormError("Indica la hora de cada evento del Trade journey.");
const journey=evs.map(e=>({id:e.id,type:e.type,time:e.time,price:num(e.price),pct:num(e.pct)}));
if([entry_price,exit_price,...journey.flatMap(e=>[e.price,e.pct])].some(v=>v!==null&&!Number.isFinite(v))) return setFormError("Hay precios o porcentajes no válidos (usa punto decimal).");
if(missingNow.length){setTried(true);return;}
if(!Number.isFinite(capital)||capital<0||[rr,mfe,mae].some(v=>v!==null&&!Number.isFinite(v))) return setFormError("Capital, R, MFE o MAE no válidos (usa punto decimal).");
setFormError("");
finish(onSave({...f, pair:f.pair.trim(), hora:f.hora||null, modelo:(f.modelo||"").trim(), capital, rr, mfe, mae, entry_price, exit_time, exit_price, journey}));
}
function submit(){if(backtest){submitBacktest();return;}if(!f.date||!f.pair||f.capital===""||f.rr==="")return;const capital=parseFloat(f.capital),rr=parseFloat(f.rr);if(isNaN(capital)||isNaN(rr))return;const pnl=parseFloat((rr*capital).toFixed(2));finish(onSave({...f,capital,rr,pnl,mercado:detectMercado(f.pair),id:f.id||Date.now()}));}
  const vc = backtest ? (f.validez <= 2 ? [G.red, G.redDim] : [G.accent, G.accentDim]) : [G.blue, G.blueDim];
const validezField = (<div><label style={lbl}>{T("Validez")} — <span style={{color:G.yellow}}>{Number(f.validez)||0}/5</span></label><div style={{paddingTop:2}}><ValidityStars G={G} value={Number(f.validez)||0} onChange={n=>setF(p=>({...p,validez:n}))}/></div></div>);
const btValidezField = (<div style={{ gridColumn:"span 2" }}><label style={lbl}>{T("Validez")} — <span style={{color:isValidModel(f.validez)?G.accent:G.red}}>{isValidModel(f.validez)?"Modelo válido":"Modelo no válido"}</span></label><ValidityStars G={G} size={22} value={f.validez} onChange={n=>setF(p=>({...p,validez:n}))}/></div>);   // solo Backtesting
const confField = (<div><label style={lbl}>{T("Confluencias")}</label><div style={{display:"flex",gap:6,paddingTop:2}}>{["Candle Bias","Daily Cycle"].map(c=>{const sel=f.confluencias.includes(c);return(<button key={c} onClick={()=>toggleConf(c)} style={{flex:1,padding:"7px 4px",background:sel?G.blueDim:G.bg,border:`1px solid ${sel?G.blue:G.border}`,borderRadius:5,color:sel?G.blue:G.textSec,cursor:"pointer",fontSize:9,fontFamily:G.fontMono,lineHeight:1.3}}>{c}</button>);})}</div></div>);
const dirColor = v => backtest ? (v === "long" ? [G.accent, G.accentDim] : [G.red, G.redDim]) : [G.blue, G.blueDim];
const dirField = (<div><label style={lbl}>{T("Dirección")}</label><div style={{display:"flex",gap:6,paddingTop:2}}>{[{v:"short",l:"Short"},{v:"long",l:"Long"}].map(d=>{const sel=f.direction===d.v;return(<button key={d.v} onClick={()=>setF(p=>({...p,direction:p.direction===d.v?null:d.v}))} style={{flex:1,padding:"8px 4px",background:sel?dirColor(d.v)[1]:G.bg,border:`1px solid ${sel?dirColor(d.v)[0]:G.border}`,borderRadius:5,color:sel?dirColor(d.v)[0]:G.textSec,cursor:"pointer",fontSize:11,fontFamily:G.fontDisplay,fontWeight:500}}>{T(d.l)}</button>);})}</div></div>);
const missingNow = !backtest ? [] : [!f.date && ["date","Fecha"], !String(f.pair).trim() && ["pair","Activo"], String(f.capital).trim() === "" && ["capital","Capital arriesgado"], !String(f.modelo || "").trim() && ["modelo","Modelo de ejecución"], !f.ejecutado && ["ejecutado","Ejecutado"]].filter(Boolean);
const reqMsg = tried && missingNow.length ? "Completa los campos obligatorios pendientes: " + missingNow.map(m => m[1]).join(", ") + "." : "";
const bad = k => tried && missingNow.some(m => m[0] === k) ? { border:`1px solid ${G.red}` } : {};
const star = <span style={{ color:G.red }}> *</span>;
const noEntry = f.ejecutado === "no_entry";
const setWhen = k => e => { const v = e.target.value; setF(p => { const n = { ...p, [k]:v }; const ses = p.sesionManual ? null : sessionAt(n.hora); return ses ? { ...n, sesion:ses } : n; }); };
const pnlCalc = !noEntry && String(f.rr ?? "").trim() !== "" && String(f.capital).trim() !== "" && Number.isFinite(Number(f.rr)) && Number.isFinite(Number(f.capital)) ? Number(f.rr) * Number(f.capital) : null;
const heading = t => <div style={{ gridColumn:"1 / -1", fontSize:10, color:G.textMuted, textTransform:"uppercase", letterSpacing:"0.12em", fontFamily:G.fontDisplay, marginTop:6 }}>{t}</div>;
const numField = (k, label, ph, req) => <div><label style={lbl}>{label}{req && star}</label><input value={f[k] ?? ""} onChange={set(k)} placeholder={ph} disabled={noEntry && k !== "capital"} style={{ ...inp, ...bad(k) }}/></div>;
const ejecField = <div style={{ gridColumn:"span 2" }}><label style={lbl}>{T("Ejecutado")}{star}</label><div style={{ display:"flex", gap:6, paddingTop:2 }}>{[["yes","Sí"],["no","No"],["no_entry","No entry"]].map(([v, l]) => { const sel = f.ejecutado === v; return <button key={v} type="button" onClick={() => setF(p => ({ ...p, ejecutado:v, ...(v === "no_entry" ? { rr:"", mfe:"", mae:"", entry_price:"", exit_time:"", exit_price:"", journey:[] } : {}) }))} style={{ flex:1, padding:"7px 4px", borderRadius:6, cursor:"pointer", fontSize:11, border:`1px solid ${sel ? G.blue : G.border}`, background:sel ? G.blueDim : G.bg, color:sel ? G.blue : G.textSec }}>{l}</button>; })}</div></div>;
const L = (es) => es;
const btFields = <>
{heading(T("Identificación"))}
<div><label style={lbl}>{T("Fecha")}{star}</label><input type="date" value={f.date} onChange={setWhen("date")} style={{...inp,...bad("date")}}/></div>
<div><label style={lbl}>{T("Hora")}</label><input type="time" value={f.hora} onChange={setWhen("hora")} style={inp}/></div>
<div><label style={lbl}>{T("Activo")}{star}</label><input value={f.pair} onChange={e=>setF(p=>({...p,pair:e.target.value.toUpperCase()}))} placeholder="EUR/USD, XAU..." style={{...inp,...bad("pair")}}/></div>
<div><label style={lbl}>{T("Sesión")}</label><select value={f.sesion} onChange={e=>{const v=e.target.value;setF(p=>({...p,sesion:v,sesionManual:true}));}} style={inp}>{[...new Set([...BT_SESIONES, f.sesion])].map(s=><option key={s}>{s}</option>)}</select></div>
{dirField}
{heading(T("Resultado"))}
{numField("capital", T("Capital arriesgado ($)"), "100", true)}
{numField("rr", T("Resultado (R)"), "2.5 o -1")}
<div><label style={lbl}>{T("P&L ($)")}</label><input value={pnlCalc === null ? "—" : pnlCalc.toFixed(2)} readOnly disabled style={{ ...inp, opacity:0.7 }}/></div>
{numField("mfe", "MFE (R)", "3")}
{numField("mae", "MAE (R)", "-0.5")}
{heading("Trade journey")}
{numField("entry_price", L("Precio de entrada"), "1.09120")}
{numField("exit_price", L("Precio de salida"), "1.09440")}
<div><label style={lbl}>{L("Hora de salida")}</label><input type="time" value={f.exit_time || ""} onChange={set("exit_time")} disabled={noEntry} style={inp}/></div>
{[["sl","Modificaciones del SL","+ Modificación del SL"],["partial","Salidas parciales","+ Salida parcial"]].map(([type, title, add]) => <div key={type} style={{ gridColumn:"1 / -1" }}>
  {(f.journey || []).some(e => e.type === type) && <label style={lbl}>{title}</label>}
  {(f.journey || []).filter(e => e.type === type).map(e => { const upd = (k, v) => setF(p => ({ ...p, journey:p.journey.map(x => x.id === e.id ? { ...x, [k]:v } : x) }));
    return <div key={e.id} style={{ display:"flex", gap:6, marginBottom:6, alignItems:"center" }}>
      <input type="time" aria-label="Hora" value={e.time || ""} onChange={ev => upd("time", ev.target.value)} style={{ ...inp, flex:"1 1 0" }}/>
      <input aria-label={type === "sl" ? "Nuevo SL" : "Precio"} placeholder={type === "sl" ? "Nuevo SL" : "Precio"} value={e.price ?? ""} onChange={ev => upd("price", ev.target.value)} style={{ ...inp, flex:"1 1 0" }}/>
      {type === "partial" && <input aria-label="% cerrado" placeholder="% cerrado" value={e.pct ?? ""} onChange={ev => upd("pct", ev.target.value)} style={{ ...inp, flex:"1 1 0" }}/>}
      <button type="button" aria-label="Eliminar evento" onClick={() => setF(p => ({ ...p, journey:p.journey.filter(x => x.id !== e.id) }))} style={{ background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:14 }}>✕</button>
    </div>; })}
  {!noEntry && <button type="button" onClick={() => setF(p => ({ ...p, journey:[...(p.journey || []), { id:`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, time:"", price:"", pct:"" }] }))} style={{ background:"none", border:"none", color:G.blue, cursor:"pointer", fontSize:11, padding:"2px 0" }}>{add}</button>}
</div>)}
{heading(T("Setup y ejecución"))}
<div><label style={lbl}>{T("Setup")}</label><select value={f.setup} onChange={set("setup")} style={inp}>{SETUPS.map(s=><option key={s}>{s}</option>)}</select></div>
<div><label style={lbl}>{T("Modelo de ejecución")}{star}</label><input value={f.modelo} onChange={set("modelo")} style={{...inp,...bad("modelo")}}/></div>
{btValidezField}
{confField}
{ejecField}
</>;
return (
    <div className="fade-up" style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:20, marginBottom:18 }}>
      {(dr.restored || dr.pending) && <div role="status" style={{ background:G.yellowDim, color:G.yellow, borderRadius:10, padding:"10px 14px", fontSize:11, marginBottom:12, display:"flex", flexWrap:"wrap", gap:10, alignItems:"center" }}>
        <span style={{ flex:"1 1 220px" }}>{dr.pending ? T("Hay un borrador, pero este registro cambió después de guardarlo.") : T("Borrador sin guardar recuperado.")}</span>
        {dr.pending && <button onClick={dr.keep} style={{ background:"none", border:"none", color:G.yellow, cursor:"pointer", fontSize:11, textDecoration:"underline" }}>{T("Restaurar borrador")}</button>}
        <button onClick={async () => { if (await confirmAction({ message:T("¿Descartar el borrador?"), confirmLabel:T("Descartar") })) dr.discard(); }} style={{ background:"none", border:"none", color:G.yellow, cursor:"pointer", fontSize:11, textDecoration:"underline" }}>{T("Descartar borrador")}</button>
      </div>}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(138px,1fr))", gap:10 }}>
{backtest ? btFields : <>
        <div><label style={lbl}>{T("Fecha")}</label><input type="date" value={f.date} onChange={set("date")} style={inp}/></div>
        <div><label style={lbl}>{T("Hora")}</label><input type="time" value={f.hora} onChange={set("hora")} style={inp}/></div>
        <div><label style={lbl}>{T("Activo")}</label><input value={f.pair} onChange={e=>setF(p=>({...p,pair:e.target.value.toUpperCase()}))} placeholder="EUR/USD, XAU..." style={inp}/></div>
        <div><label style={lbl}>{T("Sesión")}</label><select value={f.sesion} onChange={set("sesion")} style={inp}>{SESIONES.map(s=><option key={s}>{s}</option>)}</select></div>
        <div><label style={lbl}>{T("Capital ($)")}</label><input value={f.capital} onChange={set("capital")} placeholder="100" style={inp}/></div>
        <div><label style={lbl}>{T("R:R Obtenido")}</label><input value={f.rr} onChange={set("rr")} placeholder="2.5 o -1" style={inp} disabled={f.ejecutado==="no_entry"}/></div>
        <div><label style={lbl}>{T("Setup")}</label><select value={f.setup} onChange={set("setup")} style={inp}>{SETUPS.map(s=><option key={s}>{s}</option>)}</select></div>
        {backtest && <div><label style={lbl}>Modelo de ejecución</label><input value={f.modelo} onChange={set("modelo")} style={inp}/></div>}
{validezField}
{confField}
        {backtest ? <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lbl}>{T("Ejecutado")}</label><div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:12,paddingTop:6}}><label style={{display:"flex",alignItems:"center",gap:8,fontSize:11,color:f.ejecutado==="yes"?G.accent:G.textSec}}><input type="checkbox" checked={f.ejecutado==="yes"} onChange={()=>setF(p=>({...p,ejecutado:p.ejecutado==="yes"?"no":"yes"}))}/>{f.ejecutado==="no"?T("No"):T("Sí")}</label><label style={{display:"flex",alignItems:"center",gap:8,fontSize:11,color:f.ejecutado==="no_entry"?G.textPrimary:G.textSec}}><input type="checkbox" checked={f.ejecutado==="no_entry"} onChange={()=>setF(p=>({...p,ejecutado:p.ejecutado==="no_entry"?null:"no_entry",rr:p.ejecutado==="no_entry"?p.rr:""}))}/>No entry</label></div></div>
        : <div style={{display:"flex",flexDirection:"column",gap:4}}><label style={lbl}>{T("Ejecutado")}</label><div style={{display:"flex",alignItems:"center",gap:8,paddingTop:6}}><input type="checkbox" checked={f.ejecutado} onChange={e=>setF(p=>({...p,ejecutado:e.target.checked}))}/><span style={{fontSize:11,color:f.ejecutado?G.accent:G.textSec}}>{f.ejecutado?T("Sí"):T("No")}</span></div></div>}
{dirField}
        {!backtest && <div><label style={lbl}>{T("Mental State")}</label><select value={f.estado_mental} onChange={set("estado_mental")} style={inp}><option value="">{T("— Sin etiquetar —")}</option><optgroup label={T("▲ Positivo")}>{MENTAL_STATES.filter(m=>m.polarity==="positive").map(m=><option key={m.value} value={m.value}>{m.value}</option>)}</optgroup><optgroup label={T("▼ Negativo")}>{MENTAL_STATES.filter(m=>m.polarity==="negative").map(m=><option key={m.value} value={m.value}>{m.value}</option>)}</optgroup></select></div>}
        {!backtest && <div style={{gridColumn:"span 2"}}><label style={lbl}>{T("Link TradingView")}</label><input value={f.link} onChange={set("link")} placeholder="https://www.tradingview.com/..." style={inp}/></div>}
      </>}
</div>
      <div style={{ display:"flex", gap:10, marginTop:14 }}>
      {(reqMsg || formError) && <div role="alert" style={{ color:G.red, fontSize:11, marginTop:10 }}>{reqMsg || formError}</div>}
        <button onClick={submit} disabled={saving} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>{(backtest?initial?.id:initial)?T("Actualizar"):T("Guardar")}</button>
        <button onClick={cancel} style={{ background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:7, padding:"10px 16px", cursor:"pointer", fontSize:11 }}>{T("Cancelar")}</button>
      </div>
    </div>
  );
}

function EconomicCalendar() {
  const PROXY = "https://api.allorigins.win/get?url=";
  const FF_URL = (week) =>
    `${PROXY}${encodeURIComponent(`https://nfs.faireconomy.media/ff_calendar_${week}.xml`)}`;

  const DIAS_EN  = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const MESES_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  // ── Timezone selector (stored in localStorage) ──────────────────────────
  const TZ_KEY = "doersx_calendar_tz";

  const TZ_OPTIONS = [
    // Americas
    { label:"Nueva York (ET)",     tz:"America/New_York",      region:"🌎 Américas" },
    { label:"Chicago (CT)",         tz:"America/Chicago",       region:"🌎 Américas" },
    { label:"Denver (MT)",          tz:"America/Denver",        region:"🌎 Américas" },
    { label:"Los Ángeles (PT)",     tz:"America/Los_Angeles",   region:"🌎 Américas" },
    { label:"Bogotá / Lima (COT)",  tz:"America/Bogota",        region:"🌎 Américas" },
    { label:"Caracas (VET)",        tz:"America/Caracas",       region:"🌎 Américas" },
    { label:"Santiago (CLT)",       tz:"America/Santiago",      region:"🌎 Américas" },
    { label:"Buenos Aires (ART)",   tz:"America/Argentina/Buenos_Aires", region:"🌎 Américas" },
    { label:"São Paulo (BRT)",      tz:"America/Sao_Paulo",     region:"🌎 Américas" },
    { label:"Ciudad de México (CST)",tz:"America/Mexico_City",  region:"🌎 Américas" },
    { label:"Toronto (ET)",         tz:"America/Toronto",       region:"🌎 Américas" },
    { label:"Vancouver (PT)",       tz:"America/Vancouver",     region:"🌎 Américas" },
    // Europa
    { label:"Londres (GMT/BST)",    tz:"Europe/London",         region:"🌍 Europa" },
    { label:"Madrid / París (CET)", tz:"Europe/Madrid",         region:"🌍 Europa" },
    { label:"Berlín / Ámsterdam",   tz:"Europe/Berlin",         region:"🌍 Europa" },
    { label:"Moscú (MSK)",          tz:"Europe/Moscow",         region:"🌍 Europa" },
    { label:"Helsinki (EET)",       tz:"Europe/Helsinki",       region:"🌍 Europa" },
    { label:"Atenas / Bucarest",    tz:"Europe/Athens",         region:"🌍 Europa" },
    { label:"Zúrich (CET)",         tz:"Europe/Zurich",         region:"🌍 Europa" },
    { label:"Estambul (TRT)",       tz:"Europe/Istanbul",       region:"🌍 Europa" },
    // Asia / Oceanía
    { label:"Dubai (GST)",          tz:"Asia/Dubai",            region:"🌏 Asia/Oceanía" },
    { label:"Bombay / Delhi (IST)", tz:"Asia/Kolkata",          region:"🌏 Asia/Oceanía" },
    { label:"Bangkok (ICT)",        tz:"Asia/Bangkok",          region:"🌏 Asia/Oceanía" },
    { label:"Singapur / KL (SGT)", tz:"Asia/Singapore",        region:"🌏 Asia/Oceanía" },
    { label:"Tokio (JST)",          tz:"Asia/Tokyo",            region:"🌏 Asia/Oceanía" },
    { label:"Seúl (KST)",           tz:"Asia/Seoul",            region:"🌏 Asia/Oceanía" },
    { label:"Sídney (AEDT)",        tz:"Australia/Sydney",      region:"🌏 Asia/Oceanía" },
    { label:"Auckland (NZST)",      tz:"Pacific/Auckland",      region:"🌏 Asia/Oceanía" },
    // África
    { label:"Lagos / Accra (WAT)",  tz:"Africa/Lagos",          region:"🌍 África" },
    { label:"Cairo (EET)",          tz:"Africa/Cairo",          region:"🌍 África" },
    { label:"Johannesburgo (SAST)", tz:"Africa/Johannesburg",   region:"🌍 África" },
  ];

  const [selectedTZ,  setSelectedTZ]  = useState(() => localStorage.getItem(TZ_KEY) || "America/New_York");
  const [showTZPicker, setShowTZPicker] = useState(false);
  useOverlay(showTZPicker, () => setShowTZPicker(false));

  const saveTZ = (tz) => {
    setSelectedTZ(tz);
    localStorage.setItem(TZ_KEY, tz);
    setShowTZPicker(false);
  };

  const selectedTZLabel = TZ_OPTIONS.find(o => o.tz === selectedTZ)?.label ?? selectedTZ;

  // ── ET → Selected TZ time difference ─────────────────────────────────────
  // All ForexFactory times are in Eastern Time (America/New_York).
  // We compute the offset between ET and the user's selected TZ using UTC as intermediary.
  // Method: take a fixed reference Date, read hours in ET and in selectedTZ via Intl,
  // compute the difference in minutes.
  const etToLocalDiffMin = useMemo(() => {
    const ref = new Date(); // any point in time works; just need current DST state

    const getTZMinutes = (tz) => {
      try {
        const f = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          year:"numeric", month:"2-digit", day:"2-digit",
          hour:"2-digit", minute:"2-digit", second:"2-digit",
          hour12: false,
        });
        const parts = f.formatToParts(ref);
        const get = (type) => parseInt(parts.find(p => p.type === type)?.value ?? "0");
        let h = get("hour"); if (h === 24) h = 0;
        return h * 60 + get("minute");
      } catch { return 0; }
    };

    const etMin    = getTZMinutes("America/New_York");
    const localMin = getTZMinutes(selectedTZ);

    let diff = localMin - etMin;
    if (diff >  720) diff -= 1440;
    if (diff < -720) diff += 1440;
    return diff; // minutes to ADD to ET time → selected TZ time
  }, [selectedTZ]);

  // Convert "8:30am" / "8:30pm" (ET, 12h) → "HH:MM" in user's local time
  const etTimeToMinutes = (timeStr) => {
    if (!timeStr || timeStr === "All Day" || timeStr === "") return null;
    const m = timeStr.match(/^(\d{1,2}):(\d{2})(am|pm)$/i);
    if (!m) return null;
    let h = parseInt(m[1]);
    const min = parseInt(m[2]);
    const ampm = m[3].toLowerCase();
    if (ampm === "pm" && h !== 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    return h * 60 + min;
  };

  const convertTime = useCallback((timeStr) => {
    const etMin = etTimeToMinutes(timeStr);
    if (etMin === null) return timeStr;
    let localMin = etMin + etToLocalDiffMin;
    localMin = ((localMin % 1440) + 1440) % 1440; // normalize to 0–1439
    const lh = Math.floor(localMin / 60);
    const lm = localMin % 60;
    return `${String(lh).padStart(2,"0")}:${String(lm).padStart(2,"0")}`;
  }, [etToLocalDiffMin]);

  const dateShiftDays = useCallback((timeStr) => {
    const etMin = etTimeToMinutes(timeStr);
    if (etMin === null) return 0;
    const localMin = etMin + etToLocalDiffMin;
    if (localMin < 0) return -1;
    if (localMin >= 1440) return 1;
    return 0;
  }, [etToLocalDiffMin]);

  const todayLocal = useMemo(() => {
    const d = new Date();
    return { y:d.getFullYear(), m:d.getMonth(), d:d.getDate() };
  }, []);

  const [dayOffset, setDayOffset] = useState(0);
  const targetDate = useMemo(() => {
    const base = new Date(todayLocal.y, todayLocal.m, todayLocal.d);
    base.setDate(base.getDate() + dayOffset);
    return { y:base.getFullYear(), m:base.getMonth(), d:base.getDate(), dow:base.getDay() };
  }, [todayLocal, dayOffset]);

  const [allItems, setAllItems] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [lastUpd,  setLastUpd]  = useState(null);
  const fetchingRef = useRef(false);

  function parseXML(text) {
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(text, "text/xml");
      return Array.from(xml.querySelectorAll("event")).map(ev => ({
        dateStr:  ev.querySelector("date")?.textContent?.trim()     ?? "",
        time:     ev.querySelector("time")?.textContent?.trim()     ?? "All Day",
        currency: ev.querySelector("country")?.textContent?.trim()  ?? "",
        title:    ev.querySelector("title")?.textContent?.trim()    ?? "",
        impact:   ev.querySelector("impact")?.textContent?.trim()   ?? "",
        forecast: ev.querySelector("forecast")?.textContent?.trim() ?? "—",
        previous: ev.querySelector("previous")?.textContent?.trim() ?? "—",
        actual:   ev.querySelector("actual")?.textContent?.trim()   ?? "",
      }));
    } catch { return []; }
  }

  const fetchAll = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const [r1, r2] = await Promise.allSettled([
        fetch(FF_URL("thisweek")).then(r => r.json()),
        fetch(FF_URL("nextweek")).then(r => r.json()),
      ]);
      let items = [];
      if (r1.status === "fulfilled" && r1.value?.contents)
        items = [...items, ...parseXML(r1.value.contents)];
      if (r2.status === "fulfilled" && r2.value?.contents)
        items = [...items, ...parseXML(r2.value.contents)];
      if (!items.length) throw new Error("Sin datos del calendario");
      setAllItems(items);
      setLastUpd(new Date().toLocaleTimeString("es-ES", { hour:"2-digit", minute:"2-digit" }));
    } catch (e) {
      setError("No se pudo cargar el calendario. Verifica tu conexión.");
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, []); // eslint-disable-line

  useEffect(() => { fetchAll(); }, []); // eslint-disable-line
  useEffect(() => {
    const id = setInterval(fetchAll, 5 * 60_000);
    return () => clearInterval(id);
  }, [fetchAll]);

  // Filter events for targetDate, accounting for timezone day shifts
  const events = useMemo(() => {
    if (!allItems) return [];
    return allItems.filter(ev => {
      const parts = ev.dateStr.split("-");
      if (parts.length < 3) return false;
      const [mo, dy, yr] = parts.map(Number);
      if (ev.impact !== "High") return false;
      // Date in ET as stored in XML
      const evDate = new Date(yr, mo - 1, dy);
      // Shift by day crossing due to timezone conversion
      const shift = dateShiftDays(ev.time);
      evDate.setDate(evDate.getDate() + shift);
      return evDate.getFullYear() === targetDate.y
          && evDate.getMonth()    === targetDate.m
          && evDate.getDate()     === targetDate.d;
    }).map(ev => ({ ...ev, localTime: convertTime(ev.time) }))
      .sort((a, b) => {
        if (a.localTime === "All Day") return -1;
        if (b.localTime === "All Day") return 1;
        return a.localTime.localeCompare(b.localTime);
      });
  }, [allItems, targetDate, convertTime, dateShiftDays]);

  // ── Bank Holidays — All Forex currencies ────────────────────────────────
  // USD 🇺🇸 · EUR 🇪🇺 · GBP 🇬🇧 · JPY 🇯🇵 · CHF 🇨🇭 · CAD 🇨🇦 · AUD 🇦🇺 · NZD 🇳🇿
  const BANK_HOLIDAYS = useMemo(() => {
    const y = targetDate.y;

    const nthDay = (yr, mo, dow, n) => {
      const d = new Date(yr, mo - 1, 1); let cnt = 0;
      while (d.getMonth() === mo - 1) {
        if (d.getDay() === dow) { cnt++; if (cnt === n) return d.getDate(); }
        d.setDate(d.getDate() + 1);
      }
      return null;
    };
    const lastDay = (yr, mo, dow) => {
      const d = new Date(yr, mo, 0);
      while (d.getDay() !== dow) d.setDate(d.getDate() - 1);
      return d.getDate();
    };
    const easter = (yr) => {
      const a=yr%19,b=Math.floor(yr/100),c=yr%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dy=(h+l-7*m+114)%31+1;
      return { m: mo, d: dy };
    };
    const addDays = (m, d, n) => { const dt = new Date(y, m-1, d); dt.setDate(dt.getDate()+n); return { m: dt.getMonth()+1, d: dt.getDate() }; };
    const e  = easter(y);
    const gf = addDays(e.m, e.d, -2); // Good Friday
    const em = addDays(e.m, e.d,  1); // Easter Monday
    const hf = addDays(e.m, e.d, 39); // Ascension Day (EUR/CHF)
    const wm = addDays(e.m, e.d, 49); // Whit Monday (EUR/CHF)

    // NZD: Waitangi (Feb 6), ANZAC (Apr 25), Queen's Birthday (1st Mon Jun), Labour (4th Mon Oct)
    // AUD: Australia Day (Jan 26), ANZAC (Apr 25), Queen's Birthday (2nd Mon Jun)
    // CAD: Victoria Day (Mon before May 25), Canada Day (Jul 1), Civic (1st Mon Aug), Labour (1st Mon Sep), Thanksgiving (2nd Mon Oct), Remembrance (Nov 11)
    // JPY: Coming-of-Age (2nd Mon Jan), National Foundation (Feb 11), Vernal Equinox (~Mar 20), Showa Day (Apr 29), Constitution (May 3), Greenery (May 4), Children's (May 5), Marine Day (3rd Mon Jul), Mountain Day (Aug 11), Respect for Aged (3rd Mon Sep), Sports Day (2nd Mon Oct), Culture Day (Nov 3), Labour Thanksgiving (Nov 23), Emperor's Birthday (Feb 23)
    // CHF: Berchtold (Jan 2), National Day (Aug 1)

    // Victoria Day: Monday on or before May 25
    const victoriaDay = (() => {
      for (let d = 25; d >= 19; d--) { if (new Date(y, 4, d).getDay() === 1) return d; } return null;
    })();

    const holidays = [
      // ── USD (US) ──────────────────────────────────────────────────────────
      { m:1,  d:1,                    label:"New Year's Day",             currencies:["USD","EUR","GBP","JPY","CHF","CAD","AUD","NZD"] },
      { m:1,  d:nthDay(y,1,1,3),     label:"MLK Day",                    currencies:["USD"] },
      { m:2,  d:nthDay(y,2,1,3),     label:"Presidents' Day",            currencies:["USD"] },
      { m:gf.m,d:gf.d,               label:"Good Friday",                currencies:["USD","EUR","GBP","CHF","AUD","NZD"] },
      { m:em.m,d:em.d,               label:"Easter Monday",              currencies:["EUR","GBP","CHF","AUD","NZD"] },
      { m:5,  d:nthDay(y,5,1,4)??lastDay(y,5,1), label:"Memorial Day",   currencies:["USD"] },
      { m:7,  d:4,                    label:"Independence Day",           currencies:["USD"] },
      { m:9,  d:nthDay(y,9,1,1),     label:"Labor Day (US)",             currencies:["USD"] },
      { m:11, d:nthDay(y,11,4,4),    label:"Thanksgiving (US)",          currencies:["USD"] },
      { m:11, d:nthDay(y,11,4,4)+1,  label:"Black Friday (US half-day)", currencies:["USD"] },
      { m:12, d:25,                   label:"Christmas Day",              currencies:["USD","EUR","GBP","JPY","CHF","CAD","AUD","NZD"] },
      { m:12, d:26,                   label:"Boxing Day",                 currencies:["GBP","CAD","AUD","NZD"] },

      // ── EUR (Eurozone) ────────────────────────────────────────────────────
      { m:5,  d:1,                    label:"Labour Day / May Day",       currencies:["EUR","CHF"] },
      { m:hf.m,d:hf.d,               label:"Ascension Day",              currencies:["EUR","CHF"] },
      { m:wm.m,d:wm.d,               label:"Whit Monday",                currencies:["EUR","CHF"] },
      { m:8,  d:15,                   label:"Assumption of Mary",         currencies:["EUR"] },
      { m:11, d:1,                    label:"All Saints' Day",            currencies:["EUR"] },
      { m:12, d:8,                    label:"Immaculate Conception",      currencies:["EUR"] },

      // ── GBP (UK) ──────────────────────────────────────────────────────────
      { m:5,  d:nthDay(y,5,1,1),     label:"UK Early May Bank Holiday",  currencies:["GBP"] },
      { m:5,  d:lastDay(y,5,1),      label:"UK Spring Bank Holiday",     currencies:["GBP"] },
      { m:8,  d:lastDay(y,8,1),      label:"UK Summer Bank Holiday",     currencies:["GBP"] },

      // ── JPY (Japan) ───────────────────────────────────────────────────────
      { m:1,  d:nthDay(y,1,1,2),     label:"Coming-of-Age Day",          currencies:["JPY"] },
      { m:2,  d:11,                   label:"National Foundation Day",    currencies:["JPY"] },
      { m:2,  d:23,                   label:"Emperor's Birthday",         currencies:["JPY"] },
      { m:3,  d:20,                   label:"Vernal Equinox Day",         currencies:["JPY"] },
      { m:4,  d:29,                   label:"Showa Day",                  currencies:["JPY"] },
      { m:5,  d:3,                    label:"Constitution Memorial Day",  currencies:["JPY"] },
      { m:5,  d:4,                    label:"Greenery Day",               currencies:["JPY"] },
      { m:5,  d:5,                    label:"Children's Day",             currencies:["JPY"] },
      { m:7,  d:nthDay(y,7,1,3),     label:"Marine Day",                 currencies:["JPY"] },
      { m:8,  d:11,                   label:"Mountain Day",               currencies:["JPY"] },
      { m:9,  d:nthDay(y,9,1,3),     label:"Respect for Aged Day",       currencies:["JPY"] },
      { m:10, d:nthDay(y,10,1,2),    label:"Sports Day",                 currencies:["JPY"] },
      { m:11, d:3,                    label:"Culture Day",                currencies:["JPY"] },
      { m:11, d:23,                   label:"Labour Thanksgiving Day",    currencies:["JPY"] },

      // ── CHF (Switzerland) ─────────────────────────────────────────────────
      { m:1,  d:2,                    label:"Berchtoldstag",              currencies:["CHF"] },
      { m:8,  d:1,                    label:"Swiss National Day",         currencies:["CHF"] },
      { m:12, d:26,                   label:"St. Stephen's Day",          currencies:["CHF"] },

      // ── CAD (Canada) ──────────────────────────────────────────────────────
      { m:1,  d:2,                    label:"New Year's (observed)",      currencies:["CAD"] },
      { m:gf.m,d:gf.d,               label:"Good Friday",                currencies:["CAD"] },
      { m:5,  d:victoriaDay,          label:"Victoria Day",               currencies:["CAD"] },
      { m:7,  d:1,                    label:"Canada Day",                 currencies:["CAD"] },
      { m:8,  d:nthDay(y,8,1,1),     label:"Civic Holiday",              currencies:["CAD"] },
      { m:9,  d:nthDay(y,9,1,1),     label:"Labour Day (CA)",            currencies:["CAD"] },
      { m:10, d:nthDay(y,10,1,2),    label:"Thanksgiving (CA)",          currencies:["CAD"] },
      { m:11, d:11,                   label:"Remembrance Day",            currencies:["CAD"] },

      // ── AUD (Australia) ───────────────────────────────────────────────────
      { m:1,  d:26,                   label:"Australia Day",              currencies:["AUD"] },
      { m:4,  d:25,                   label:"ANZAC Day",                  currencies:["AUD","NZD"] },
      { m:6,  d:nthDay(y,6,1,2),     label:"King's Birthday (AU)",       currencies:["AUD"] },
      { m:8,  d:nthDay(y,8,1,1),     label:"Bank Holiday (NSW)",         currencies:["AUD"] },

      // ── NZD (New Zealand) ─────────────────────────────────────────────────
      { m:2,  d:6,                    label:"Waitangi Day",               currencies:["NZD"] },
      { m:6,  d:nthDay(y,6,1,1),     label:"King's Birthday (NZ)",       currencies:["NZD"] },
      { m:10, d:lastDay(y,10,1),     label:"Labour Day (NZ)",            currencies:["NZD"] },
    ].filter(h => h.d !== null && h.d !== undefined);

    // Merge same day entries and combine currencies
    const byKey = {};
    holidays.forEach(h => {
      const k = `${h.m}-${h.d}-${h.label}`;
      if (!byKey[k]) byKey[k] = { ...h, currencies: [...h.currencies] };
      else h.currencies.forEach(c => { if (!byKey[k].currencies.includes(c)) byKey[k].currencies.push(c); });
    });
    return Object.values(byKey);
  }, [targetDate.y]);

  const todayHolidays = useMemo(() => {
    return BANK_HOLIDAYS.filter(h => h.m === targetDate.m + 1 && h.d === targetDate.d);
  }, [BANK_HOLIDAYS, targetDate]);

  // Currency flag map
  const CURR_FLAG = { USD:"🇺🇸", EUR:"🇪🇺", GBP:"🇬🇧", JPY:"🇯🇵", CHF:"🇨🇭", CAD:"🇨🇦", AUD:"🇦🇺", NZD:"🇳🇿" };

  const isToday   = dayOffset === 0;
  const dateLabel = `${DIAS_EN[targetDate.dow]}, ${MESES_EN[targetDate.m]} ${targetDate.d}, ${targetDate.y}`;
  const impactDot = <span style={{ display:"inline-block", width:7, height:7, borderRadius:"50%", background:"#e03030", boxShadow:"0 0 5px #e0303099", flexShrink:0 }}/>;

  const navBtn = (onClick, label) => (
    <button onClick={onClick} style={{ background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:6, width:28, height:28, cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center" }}>
      {label}
    </button>
  );

  // Group TZ options by region for the picker
  const tzRegions = useMemo(() => {
    const map = {};
    TZ_OPTIONS.forEach(o => {
      if (!map[o.region]) map[o.region] = [];
      map[o.region].push(o);
    });
    return map;
  }, []); // eslint-disable-line

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginTop:12, position:"relative" }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
          <span style={{ fontSize:9, color:G.textSec, letterSpacing:"0.14em", textTransform:"uppercase", fontFamily:G.fontDisplay }}>Noticias de Alto Impacto</span>
          {/* TZ selector button */}
          <button
            onClick={() => setShowTZPicker(p => !p)}
            style={{ fontSize:9, background:`rgba(79,142,245,0.10)`, color:G.blue, border:`1px solid rgba(79,142,245,0.35)`, borderRadius:4, padding:"2px 8px", cursor:"pointer", fontFamily:G.fontMono, display:"flex", alignItems:"center", gap:4 }}
          >
            🕐 {selectedTZLabel}
          </button>
          {!isToday && (
            <button onClick={() => setDayOffset(0)} style={{ fontSize:9, background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:4, padding:"2px 8px", cursor:"pointer" }}>Hoy</button>
          )}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          {lastUpd && <span style={{ fontSize:9, color:G.textMuted }}>act. {lastUpd}</span>}
          <button onClick={fetchAll} disabled={loading} style={{ background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:5, width:22, height:22, cursor:"pointer", fontSize:11, display:"flex", alignItems:"center", justifyContent:"center" }}>↻</button>
        </div>
      </div>

      {/* TZ Picker Dropdown */}
      {showTZPicker && (
        <div style={{ position:"absolute", top:52, left:0, right:0, zIndex:200, background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, boxShadow:"0 8px 32px rgba(0,0,0,0.4)", maxHeight:320, overflowY:"auto", margin:"0 0px" }}>
          <div style={{ padding:"10px 14px 6px", borderBottom:`1px solid ${G.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontSize:10, color:G.textSec, letterSpacing:"0.12em", textTransform:"uppercase" }}>Seleccionar zona horaria</span>
            <button onClick={() => setShowTZPicker(false)} style={{ background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:16, lineHeight:1 }}>×</button>
          </div>
          {Object.entries(tzRegions).map(([region, opts]) => (
            <div key={region}>
              <div style={{ padding:"8px 14px 4px", fontSize:9, color:G.textMuted, letterSpacing:"0.12em", textTransform:"uppercase" }}>{region}</div>
              {opts.map(o => (
                <button
                  key={o.tz}
                  onClick={() => saveTZ(o.tz)}
                  style={{ display:"block", width:"100%", textAlign:"left", padding:"9px 14px", background: o.tz === selectedTZ ? `rgba(79,142,245,0.12)` : "transparent", border:"none", borderBottom:`1px solid ${G.border}`, color: o.tz === selectedTZ ? G.blue : G.textSec, fontSize:12, cursor:"pointer", fontFamily:G.fontUI, fontWeight: o.tz === selectedTZ ? 600 : 400 }}
                >
                  {o.label}
                  {o.tz === selectedTZ && <span style={{ float:"right", color:G.blue }}>✓</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Day nav */}
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10, paddingBottom:10, borderBottom:`1px solid ${G.border}` }}>
        {navBtn(() => setDayOffset(o => o - 1), "‹")}
        <div style={{ flex:1, textAlign:"center" }}>
          <span style={{ fontSize:12, fontWeight:500, color:isToday ? G.blue : G.textPrimary }}>{dateLabel}</span>
        </div>
        {navBtn(() => setDayOffset(o => o + 1), "›")}
      </div>

      {/* Bank Holidays */}
      {todayHolidays.length > 0 && (
        <div style={{ marginBottom:10, display:"flex", flexDirection:"column", gap:5 }}>
          {todayHolidays.map((h, i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:8, background:"rgba(79,142,245,0.08)", border:"1px solid rgba(79,142,245,0.25)", borderRadius:7, padding:"7px 12px" }}>
              <span style={{ fontSize:12 }}>🏦</span>
              <div style={{ flex:1 }}>
                <span style={{ fontSize:11, fontWeight:500, color:G.blue }}>{h.label}</span>
              </div>
              <div style={{ display:"flex", gap:3, flexWrap:"wrap", justifyContent:"flex-end" }}>
                {h.currencies.map(c => (
                  <span key={c} style={{ fontSize:9, background:"rgba(79,142,245,0.12)", color:G.blue, border:"1px solid rgba(79,142,245,0.28)", borderRadius:4, padding:"1px 5px", fontFamily:G.fontMono, fontWeight:500 }}>
                    {CURR_FLAG[c]} {c}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* States */}
      {loading && (
        <div style={{ display:"flex", alignItems:"center", gap:8, color:G.textSec, fontSize:11, padding:"12px 0" }}>
          <span style={{ display:"inline-block", animation:"spin 1s linear infinite", fontSize:14 }}>⟳</span>
          Cargando noticias…
        </div>
      )}
      {error && !loading && (
        <div style={{ color:G.red, fontSize:11, padding:"12px 0", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          {error}
          <button onClick={fetchAll} style={{ background:"none", border:`1px solid ${G.red}66`, color:G.red, borderRadius:5, padding:"3px 10px", cursor:"pointer", fontSize:10 }}>Reintentar</button>
        </div>
      )}
      {!loading && !error && events.length === 0 && (
        <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding: todayHolidays.length > 0 ? "8px 0" : "18px 0" }}>Sin noticias de alto impacto este día ✓</div>
      )}

      {/* Events table */}
      {!loading && !error && events.length > 0 && (
        <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
          <div style={{ display:"grid", gridTemplateColumns:"60px 52px 1fr 72px 72px 64px", paddingBottom:6, marginBottom:2, borderBottom:`1px solid ${G.border}` }}>
            {["Hora","Par","Evento","Forecast","Anterior","Actual"].map(h => (
              <div key={h} style={{ fontSize:8, color:G.textMuted, letterSpacing:"0.10em", textTransform:"uppercase", padding:"0 6px" }}>{h}</div>
            ))}
          </div>
          {events.map((ev, i) => {
            const hasActual = ev.actual && ev.actual !== "" && ev.actual !== "—";
            return (
              <div key={i} style={{ display:"grid", gridTemplateColumns:"60px 52px 1fr 72px 72px 64px", padding:"9px 0", borderBottom:i < events.length - 1 ? `1px solid ${G.border}` : "none", alignItems:"center" }}>
                <div style={{ padding:"0 6px", fontSize:10, color:G.textSec, fontFamily:G.fontMono }}>{ev.localTime}</div>
                <div style={{ padding:"0 6px" }}>
                  <span style={{ fontSize:10, fontWeight:500, background:"rgba(224,48,48,0.12)", color:"#e06060", border:"1px solid rgba(224,48,48,0.25)", borderRadius:4, padding:"1px 6px" }}>{ev.currency}</span>
                </div>
                <div style={{ padding:"0 6px", display:"flex", alignItems:"center", gap:6 }}>
                  {impactDot}
                  <span style={{ fontSize:11, fontWeight:500, color:G.textPrimary, lineHeight:1.3 }}>{ev.title}</span>
                </div>
                <div style={{ padding:"0 6px", fontSize:10, color:G.textSec, textAlign:"right" }}>{ev.forecast || "—"}</div>
                <div style={{ padding:"0 6px", fontSize:10, color:G.textSec, textAlign:"right" }}>{ev.previous || "—"}</div>
                <div style={{ padding:"0 6px", fontSize:10, fontWeight:500, textAlign:"right", color:hasActual ? G.accent : G.textMuted }}>{hasActual ? ev.actual : "—"}</div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop:10, paddingTop:8, borderTop:`1px solid ${G.border}`, fontSize:9, color:G.textMuted, display:"flex", justifyContent:"space-between" }}>
        <span>ForexFactory · alto impacto · hora local · feriados USD/EUR/GBP/JPY/CHF/CAD/AUD/NZD</span>
        <span>Auto-refresh 5 min</span>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────
// ─── DATA EXPORT / IMPORT ────────────────────────────────────────────────────

const BACKUP_VERSION = "2.0";   // 2.0: validez en estrellas (1.0 la guardaba en puntos)
const TRADE_FIELDS = ["id","date","hora","pair","sesion","mercado","setup","validez","confluencias","ejecutado","capital","rr","pnl","estado_mental","link","notas"];

// Some fields may come from Supabase with different column names — resolve the actual value
function resolveField(t, field) {
  if (field === "hora")         return t.hora ?? t.time ?? t.hour ?? "";
  if (field === "estado_mental")return t.estado_mental ?? t.mental ?? t.mental_state ?? t.estado ?? "";
  if (field === "confluencias") return Array.isArray(t.confluencias) ? t.confluencias.join("|") : (t.confluencias ?? "");
  if (field === "ejecutado")    return t.ejecutado ?? t.executed ?? false;
  return t[field] ?? "";
}

function exportJSON(trades) {
  const payload = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    app: "DoersX Trading Journal",
    trades: trades.map(t => ({
      ...t,
      hora:          resolveField(t, "hora"),
      estado_mental: resolveField(t, "estado_mental"),
      confluencias:  resolveField(t, "confluencias"),
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  dlBlob(blob, `doersx-backup-${yyyymmdd()}.json`);
}

function exportCSV(trades) {
  const headers = TRADE_FIELDS;
  const rows = trades.map(t =>
    headers.map(f => {
      const v = resolveField(t, f);
      if (v === null || v === undefined) return "";
      if (Array.isArray(v)) return `"${v.join("|")}"`;
      const s = String(v);
      return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  dlBlob(blob, `doersx-trades-${yyyymmdd()}.csv`);
}

function exportXLSX(trades) {
  const headers = TRADE_FIELDS;
  const colLetter = i => { let s=""; i++; while(i>0){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26);}return s; };
  const escXML = v => String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const cellStr = (col,row,val) => `<c r="${colLetter(col)}${row}" t="inlineStr"><is><t>${escXML(val)}</t></is></c>`;

  let sheetData = `<row r="1">${headers.map((h,i)=>cellStr(i,1,h)).join("")}</row>`;
  trades.forEach((t,ri) => {
    const row = ri+2;
    const cells = headers.map((f,ci) => {
      const v = resolveField(t, f);
      const val = Array.isArray(v) ? v.join("|") : (v??'');
      return cellStr(ci, row, val);
    }).join("");
    sheetData += `<row r="${row}">${cells}</row>`;
  });

  const sheet = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetData}</sheetData></worksheet>`;
  const wb    = `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Trades" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const rel   = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const wbRel = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const ct    = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;

  // Build ZIP using raw bytes (no external deps)
  const files = [
    { name:"[Content_Types].xml", data:ct },
    { name:"_rels/.rels",         data:wbRel },
    { name:"xl/workbook.xml",     data:wb },
    { name:"xl/_rels/workbook.xml.rels", data:rel },
    { name:"xl/worksheets/sheet1.xml",   data:sheet },
  ];
  const zip = buildZip(files);
  const blob = new Blob([zip], { type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  dlBlob(blob, `doersx-trades-${yyyymmdd()}.xlsx`);
}

function buildZip(files) {
  // Minimal ZIP64-compatible writer
  const enc   = new TextEncoder();
  const u8 = s => enc.encode(s);
  const u16le = n => new Uint8Array([n&0xff,(n>>8)&0xff]);
  const u32le = n => new Uint8Array([n&0xff,(n>>8)&0xff,(n>>16)&0xff,(n>>24)&0xff]);
  const cat   = (...arrs) => { const t=new Uint8Array(arrs.reduce((s,a)=>s+a.length,0));let o=0;arrs.forEach(a=>{t.set(a,o);o+=a.length;});return t; };
  const crc32 = data => {
    let c=0xFFFFFFFF;
    for(let i=0;i<data.length;i++){c^=data[i];for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xEDB88320:(c>>>1);}
    return (c^0xFFFFFFFF)>>>0;
  };
  const entries=[]; let offset=0;
  files.forEach(f=>{
    const name=u8(f.name); const data=u8(f.data);
    const crc=crc32(data); const sz=data.length;
    const lh=cat(
      new Uint8Array([0x50,0x4B,0x03,0x04]),u16le(20),u16le(0),u16le(0),
      u16le(0),u16le(0),u32le(crc),u32le(sz),u32le(sz),
      u16le(name.length),u16le(0),name,data
    );
    entries.push({name,crc,sz,offset,lh});
    offset+=lh.length;
  });
  const cdStart=offset;
  const cds=entries.map(e=>cat(
    new Uint8Array([0x50,0x4B,0x01,0x02]),u16le(20),u16le(20),u16le(0),u16le(0),
    u16le(0),u16le(0),u32le(e.crc),u32le(e.sz),u32le(e.sz),
    u16le(e.name.length),u16le(0),u16le(0),u16le(0),u16le(0),u32le(0),u32le(e.offset),e.name
  ));
  const cdSize=cds.reduce((s,a)=>s+a.length,0);
  const eocd=cat(
    new Uint8Array([0x50,0x4B,0x05,0x06]),u16le(0),u16le(0),
    u16le(entries.length),u16le(entries.length),u32le(cdSize),u32le(cdStart),u16le(0)
  );
  return cat(...entries.map(e=>e.lh),...cds,eocd);
}

function dlBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 3000);
}

function yyyymmdd() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}`;
}

const DASHBOARD_FIELDS = [
  { key:"date",         label:"Date",          required:true,  hint:"YYYY-MM-DD" },
  { key:"hora",         label:"Hora",          required:false, hint:"HH:MM" },
  { key:"pair",         label:"Pair / Asset",  required:true,  hint:"EURUSD, US30..." },
  { key:"sesion",       label:"Session",       required:false, hint:"London, New York..." },
  { key:"setup",        label:"Setup",         required:false, hint:"" },
  { key:"result",       label:"Result",        required:false, hint:"Win/Loss/BE/No Entry" },
  { key:"rr",           label:"R:R",           required:false, hint:"2.5 or -1" },
  { key:"pnl",          label:"P&L ($)",       required:false, hint:"" },
  { key:"capital",      label:"Risk / Capital",required:false, hint:"" },
  { key:"ejecutado",    label:"Executed",      required:false, hint:"true/false or Yes/No" },
  { key:"validez",      label:"Validez",       required:false, hint:"1-5 estrellas" },
  { key:"confluencias", label:"Confluencias",  required:false, hint:"" },
  { key:"estado_mental", label:"Mental State",  required:false, hint:"" },
  { key:"link",         label:"Link",          required:false, hint:"" },
  { key:"notas",        label:"Notes",         required:false, hint:"" },
  { key:"__ignore__",   label:"— Ignore —",   required:false, hint:"" },
];

function applyMapping(rows, mapping) {
  return rows.map(row => {
    // Build a remapped object using the user's column assignments
    const mapped = {};
    Object.entries(mapping).forEach(([csvCol, dashKey]) => {
      if (dashKey && dashKey !== "__ignore__") {
        mapped[dashKey] = row[csvCol] ?? "";
      }
    });
    // Now normalize through the standard logic
    const result   = (mapped.result || "").trim().toLowerCase();
    const risk     = parseFloat(mapped.capital) || 0;
    const noEntry  = result === "no entry" || (mapped.ejecutado !== undefined
      ? !(mapped.ejecutado === "true" || mapped.ejecutado === "1" || mapped.ejecutado?.toLowerCase() === "yes" || mapped.ejecutado === true)
      : risk === 0 && result === "");
    const executed = !noEntry;

    const ratio = parseFloat(mapped.rr) || 0;
    const rr = result === "loss" ? -Math.abs(ratio)
             : result === "be"   ? 0
             : result === "win"  ? Math.abs(ratio)
             : ratio !== 0       ? ratio
             : parseFloat(mapped.rr) || 0;

    const pnl = parseFloat(String(mapped.pnl||"0").replace(/[^0-9.\-]/g,"")) || 0;

    const setupStr = (mapped.setup || "").toLowerCase();
    const confluencias = Array.isArray(mapped.confluencias)
      ? mapped.confluencias
      : (mapped.confluencias||"").split("|").filter(Boolean);
    if (setupStr.includes("htf bias")||setupStr.includes("candle bias"))
      if (!confluencias.includes("Candle Bias")) confluencias.push("Candle Bias");
    if (setupStr.includes("sessions cycle")||setupStr.includes("daily cycle"))
      if (!confluencias.includes("Daily Cycle")) confluencias.push("Daily Cycle");

    const validez = mapped.validez ? Math.min(5, Number(mapped.validez)||4) : (Math.random()<0.5?4:5);

    return {
      id:          `imp_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
      date:        mapped.date   || "",
      hora:        mapped.hora   || mapped.time  || "",
      pair:        (mapped.pair  || "").toUpperCase(),
      sesion:      mapped.sesion ? mapSession(mapped.sesion) : "London",
      mercado:     detectMercado(mapped.pair || ""),
      setup:       mapped.setup  || "Otro",
      validez,
      confluencias,
      ejecutado:   executed,
      capital:     risk,
      rr,
      pnl,
      estado_mental: mapped.estado_mental || mapped.mental || "",
      link:        mapped.link   || "",
      notas:       mapped.notas  || "",
    };
  }).filter(t => t.date);
}

function parseImportFile(file) {
  return new Promise((resolve, reject) => {
    const ext = file.name.split(".").pop().toLowerCase();
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Error leyendo el archivo"));
    if (ext === "json") {
      reader.onload = e => {
        try {
          const parsed = JSON.parse(e.target.result);
          // Support both raw array and versioned backup
          let raw = Array.isArray(parsed) ? parsed : (parsed.trades || []);
          // Respaldo antiguo (versión 1.0 o sin versión): validez en puntos → estrellas (+1).
          if (!Array.isArray(parsed) && parsed.version !== "2.0") raw = raw.map(t => Number(t.validez) > 0 ? { ...t, validez:Number(t.validez) + 1 } : t);
          if (!raw.length) return reject(new Error("El archivo JSON no contiene trades"));
          resolve({ trades: normalizeImport(raw), source: "json" });
        } catch { reject(new Error("JSON inválido o corrupto")); }
      };
      reader.readAsText(file);
    } else if (ext === "csv") {
      reader.onload = e => {
        try {
          const lines = e.target.result.trim().split("\n");
          if (lines.length < 2) return reject(new Error("CSV sin datos"));
          const headers = lines[0].split(",").map(h=>h.trim().replace(/^"|"$/g,""));
          const rows = lines.slice(1).map(line => {
            const vals = []; let cur="",inQ=false;
            for(let i=0;i<line.length;i++){const c=line[i];if(c==='"')inQ=!inQ;else if(c===','&&!inQ){vals.push(cur);cur="";}else cur+=c;}
            vals.push(cur);
            const obj = {};
            headers.forEach((h,i)=>{obj[h]=vals[i]?.replace(/^"|"$/g,"")||"";});
            return obj;
          });
          // Return raw rows + headers for mapping UI
          resolve({ raw: rows, csvHeaders: headers, source: "csv", needsMapping: true });
        } catch { reject(new Error("CSV inválido o corrupto")); }
      };
      reader.readAsText(file);
    } else if (ext === "xlsx") {
      reader.onload = e => {
        try {
          // Parse SpreadsheetML XML inside the ZIP
          const bytes = new Uint8Array(e.target.result);
          // Find sheet1.xml in ZIP by scanning for its local file header
          const needle = new TextEncoder().encode("xl/worksheets/sheet1.xml");
          let pos = -1;
          for(let i=0;i<bytes.length-needle.length;i++){
            if(bytes[i]===0x50&&bytes[i+1]===0x4B&&bytes[i+2]===0x03&&bytes[i+3]===0x04){
              const nl=bytes[i+26]|(bytes[i+27]<<8);
              const el=bytes[i+28]|(bytes[i+29]<<8);
              const nameStart=i+30; const nameEnd=nameStart+nl;
              const fname=new TextDecoder().decode(bytes.slice(nameStart,nameEnd));
              if(fname==="xl/worksheets/sheet1.xml"){pos=nameEnd+el;break;}
              i=nameEnd+el-1;
            }
          }
          if(pos<0) return reject(new Error("No se encontró la hoja en el archivo XLSX"));
          // Find length of compressed data — using stored (uncompressed) method
          let len=0; for(let i=pos;i<bytes.length;i++){if(bytes[i]===0x50&&bytes[i+1]===0x4B&&(bytes[i+2]===0x03||bytes[i+2]===0x01)){len=i-pos;break;}}
          const xml=new TextDecoder().decode(bytes.slice(pos,pos+len));
          const parser=new DOMParser();
          const doc=parser.parseFromString(xml,"application/xml");
          const rows=[...doc.querySelectorAll("row")];
          if(!rows.length) return reject(new Error("Hoja vacía"));
          const headers=[...rows[0].querySelectorAll("c")].map(c=>{
            const is=c.querySelector("is t");
            const v=c.querySelector("v");
            return(is?.textContent||v?.textContent||"").trim();
          });
          const data=rows.slice(1).map(row=>{
            const obj={};
            [...row.querySelectorAll("c")].forEach((c,i)=>{
              const is=c.querySelector("is t");
              const v=c.querySelector("v");
              obj[headers[i]]=(is?.textContent||v?.textContent||"").trim();
            });
            return obj;
          }).filter(o=>Object.values(o).some(v=>v));
          if(!data.length) return reject(new Error("No se encontraron datos en la hoja"));
          resolve({ trades: normalizeImport(data), source: "xlsx" });
        } catch(err){ reject(new Error("XLSX inválido: "+err.message)); }
      };
      reader.readAsArrayBuffer(file);
    } else {
      reject(new Error("Formato no soportado. Usa .json, .csv o .xlsx"));
    }
  });
}

function isNotionFormat(rows) {
  if (!rows.length) return false;
  const keys = Object.keys(rows[0]).map(k=>k.toLowerCase());
  return keys.includes("session") && keys.includes("result") && keys.includes("ratio");
}

function normalizeNotionRow(r) {
  const result    = (r.result || "").trim().toLowerCase();
  const risk      = parseFloat(r.risk) || 0;
  const noEntry   = result === "no entry" || risk === 0;
  const executed  = !noEntry;

  // Map result → rr sign (ratio is always positive in Notion, sign from result)
  const ratio     = parseFloat(r.ratio) || 0;
  const rr        = result === "loss" ? -Math.abs(ratio)
                  : result === "be"   ? 0
                  : result === "win"  ? Math.abs(ratio)
                  : 0;

  const pnl       = parseFloat((r["p/l"] || r["P/L"] || r.pnl || "0").toString().replace(/[^0-9.\-]/g,"")) || 0;

  // Confluencias: detect HTF Bias → Candle Bias, Sessions cycle → Daily Cycle
  const setupStr  = (r.setup || "").toLowerCase();
  const confluencias = [];
  if (setupStr.includes("htf bias") || setupStr.includes("candle bias"))    confluencias.push("Candle Bias");
  if (setupStr.includes("sessions cycle") || setupStr.includes("daily cycle")) confluencias.push("Daily Cycle");

  // validez (estrellas): 4 or 5 randomly for all trades (executed or not)
  const validez = Math.random() < 0.5 ? 4 : 5;

  return {
    id:           `notion_${r.date||""}_${r.pair||""}_${Math.random().toString(36).slice(2,7)}`,
    date:         r.date        || "",
    hora:         r.hora        || r.time  || "",
    pair:         (r.pair       || "").toUpperCase(),
    sesion:       mapSession(r.session || ""),
    mercado:      detectMercado(r.pair || ""),
    setup:        r.setup       || "Otro",
    validez,
    confluencias,
    ejecutado:    executed,
    capital:      risk,
    rr,
    pnl,
    mental:       "",
    link:         r.link        || "",
    notas:        "",
  };
}

function mapSession(s) {
  const sl = s.toLowerCase();
  if (sl.includes("london") || sl.includes("ldn")) return "London";
  if (sl.includes("new york") || sl.includes("ny") || sl.includes("new_york")) return "New York";
  if (sl.includes("asian") || sl.includes("asia") || sl.includes("tokyo")) return "Asian";
  if (sl.includes("frankfurt") || sl.includes("frank")) return "Frankfurt";
  return "London";
}

function normalizeImport(rows) {
  if (isNotionFormat(rows)) return rows.map(normalizeNotionRow).filter(t => t.date);
  return rows.map(r => ({
    id:          r.id          || `imp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    date:        r.date        || "",
    hora:        r.hora        || r.time  || "",
    pair:        r.pair        || "",
    sesion:      r.sesion      || "London",
    mercado:     r.mercado     || detectMercado(r.pair||""),
    setup:       r.setup       || "Otro",
    validez:     Math.min(5, Number(r.validez) || 1),
    confluencias:Array.isArray(r.confluencias)?r.confluencias:(r.confluencias||"").split("|").filter(Boolean),
    ejecutado:   r.ejecutado==="true"||r.ejecutado===true||r.ejecutado===1,
    capital:     parseFloat(r.capital)  || 0,
    rr:          parseFloat(r.rr)       || 0,
    pnl:         parseFloat(r.pnl)      || 0,
    estado_mental: r.estado_mental || r.mental || "",
    link:        r.link        || "",
    notas:       r.notas       || "",
  })).filter(t => t.date);
}

// ─── END DATA EXPORT / IMPORT ─────────────────────────────────────────────────

// ─── REPORTES TAB ────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────

// Tipos de reporte disponibles
const REPORT_TYPES = [
  { id:"trackrecord", label:"Track Record",        icon:"🏆", desc:"Resultado en R, win rate, curva de equity y tabla de trades. Listo para compartir" },
  { id:"metricas", label:"Métricas Generales",    icon:"📊", desc:"KPIs completos, rachas, ejecución y resumen del período" },
  { id:"mental",   label:"Mental State Report",   icon:"🧠", desc:"Rendimiento agrupado por estado mental con ejecución y PnL" },
  { id:"edge",     label:"Edge Realization Report", icon:"⚡", desc:"Análisis de validez del edge: setups válidos, execution rate, winrate, expectancy y drawdown" },
];

// ── Generadores de reporte sin IA ─────────────────────────────────────────────
// Toman los datos y producen texto estructurado en markdown que luego
// el renderer y el PDF pueden usar directamente.

function buildMetricasReport(stats, trades, periodLabel) {
  const exec    = trades.filter(t => t.ejecutado);
  const wins    = exec.filter(t => getResult(t) === "Win");
  const losses  = exec.filter(t => getResult(t) === "Loss");
  const bes     = exec.filter(t => getResult(t) === "BE");
  const nonExec = trades.filter(t => !t.ejecutado);

  // Execution sequence (sorted by date) — encoded as JSON for graphical rendering
  const sorted = [...exec].sort((a,b) => new Date(a.date) - new Date(b.date));
  const validCount = sorted.filter(t => t.validez>=VALID_MIN_STARS).length;
  const seqData = sorted.map(t => {
    const r = getResult(t);
    return `${t.pair}|${r==="Win"?"W":r==="Loss"?"L":"BE"}|${fmtR(t.rr)}${t.validez>=VALID_MIN_STARS?"✓":""}`;
  });
  const seqLines = `[[SEQ:${seqData.join(",")}]]`;

  // Session breakdown
  const sesMap = {};
  exec.forEach(t => {
    if (!sesMap[t.sesion]) sesMap[t.sesion] = { total:0, wins:0, losses:0, pnl:0 };
    sesMap[t.sesion].total++;
    const r = getResult(t);
    if (r === "Win") sesMap[t.sesion].wins++;
    else if (r === "Loss") sesMap[t.sesion].losses++;
    sesMap[t.sesion].pnl += t.pnl;
  });
  const sesLines = Object.entries(sesMap)
    .sort(([,a],[,b]) => b.pnl - a.pnl)
    .map(([s,d]) => { const wl=d.wins+d.losses; return `- **${s}**: ${d.total} trades · WR ${wl ? ((d.wins/wl)*100).toFixed(0) : 0}% · PnL ${fmtD(d.pnl)}`; })
    .join("\n");

  // Week of month breakdown
  const womData = statsByWeekOfMonth(exec);
  const womLines = womData
    .map(v => `- **${v.label}**: ${v.count} trades · WR ${v.wr}%`)
    .join("\n");

  const avgWin  = wins.length  ? (wins.reduce((s,t)=>s+t.pnl,0)/wins.length).toFixed(0)   : "0";
  const avgLoss = losses.length ? (losses.reduce((s,t)=>s+t.pnl,0)/losses.length).toFixed(0) : "0";

  return `## MÉTRICAS GENERALES — ${periodLabel}

### Resumen del Período
- **Total registros**: ${trades.length} (${exec.length} ejecutados · ${nonExec.length} no ejecutados)
- **Execution Rate**: ${stats.execRate}%
- **Win Rate**: ${stats.winRate}% (${wins.length}W · ${losses.length}L · ${bes.length}BE)
- **Net PnL**: ${fmtD(stats.totalPnl)}
- **Net R**: ${fmtR(parseFloat(stats.totalR))}
- **Profit Factor**: ${stats.profitFactor}
- **Expected Value**: ${stats.expValue}R por trade

### Gestión de Capital
- **Max Drawdown**: -$${stats.maxDD} (${fmtR(-Math.abs(parseFloat(stats.maxDDR)))})
- **Avg. trade ganador**: +$${avgWin}
- **Avg. trade perdedor**: $${avgLoss}
- **Mejor racha ganadora**: ${stats.bestStreak} trades consecutivos
- **Peor racha perdedora**: ${Math.abs(stats.worstStreak)} trades consecutivos

### Secuencia de resultados
- **Trades ejecutados**: ${exec.length} · **Válidos (≥4★)**: ${validCount}
${seqLines || "- Sin datos suficientes"}

### Rendimiento por Sesión
${sesLines || "- Sin datos suficientes"}

### Rendimiento por semana del mes
${womLines || "- Sin datos suficientes"}
`;
}

function buildEdgeReport(stats, trades, periodLabel) {
  const exec    = trades.filter(t => t.ejecutado);
  const wins    = exec.filter(t => getResult(t) === "Win");
  const losses  = exec.filter(t => getResult(t) === "Loss");
  const bes     = exec.filter(t => getResult(t) === "BE");
  const nonExec = trades.filter(t => !t.ejecutado);

  // Setups válidos = validez>=VALID_MIN_STARS
  const validSetups  = trades.filter(t => t.validez>=VALID_MIN_STARS);
  const validExec    = validSetups.filter(t => t.ejecutado);
  const validNonExec = validSetups.filter(t => !t.ejecutado);

  // Avg Win / Loss en R
  const avgWinR  = wins.length   ? (wins.reduce((s,t)=>s+t.rr,0)/wins.length).toFixed(2)   : "0.00";
  const avgLossR = losses.length ? (Math.abs(losses.reduce((s,t)=>s+t.rr,0)/losses.length)).toFixed(2) : "0.00";

  // Potential R y % si todos los setups válidos se hubieran ejecutado
  const potentialR   = validSetups.reduce((s,t)=>s+t.rr,0);
  const potentialPnl = validSetups.reduce((s,t)=>s+t.pnl,0);

  // Max Drawdown en R y en $
  const maxDDR  = parseFloat(stats.maxDDR)  || 0;
  const maxDDDol = parseFloat(stats.maxDD)  || 0;

  // Execution rate sobre setups válidos
  const execRateValid = validSetups.length > 0
    ? ((validExec.length / validSetups.length) * 100).toFixed(1)
    : "0.0";

  // Setup breakdown (solo válidos, >=3)
  const setupMap = {};
  validExec.forEach(t => {
    if (!setupMap[t.setup]) setupMap[t.setup] = { total:0, wins:0, losses:0, r:0, pnl:0 };
    setupMap[t.setup].total++;
    const res = getResult(t);
    if (res === "Win") setupMap[t.setup].wins++;
    else if (res === "Loss") setupMap[t.setup].losses++;
    setupMap[t.setup].r   += t.rr;
    setupMap[t.setup].pnl += t.pnl;
  });
  const setupLines = Object.entries(setupMap)
    .sort(([,a],[,b]) => b.pnl - a.pnl)
    .map(([s,d]) => { const wl=d.wins+d.losses; return `- **${s}**: ${d.total} ejec. · WR ${wl ? ((d.wins/wl)*100).toFixed(0) : 0}% · ${fmtR(d.r)} · PnL ${fmtD(d.pnl)}`; })
    .join("\n");

  return `## EDGE REALIZATION REPORT — ${periodLabel}

### Setups & Ejecución
- **Setups válidos (validez ≥ 4★)**: ${validSetups.length} (${validExec.length} ejecutados · ${validNonExec.length} no ejecutados)
- **Ejecutados (total período)**: ${exec.length}
- **No ejecutados (total período)**: ${nonExec.length}
- **Execution Rate (sobre válidos)**: ${execRateValid}%
- **Execution Rate (total)**: ${stats.execRate}%

### Resultados
- **Wins**: ${wins.length}
- **Losses**: ${losses.length}
- **Breakeven (BE)**: ${bes.length}
- **Win Rate**: ${stats.winRate}%

### Métricas de Edge
- **Avg Win (R)**: +${avgWinR}R
- **Avg Loss (R)**: -${avgLossR}R
- **Expectancy**: ${stats.expValue}R por trade
- **Profit Factor**: ${stats.profitFactor}

### Resultado Potencial
- **Resultado potencial (si todos los válidos ejecutados)**: ${fmtR(potentialR)} / PnL ${fmtD(parseFloat(potentialPnl.toFixed(0)))}
- **Resultado real (ejecutados)**: ${fmtR(parseFloat(stats.totalR))} / PnL ${fmtD(parseFloat(stats.totalPnl.toFixed ? stats.totalPnl.toFixed(0) : stats.totalPnl))}
- **Oportunidad no capturada**: ${fmtR(parseFloat((potentialR - parseFloat(stats.totalR)).toFixed(2)))}

### Risk Management
- **Max Drawdown (R)**: ${fmtR(-Math.abs(maxDDR))}
- **Max Drawdown ($)**: -$${maxDDDol}
- **Mejor racha ganadora**: ${stats.bestStreak} trades consecutivos
- **Peor racha perdedora**: ${Math.abs(stats.worstStreak)} trades consecutivos

### Edge por Setup (válidos ejecutados)
${setupLines || "- Sin datos suficientes"}
`;
}

function buildMentalReport(trades, periodLabel) {
  const m = {};
  trades.forEach(t => {
    const s = t.estado_mental;
    if (!s) return;
    if (!m[s]) m[s] = { total:0, exec:0, wins:0, losses:0, netPnl:0, missed:0, avoided:0, polarity: getMentalPolarity(s) };
    m[s].total++;
    if (t.ejecutado) {
      m[s].exec++;
      m[s].netPnl += t.pnl;
      const res = getResult(t);
      if (res === "Win") m[s].wins++;
      else if (res === "Loss") m[s].losses++;
    } else {
      if (t.rr > 0) m[s].missed  += Math.abs(t.pnl);
      if (t.rr < 0) m[s].avoided += Math.abs(t.pnl);
    }
  });

  const rows = Object.entries(m)
    .sort(([,a],[,b]) => b.netPnl - a.netPnl)
    .map(([state, d]) => {
      const wl = d.wins + d.losses;
      const wr = wl > 0 ? ((d.wins/wl)*100).toFixed(0) : "—";
      const pol = d.polarity === "positive" ? "▲" : d.polarity === "negative" ? "▼" : "·";
      return `- ${pol} **${state}**: ${d.exec}/${d.total} ejecutados · WR ${wr}% · Net PnL ${fmtD(d.netPnl)} · Missed ${d.missed>0?fmtD(d.missed):"—"} · Avoided ${d.avoided>0?fmtD(d.avoided):"—"}`;
    })
    .join("\n");

  const positivos = Object.entries(m).filter(([,d])=>d.polarity==="positive");
  const negativos = Object.entries(m).filter(([,d])=>d.polarity==="negative");
  const pnlPos = positivos.reduce((s,[,d])=>s+d.netPnl,0);
  const pnlNeg = negativos.reduce((s,[,d])=>s+d.netPnl,0);
  const topState = Object.entries(m).sort(([,a],[,b])=>b.netPnl-a.netPnl)[0];
  const worstState = Object.entries(m).sort(([,a],[,b])=>a.netPnl-b.netPnl)[0];

  return `## MENTAL STATE REPORT — ${periodLabel}

### Resumen por Estado Mental
${rows || "- Sin datos de estado mental en este período"}

### Comparativa: Positivo vs Negativo
- **Estados positivos (▲)**: ${positivos.length} estados · PnL total ${fmtD(pnlPos)}
- **Estados negativos (▼)**: ${negativos.length} estados · PnL total ${fmtD(pnlNeg)}

### Highlights
- **Mejor estado mental**: ${topState ? `${topState[0]} (${fmtD(topState[1].netPnl)})` : "—"}
- **Peor estado mental**: ${worstState ? `${worstState[0]} (${fmtD(worstState[1].netPnl)})` : "—"}
- **Trades sin etiquetar**: ${trades.filter(t=>!t.estado_mental).length}
`;
}

// Función para generar PDF usando jsPDF (cargado dinámicamente)
async function generatePDF(reportContent, reportType, periodLabel) {
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
  const pageW = 210, pageH = 297, margin = 18, contentW = pageW - margin * 2;
  let y = margin;

  const typeInfo = REPORT_TYPES.find(r => r.id === reportType);

  // Header
  doc.setFillColor(7, 8, 12);
  doc.rect(0, 0, pageW, 42, 'F');
  doc.setFillColor(0, 200, 150);
  doc.rect(0, 42, pageW, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(0, 200, 150);
  doc.text('DOERSX', margin, 16);
  doc.setFontSize(8);
  doc.setTextColor(150, 160, 180);
  doc.setFontSize(13);
  doc.setTextColor(230, 235, 248);
  doc.text(typeInfo.label.toUpperCase(), margin, 33);
  doc.setFontSize(9);
  doc.setTextColor(130, 140, 160);
  doc.text(`Período: ${periodLabel}  ·  ${new Date().toLocaleDateString('es-ES', { day:'2-digit', month:'long', year:'numeric' })}`, margin, 39);
  y = 52;

  const addPage = () => {
    doc.addPage();
    doc.setFillColor(7, 8, 12);
    doc.rect(0, 0, pageW, 12, 'F');
    doc.setFillColor(0, 200, 150);
    doc.rect(0, 12, pageW, 0.5, 'F');
    doc.setFontSize(7);
    doc.setTextColor(94, 104, 128);
    doc.text('DOERSX JOURNAL', margin, 8);
    doc.text(`${periodLabel} · ${typeInfo.label}`, pageW - margin, 8, { align:'right' });
    y = 20;
  };
  const checkPage = (needed = 8) => { if (y + needed > pageH - 14) addPage(); };

  for (const line of reportContent.split('\n')) {
    if (line.startsWith('## ')) {
      checkPage(16); if (y > 55) y += 4;
      doc.setFillColor(13, 15, 22);
      doc.roundedRect(margin - 3, y - 5, contentW + 6, 11, 2, 2, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(0, 200, 150);
      doc.text(line.replace('## ', ''), margin, y + 2); y += 10;
      doc.setFillColor(0, 200, 150); doc.rect(margin, y, contentW, 0.5, 'F'); y += 5;
    } else if (line.startsWith('### ')) {
      checkPage(12); y += 3;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(20, 24, 36);
      doc.text(line.replace('### ', ''), margin, y); y += 1;
      doc.setFillColor(60, 70, 100); doc.rect(margin, y + 1, contentW, 0.3, 'F'); y += 5;
    } else if (line.startsWith('[[SEQ:') && line.endsWith(']]')) {
      // Graphical trade sequence blocks
      const raw = line.slice(6,-2);
      const items = raw ? raw.split(',').map(s => { const [pair,tag,r] = s.replace('✓','').split('|'); return { pair:pair||'?', tag:tag||'?', r:r||'' }; }) : [];
      if (!items.length) { y += 4; continue; }
      const bW=22, bH=28, gap=4, perRow=Math.floor(contentW/(bW+gap));
      const tagR = t => t==="W"?[0,200,150]:t==="L"?[220,50,70]:[140,140,160];
      checkPage(Math.ceil(items.length/perRow)*(bH+gap+2)+4);
      items.forEach((item,i) => {
        const col=i%perRow, row2=Math.floor(i/perRow);
        const x=margin+col*(bW+gap), yy=y+row2*(bH+gap);
        const [cr,cg,cb]=tagR(item.tag);
        // Card background
        doc.setFillColor(20,24,36); doc.roundedRect(x,yy,bW,bH,2,2,'F');
        doc.setDrawColor(cr,cg,cb); doc.setLineWidth(0.4); doc.roundedRect(x,yy,bW,bH,2,2,'S');
        // Pair
        doc.setFont('helvetica','bold'); doc.setFontSize(5.5); doc.setTextColor(160,170,190);
        const pairTxt = (item.pair||'').slice(0,6);
        doc.text(pairTxt, x+bW/2, yy+5.5, {align:'center'});
        // Result circle
        doc.setFillColor(cr,cg,cb); doc.circle(x+bW/2, yy+13, 4.5,'F');
        doc.setFont('helvetica','bold'); doc.setFontSize(5.5); doc.setTextColor(255,255,255);
        doc.text(item.tag, x+bW/2, yy+14.8, {align:'center'});
        // R value
        doc.setFont('helvetica','normal'); doc.setFontSize(5); doc.setTextColor(cr,cg,cb);
        doc.text(item.r||'', x+bW/2, yy+22, {align:'center'});
      });
      y += Math.ceil(items.length/perRow)*(bH+gap)+4;
    } else if (line.startsWith('- ') || line.startsWith('• ')) {
      const text = line.replace(/^[-•]\s*/, '').replace(/\*\*/g, '');
      const wrapped = doc.splitTextToSize(`• ${text}`, contentW - 4);
      checkPage(wrapped.length * 4.5 + 1);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(30, 35, 50);
      wrapped.forEach(wl => { doc.text(wl, margin + 3, y); y += 4.5; });
    } else if (line.trim() === '') {
      y += 2;
    } else {
      const text = line.replace(/\*\*/g, '');
      const wrapped = doc.splitTextToSize(text, contentW);
      checkPage(wrapped.length * 4.5);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(30, 35, 50);
      wrapped.forEach(wl => { doc.text(wl, margin, y); y += 4.5; });
    }
  }

  // Footer
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFillColor(7, 8, 12); doc.rect(0, pageH - 10, pageW, 10, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(40, 47, 66);
    doc.text(`DoersX · ${typeInfo.label} · ${periodLabel}`, margin, pageH - 4);
    doc.text(`Página ${p} de ${totalPages}`, pageW - margin, pageH - 4, { align:'right' });
  }

  const fileName = `doersx_${reportType}_${periodLabel.replace(/\s+/g,'_').toLowerCase()}_${new Date().toISOString().slice(0,10)}.pdf`;
  doc.save(fileName);
}

// Galería horizontal: muestra 2 tipos de reporte por vez, con flechas ‹ ›.
function ReportTypeGallery({ types, selected, onSelect }) {
  const VISIBLE = 2, GAP = 10;
  const maxStart = Math.max(0, types.length - VISIBLE);
  const [start, setStart] = useState(0);
  const touchX = useRef(null);
  const go = d => setStart(s => Math.min(maxStart, Math.max(0, s + d)));

  const arrow = (dir, disabled) => ({
    flexShrink:0, width:34, height:34, borderRadius:"50%", border:`1px solid ${disabled ? G.border : G.accent+"66"}`,
    background:disabled ? "transparent" : `${G.accent}14`, color:disabled ? G.textMuted : G.accent, cursor:disabled ? "default" : "pointer",
    opacity:disabled ? 0.45 : 1, fontSize:18, lineHeight:1, display:"flex", alignItems:"center", justifyContent:"center", padding:0, transition:"all 0.15s",
  });

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <button aria-label="Anterior" onClick={() => go(-1)} disabled={start === 0} style={arrow("l", start === 0)}>‹</button>
        <div
          style={{ flex:1, minWidth:0, overflow:"hidden" }}
          onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            if (touchX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchX.current; touchX.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}>
          <div style={{ display:"flex", gap:GAP, transform:`translateX(calc(${-start} * (50% + ${GAP/2}px)))`, transition:"transform 0.28s ease" }}>
            {types.map(rt => {
              const sel = selected === rt.id;
              return (
                <button key={rt.id} onClick={() => onSelect(rt.id)}
                  style={{ flex:`0 0 calc(50% - ${GAP/2}px)`, minWidth:0, boxSizing:"border-box", background:sel?`${G.accent}12`:G.surfaceAlt, border:`1px solid ${sel?G.accent:G.border}`, borderRadius:10, padding:"14px 14px", cursor:"pointer", textAlign:"left", transition:"background 0.15s, border-color 0.15s", overflow:"hidden" }}>
                  <div style={{ display:"flex", alignItems:"center", flexWrap:"wrap", gap:"4px 8px", marginBottom:6, minWidth:0 }}>
                    <span style={{ fontSize:18, flexShrink:0 }}>{rt.icon}</span>
                    <span style={{ fontSize:12, fontWeight:500, color:sel?G.accent:G.textPrimary, fontFamily:G.fontDisplay, minWidth:0, overflowWrap:"break-word", lineHeight:1.25 }}>{rt.label}</span>
                  </div>
                  <div style={{ fontSize:10, color:G.textSec, lineHeight:1.45, overflowWrap:"break-word" }}>{rt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
        <button aria-label="Siguiente" onClick={() => go(1)} disabled={start >= maxStart} style={arrow("r", start >= maxStart)}>›</button>
      </div>
      {/* Indicador de posición */}
      <div style={{ display:"flex", justifyContent:"center", gap:5, marginTop:10 }}>
        {Array.from({ length:maxStart + 1 }).map((_, i) => (
          <span key={i} onClick={() => setStart(i)} style={{ width:i===start?16:6, height:6, borderRadius:3, background:i===start?G.accent:G.border, cursor:"pointer", transition:"all 0.2s" }}/>
        ))}
      </div>
    </div>
  );
}

// Vista previa del Track Record escalada al ancho disponible (las páginas son de 1024 px fijos).
function ScaledPages({ children, pageW, pageH, count }) {
  const boxRef = useRef(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = boxRef.current; if (!el) return;
    const upd = () => setK(Math.min(1, el.clientWidth / pageW));
    upd();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(upd) : null;
    ro?.observe(el); window.addEventListener("resize", upd);
    return () => { ro?.disconnect(); window.removeEventListener("resize", upd); };
  }, [pageW]);
  const GAP = 16;
  return (
    <div ref={boxRef} style={{ width:"100%" }}>
      <div style={{ width:pageW * k, height:(pageH * count + GAP * (count - 1)) * k, position:"relative", margin:"0 auto" }}>
        <div style={{ width:pageW, transform:`scale(${k})`, transformOrigin:"top left", display:"flex", flexDirection:"column", gap:GAP, boxShadow:"none" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

const TR_NAME_KEY = "doersx_trackrecord_name";

// ─── Reportes Tab Component ───────────────────────────────────────────────────
function ReportesTab({ trades, setExportModal, setImportModal, importFeedback, setImportFeedback }) {
  const [reportTf,     setReportTf]     = useState("monthly");
  const [reportPeriod, setReportPeriod] = useState("");
  const [selectedType, setSelectedType] = useState("trackrecord");
  const [generatedContent, setGeneratedContent] = useState(null);
  const [activeReport,     setActiveReport]     = useState(null);
  const [error,            setError]            = useState(null);
  const [downloading,      setDownloading]      = useState(null); // "pdf" | "img" | null
  const [traderName, setTraderName] = useState(() => { try { return localStorage.getItem(TR_NAME_KEY) || "Luis Morp Trades"; } catch { return "Luis Morp Trades"; } });
  const previewRef = useRef(null);
  const trExportRef = useRef(null);   // páginas del Track Record a tamaño real (fuera de pantalla)
  const mdExportRef = useRef(null);   // reportes de texto renderizados sin scroll (fuera de pantalla)

  useEffect(() => { try { localStorage.setItem(TR_NAME_KEY, traderName); } catch {} }, [traderName]);

  useEffect(() => {
    const opts = buildPeriodOptions(reportTf, trades);
    setReportPeriod(opts.length ? opts[0].id : "");
    setGeneratedContent(null);
    setActiveReport(null);
  }, [reportTf]); // eslint-disable-line

  const periodOptions  = useMemo(() => buildPeriodOptions(reportTf, trades), [reportTf, trades]);
  const filteredTrades = useMemo(() => filterByPeriod(trades, reportTf, reportPeriod), [trades, reportTf, reportPeriod]);
  const stats          = useMemo(() => calcStats(filteredTrades), [filteredTrades]);
  const periodLabel    = useMemo(() => periodOptions.find(o => o.id === reportPeriod)?.label || reportPeriod || "Período", [periodOptions, reportPeriod]);
  const trData         = useMemo(() => buildTrackRecordData(filteredTrades, getResult), [filteredTrades]);
  const trPages        = useMemo(() => paginateRows(trData.rows), [trData]);
  const hasExecuted    = trData.counts.total > 0;

  function handleGenerate() {
    if (!filteredTrades.length) { setError("No hay trades en el período seleccionado."); return; }
    if (selectedType === "trackrecord" && !hasExecuted) { setError("No hay trades ejecutados en el período seleccionado."); return; }
    setError(null);
    let content = "";
    if (selectedType === "trackrecord") content = "[[TRACKRECORD]]";
    if (selectedType === "metricas") content = buildMetricasReport(stats, filteredTrades, periodLabel);
    if (selectedType === "mental")   content = buildMentalReport(filteredTrades, periodLabel);
    if (selectedType === "edge")     content = buildEdgeReport(stats, filteredTrades, periodLabel);
    setGeneratedContent(content);
    setActiveReport(selectedType);
    setTimeout(() => previewRef.current?.scrollIntoView({ behavior:"smooth", block:"start" }), 100);
  }

  // Captura el reporte activo como lista de canvas (1 por página)
  async function captureReport(scale) {
    if (activeReport === "trackrecord") {
      const nodes = [...trExportRef.current.querySelectorAll(".tr-page")];
      const out = [];
      for (const n of nodes) out.push(await captureNode(n, { scale, backgroundColor:"#ffffff" }));
      return out;
    }
    return [await captureNode(mdExportRef.current, { scale, backgroundColor:G.surface })];
  }

  async function handleDownloadPDF() {
    if (!generatedContent) return;
    setDownloading("pdf");
    try {
      if (activeReport === "trackrecord") {
        // Hoja visual: una página por cada bloque de la tabla, con la misma proporción que la imagen
        const canvases = await captureReport(2);
        await canvasesToPDF(canvases, reportFileName(activeReport, periodLabel, "pdf"));
      } else {
        await generatePDF(generatedContent, activeReport, periodLabel);
      }
    }
    catch (e) { setError("Error al generar PDF: " + e.message); }
    finally { setDownloading(null); }
  }

  async function handleDownloadImage() {
    if (!generatedContent) return;
    setDownloading("img");
    try {
      const canvases = await captureReport(2);
      // Una imagen por hoja: 2 hojas → 2 PNG (_p1, _p2…)
      for (let i = 0; i < canvases.length; i++) {
        const suffix = canvases.length > 1 ? `_p${i + 1}` : "";
        await downloadCanvasPNG(canvases[i], reportFileName(activeReport, periodLabel, "png").replace(/\.png$/, `${suffix}.png`));
        if (i < canvases.length - 1) await new Promise(r => setTimeout(r, 400));
      }
    }
    catch (e) { setError("Error al generar la imagen: " + e.message); }
    finally { setDownloading(null); }
  }

  function renderContent(content) {
    const elements = []; let key = 0;
    content.split('\n').forEach(line => {
      if (line.startsWith('## ')) {
        elements.push(<div key={key++} style={{ marginTop:24, marginBottom:10 }}><div style={{ background:"rgba(0,200,150,0.06)", border:`1px solid ${G.accent}33`, borderRadius:8, padding:"10px 16px" }}><div style={{ fontSize:14, fontWeight:500, color:G.accent, fontFamily:G.fontDisplay }}>{line.replace('## ','')}</div></div></div>);
      } else if (line.startsWith('### ')) {
        elements.push(<div key={key++} style={{ marginTop:18, marginBottom:8 }}><div style={{ fontSize:12, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay, paddingBottom:6, borderBottom:`1px solid ${G.border}` }}>{line.replace('### ','')}</div></div>);
      } else if (line.startsWith('[[SEQ:') && line.endsWith(']]')) {
        // Graphical trade sequence blocks
        const raw = line.slice(6,-2);
        const items = raw ? raw.split(',').map(s => { const [pair,tag,r] = s.replace('✓','').split('|'); return { pair, tag, r, valid: s.includes('✓') }; }) : [];
        const tagCol = t => t==="W"?G.accent:t==="L"?G.red:"#9ca3af";
        elements.push(
          <div key={key++} style={{ display:"flex", flexWrap:"wrap", gap:6, margin:"8px 0 12px" }}>
            {items.map((item,i) => (
              <div key={i} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, background:G.surfaceAlt, border:`1px solid ${tagCol(item.tag)}44`, borderRadius:7, padding:"6px 8px", minWidth:52 }}>
                <span style={{ fontSize:8, color:G.textSec, fontFamily:G.fontMono, fontWeight:500, whiteSpace:"nowrap", overflow:"hidden", maxWidth:48, textOverflow:"ellipsis" }}>{item.pair}</span>
                <div style={{ width:22, height:22, borderRadius:"50%", background:`${tagCol(item.tag)}22`, border:`2px solid ${tagCol(item.tag)}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:8, color:tagCol(item.tag), fontWeight:500 }}>{item.tag}</div>
                <span style={{ fontSize:8, color:tagCol(item.tag), fontFamily:G.fontMono, fontWeight:500 }}>{item.r}</span>
              </div>
            ))}
            {items.length===0 && <span style={{fontSize:10,color:G.textMuted}}>Sin datos</span>}
          </div>
        );
      } else if (line.startsWith('- ') || line.startsWith('• ')) {
        const text = line.replace(/^[-•]\s*/,'');
        elements.push(<div key={key++} style={{ display:"flex", gap:8, marginBottom:4, paddingLeft:8 }}><span style={{ color:G.accent, flexShrink:0, fontSize:10 }}>▸</span><span style={{ fontSize:11, color:G.textSec, lineHeight:1.6 }} dangerouslySetInnerHTML={{ __html: text.replace(/\*\*([^*]+)\*\*/g,`<strong style="color:${G.textPrimary}">$1</strong>`) }}/></div>);
      } else if (line.trim() === '') {
        elements.push(<div key={key++} style={{ height:6 }}/>);
      } else {
        elements.push(<p key={key++} style={{ fontSize:11, color:G.textSec, lineHeight:1.7, marginBottom:4 }} dangerouslySetInnerHTML={{ __html: line.replace(/\*\*([^*]+)\*\*/g,`<strong style="color:${G.textPrimary}">$1</strong>`) }}/>);
      }
    });
    return elements;
  }

  return (
    <div className="fade-up" style={{ maxWidth:900, margin:"0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontFamily:G.fontUI, fontSize:22, fontWeight:500, letterSpacing:"-0.03em", marginBottom:4 }}>Reportes</h1>
        <p style={{ fontSize:11, color:G.textSec }}>Genera y descarga reportes en PDF o imagen de tus datos de trading</p>
      </div>

      {/* 1. Período */}
      <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:20, marginBottom:14 }}>
        <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.14em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:14 }}>1. Seleccionar Período</div>
        <div style={{ marginBottom:12 }}>
          <TFSelector value={reportTf} onChange={v => { setReportTf(v); setGeneratedContent(null); }} options={REPORT_TF_OPTS}/>
        </div>
        <PeriodSelector tf={reportTf} periodId={reportPeriod} onChange={p => { setReportPeriod(p); setGeneratedContent(null); }} trades={trades}/>
        {!filteredTrades.length && reportPeriod && (
          <div style={{ marginTop:12, padding:"10px 14px", background:G.redDim, border:`1px solid ${G.red}33`, borderRadius:8, fontSize:11, color:G.red }}>
            ⚠ No hay trades en el período seleccionado.
          </div>
        )}
      </div>

      {/* 2. Tipo de reporte */}
      <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:20, marginBottom:14 }}>
        <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.14em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:14 }}>2. Tipo de Reporte</div>
        <ReportTypeGallery types={REPORT_TYPES} selected={selectedType}
          onSelect={id => { setSelectedType(id); setGeneratedContent(null); setError(null); }}/>
        {selectedType === "trackrecord" && (
          <div style={{ marginTop:14, display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
            <label style={{ fontSize:10, color:G.textSec, letterSpacing:"0.08em", textTransform:"uppercase", fontFamily:G.fontDisplay }}>Nombre en el reporte</label>
            <input value={traderName} onChange={e => { setTraderName(e.target.value); }} maxLength={40} placeholder="Tu nombre o marca"
              style={{ flex:"1 1 180px", minWidth:0, background:G.bg, border:`1px solid ${G.border}`, borderRadius:7, padding:"8px 10px", color:G.textPrimary, fontSize:12, fontFamily:G.fontUI, outline:"none" }}/>
          </div>
        )}
      </div>

      {/* 3. Generar */}
      <button
        onClick={handleGenerate}
        disabled={!filteredTrades.length}
        style={{ width:"100%", background:G.accent, color:G.bg, border:"none", borderRadius:10, padding:"14px 24px", cursor:!filteredTrades.length?"not-allowed":"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:13, display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginBottom:20, opacity:!filteredTrades.length?0.5:1 }}>
        <span>📄</span> Generar Reporte
      </button>

      {/* Error */}
      {error && (
        <div style={{ background:G.redDim, border:`1px solid ${G.red}44`, borderRadius:10, padding:"14px 18px", marginBottom:16, fontSize:11, color:G.red }}>{error}</div>
      )}

      {/* Reporte generado */}
      {generatedContent && (
        <div ref={previewRef} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, overflow:"hidden", marginBottom:24 }}>
          <div style={{ background:"rgba(0,200,150,0.06)", borderBottom:`1px solid ${G.border}`, padding:"16px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, flexWrap:"wrap" }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ fontSize:20 }}>{REPORT_TYPES.find(r=>r.id===activeReport)?.icon}</span>
              <div>
                <div style={{ fontSize:13, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay }}>{REPORT_TYPES.find(r=>r.id===activeReport)?.label}</div>
                <div style={{ fontSize:10, color:G.textSec }}>Período: <span style={{ color:G.accent }}>{periodLabel}</span> · {filteredTrades.length} registros</div>
              </div>
            </div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              <button onClick={handleDownloadPDF} disabled={!!downloading}
                style={{ background:G.accent, color:G.bg, border:"none", borderRadius:8, padding:"9px 16px", cursor:downloading?"wait":"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:11, display:"flex", alignItems:"center", gap:6, opacity:downloading&&downloading!=="pdf"?0.6:1 }}>
                {downloading==="pdf" ? "⟳ Generando..." : "⬇ Descargar PDF"}
              </button>
              <button onClick={handleDownloadImage} disabled={!!downloading}
                style={{ background:`${G.accent}14`, color:G.accent, border:`1px solid ${G.accent}66`, borderRadius:8, padding:"9px 16px", cursor:downloading?"wait":"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:11, display:"flex", alignItems:"center", gap:6, opacity:downloading&&downloading!=="img"?0.6:1 }}>
                {downloading==="img" ? "⟳ Generando..." : "🖼 Descargar Imagen"}
              </button>
            </div>
          </div>
          {activeReport === "trackrecord" ? (
            <div style={{ padding:16, background:G.surfaceAlt }}>
              <ScaledPages pageW={TR_PAGE_W} pageH={TR_PAGE_H} count={trPages.length}>
                {trPages.map((rows, i) => (
                  <TrackRecordPage key={i} data={trData} rows={rows} pageIndex={i} totalPages={trPages.length} traderName={traderName.trim() || "Trading Journal"} tf={reportTf} periodName={periodDisplayName(reportTf, reportPeriod)}/>
                ))}
              </ScaledPages>
            </div>
          ) : (
            <div style={{ padding:"20px 24px", maxHeight:700, overflowY:"auto" }}>
              {renderContent(generatedContent)}
            </div>
          )}
        </div>
      )}

      {/* Placeholder */}
      {!generatedContent && (
        <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:12, padding:"40px 24px", textAlign:"center" }}>
          <div style={{ fontSize:40, marginBottom:12 }}>📄</div>
          <div style={{ fontSize:13, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay, marginBottom:8 }}>Tu reporte aparecerá aquí</div>
          <div style={{ fontSize:11, color:G.textSec, lineHeight:1.6 }}>Selecciona período y tipo, luego presiona <strong style={{ color:G.accent }}>Generar Reporte</strong></div>
        </div>
      )}

      {/* Nodos ocultos a tamaño real, usados solo para exportar a imagen/PDF */}
      {generatedContent && (
        <div aria-hidden="true" style={{ position:"absolute", left:-10000, top:0, pointerEvents:"none" }}>
          {activeReport === "trackrecord" ? (
            <div ref={trExportRef} style={{ width:TR_PAGE_W }}>
              {trPages.map((rows, i) => (
                <TrackRecordPage key={i} data={trData} rows={rows} pageIndex={i} totalPages={trPages.length} traderName={traderName.trim() || "Trading Journal"} tf={reportTf} periodName={periodDisplayName(reportTf, reportPeriod)}/>
              ))}
            </div>
          ) : (
            <div ref={mdExportRef} style={{ width:860, background:G.surface, fontFamily:G.fontUI }}>
              <div style={{ background:"rgba(0,200,150,0.06)", borderBottom:`1px solid ${G.border}`, padding:"18px 24px", display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:22 }}>{REPORT_TYPES.find(r=>r.id===activeReport)?.icon}</span>
                <div>
                  <div style={{ fontSize:15, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay }}>{REPORT_TYPES.find(r=>r.id===activeReport)?.label}</div>
                  <div style={{ fontSize:11, color:G.textSec }}>Período: <span style={{ color:G.accent }}>{periodLabel}</span> · {filteredTrades.length} registros</div>
                </div>
              </div>
              <div style={{ padding:"20px 24px 28px" }}>{renderContent(generatedContent)}</div>
            </div>
          )}
        </div>
      )}

      {/* 4. Export / Import */}
      <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:20, marginTop:14 }}>
        <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.14em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:14 }}>4. Exportar / Importar Datos</div>
        <p style={{ fontSize:11, color:G.textMuted, marginBottom:16, lineHeight:1.6 }}>Exporta todos tus trades para respaldo o migración a una cuenta autenticada. Importa datos desde una exportación previa.</p>
        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          <button onClick={()=>setExportModal(true)}
            style={{ display:"flex", alignItems:"center", gap:8, background:`${G.accent}14`, border:`1px solid ${G.accent}55`, color:G.accent, borderRadius:9, padding:"11px 20px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>
            ↓ Export Data
          </button>
          <button onClick={()=>{ setImportFeedback(null); setImportModal(true); }}
            style={{ display:"flex", alignItems:"center", gap:8, background:`${G.blue}14`, border:`1px solid ${G.blue}55`, color:G.blue, borderRadius:9, padding:"11px 20px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>
            ↑ Import Data
          </button>
        </div>
        {importFeedback && (
          <div style={{ marginTop:14, padding:"10px 14px", background:importFeedback.ok?`${G.accent}12`:`${G.red}12`, border:`1px solid ${importFeedback.ok?G.accent:G.red}44`, borderRadius:8, fontSize:11, color:importFeedback.ok?G.accent:G.red, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            {importFeedback.ok?"✓":"⚠"} {importFeedback.msg}
            <button onClick={()=>setImportFeedback(null)} style={{ background:"none", border:"none", cursor:"pointer", color:G.textMuted, fontSize:14 }}>×</button>
          </div>
        )}
      </div>
    </div>
  );
}
// Opciones estables fuera del componente — un objeto inline dentro del
// componente sería nuevo en cada render y podría causar re-ejecuciones.
const TRADES_OPTIONS = USE_SUPABASE
  ? {}
  : { useSample: true, sampleData: SAMPLE };

// ─────────────────────────────────────────────────────────────────────────────
// BRIDGE xPlannation ↔ Doers (postMessage)
// ─────────────────────────────────────────────────────────────────────────────
// No existía ningún bridge previo en este repo (sin BRIDGE_CHANNEL/VERSION,
// sin listener de "message", sin postToDoersJournal/readBridgeMessage) — se
// buscó explícitamente y no hay rastro de nada así en src/. Este es el
// primer contrato definido para esta comunicación; si xPlannation ya tiene
// su propio envelope de bridge para otra integración (Stats), este debe
// ajustarse para calzar exactamente con ese formato en vez de este.
//
// channel/version existen para que el listener pueda ignorar con seguridad
// cualquier otro postMessage que llegue a la página (extensiones del
// navegador, otros widgets, etc.) sin depender solo del "type".
const BRIDGE_CHANNEL = "xplannation-doers-bridge";
const BRIDGE_VERSION = 1;

// Origen permitido de xPlannation para validar mensajes entrantes. NO se usa
// "*" en ningún punto del bridge (ni al validar, ni al responder — la
// respuesta usa el origin real del mensaje ya validado, ver
// sendTradeSaved()).
//
// ⚠️ ACCIÓN REQUERIDA: no existe en este repo ninguna constante ya definida
// con el dominio real de xPlannation (se revisó .env.example, vite.config.js
// y todo src/ — no aparece). El valor de abajo es un placeholder que debe
// reemplazarse por el dominio de producción real de xPlannation, o mejor
// aún, configurarse vía variable de entorno VITE_XPLANNATION_ORIGIN en
// .env.local (mismo patrón que VITE_SUPABASE_URL). Mientras esto no apunte
// al dominio correcto, trade:open-form será ignorado silenciosamente por
// diseño (fail-closed, no fail-open).
const XPLANNATION_ORIGIN =
  import.meta.env.VITE_XPLANNATION_ORIGIN || "https://REPLACE-WITH-XPLANNATION-ORIGIN";

const VALID_STARS = [1,2,3,4,5].filter(n => n >= VALID_MIN_STARS);
// Sub-vistas de Stats; la primera es la predeterminada.
const STATS_VIEWS = [{ id:"sistema", label:"Sistema" }, { id:"ejecutor", label:"Ejecutor" }, { id:"mental", label:"Estado Mental" }];

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function App() {
  // ── Settings (persisted) ─────────────────────────────────────────────────
  const saved = loadSettings();
  const [theme, _setTheme] = useState(saved.theme || "dark");
  const [lang,  _setLang]  = useState(saved.lang  || "es");

  function setTheme(v) { _setTheme(v); saveSettings({ ...loadSettings(), theme:v }); }
  function setLang(v)  { _setLang(v);  saveSettings({ ...loadSettings(), lang:v  }); }

  // Translation helper
  const T = useCallback((key) => {
    const entry = TRANSLATIONS[key];
    if (!entry) return key;
    return entry[lang] || entry.es || key;
  }, [lang]);

  // Reactive design tokens — update G module-level var so all components read it
  const tokens = useMemo(() => makeTokens(theme), [theme]);
  // Mutate the module-level G so child components (which close over G) see updates
  Object.assign(G, tokens);

  const STYLE = useMemo(() => makeStyle(tokens), [tokens]);

  const {
    trades: allTrades, loading, error, syncing,
    addTrade:    addTradeAsync,
    updateTrade: updateTradeAsync,
    deleteTrade: deleteTradeAsync,
    seedFromSample, reload,
  } = useTrades(TRADES_OPTIONS);
  // «No entry» = el setup no tuvo oportunidad de darse: se conserva en el journal (tabla, documento, modal) pero NO es un trade
  // válido ni un «no ejecutado»: no entra en estadísticas, reportes, missed/avoided ni tasa de ejecución. `trades` = solo los válidos.
  const trades = useMemo(() => allTrades.filter(t => t.ejecucion !== "no_entry"), [allTrades]);

  // ── UI state ──────────────────────────────────────────────────────────────
  // La pestaña activa sale de la URL (ver src/routes.js).
  const routerLocation = useLocation(), { pathname } = routerLocation;
  const navigate = useNavigate();
  const tab = parsePath(pathname).tab;
  // Lee window.location para no depender de un pathname antiguo dentro de efectos.
  const { search } = useLocation();
  useOverlayHost();   // coordina Atrás con modales y paneles
  // Al volver a una sección se abre donde se dejó (si no caducó); tocar la activa va a su inicio.
  const sectionPath = id => {
    const p = window.location.pathname + window.location.search;
    const saved = freshUI(id)?.path;
    return parsePath(window.location.pathname).tab === id || !saved || parsePath(saved.split("?")[0]).tab !== id ? PATHS[id] : saved;
  };
  const setTab = id => { const to = sectionPath(id); if (window.location.pathname + window.location.search !== to) navigate(to); };
  const [epoch, setEpoch] = useState(0);   // remonta la sección cuando caduca con la app en segundo plano
  const entered = useRef(null);
  if (tab && entered.current !== tab) { enterSection(tab); entered.current = tab; }  // descarta el estado caducado antes de montar
  useEffect(() => { if (pathname === "/") navigate(sectionPath(getLastSection() || "dashboard"), { replace:true }); }, [pathname, navigate]);
  useEffect(() => {   // abandonar, latido y reanudar
    if (!tab) return;
    enterSection(tab); setLastSection(tab);
    const beat = setInterval(() => touchSection(tab), 30000);
    const onVis = () => {
      if (document.visibilityState === "hidden") return leaveSection(tab);
      if (!freshUI(tab)) { dropUI(tab); freeBacktesting(); navigate(PATHS[tab], { replace:true }); setEpoch(e => e + 1); } // pasaron más de 30 min
      enterSection(tab);
    };
    document.addEventListener("visibilitychange", onVis); window.addEventListener("pagehide", onVis);
    return () => { clearInterval(beat); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pagehide", onVis); leaveSection(tab); };
  }, [tab]);
  useEffect(() => { if (tab) setUI(tab, { path:pathname + search }); }, [tab, pathname, search]);
  // ── Ciclo de vida de Backtesting ──────────────────────────────────────────
  // Al salir a otra sección se conserva MONTADO pero oculto (display:none, sin gestos ni listeners globales) y con sus datos en
  // lib/backtestingStore: al volver es la misma interfaz, sin reconstruir ni consultar de nuevo. Es la única sección con este
  // trato porque es la que tiene contexto profundo (sesión → trade → pestaña → scroll). El resto sigue montándose al entrar.
  //  · Contexto vigente (< 30 min fuera): se muestra tal cual.
  //  · Caducado: al entrar se descarta y se empieza por la página principal; pasado el plazo sin volver, se desmonta y libera la memoria.
  // La caducidad solo libera MEMORIA de interfaz y de caché: no borra trades, sesiones, Rules, Threads ni borradores (DRAFT_TTL propio).
  const [btMounted, setBtMounted] = useState(false);
  const [btEpoch, setBtEpoch] = useState(0);
  const btLoc = useRef(null), btLive = useRef(false), btLeftAt = useRef(null);
  if (tab === "backtesting") btLoc.current = routerLocation;
  const showBt = tab === "backtesting" || btMounted;
  const releaseBacktestingMemory = () => { releaseBacktestingData(); resetViews(); };
  const freeBacktesting = () => {   // libera memoria; si Backtesting no está a la vista, además se desmonta
    releaseBacktestingMemory();
    if (tab !== "backtesting") { btLoc.current = null; btLive.current = false; setBtMounted(false); }
  };
  useEffect(() => { if (tab === "backtesting") return () => { btLeftAt.current = Date.now(); }; }, [tab]);   // cuándo se salió
  useLayoutEffect(() => {   // al entrar: ¿el contexto que quedó montado ya caducó?
    if (tab !== "backtesting") return;
    const away = btLeftAt.current; btLeftAt.current = null;
    if (btLive.current && away && Date.now() - away > TTL) {
      releaseBacktestingMemory(); setBtEpoch(e => e + 1);
      if (parsePath(window.location.pathname).sessionId) navigate(PATHS.backtesting, { replace:true });
    }
    btLive.current = true; setBtMounted(true);
  }, [tab]);
  useEffect(() => {   // sin volver en 30 min: se desmonta y se libera
    if (tab === "backtesting" || !btMounted) return;
    const t = setTimeout(freeBacktesting, TTL);
    return () => clearTimeout(t);
  }, [tab, btMounted]);

  useEffect(() => {   // scroll de cada pantalla (Backtesting gestiona el suyo por vista: lib/viewScroll)
    if (!tab || tab === "backtesting") return;
    let timer;
    const rec = () => { clearTimeout(timer); timer = setTimeout(() => setUI(tab, s => ({ scroll:{ ...s.scroll, [pathname]:Math.round(window.scrollY) } })), 200); };
    window.addEventListener("scroll", rec, { passive:true });
    return () => { clearTimeout(timer); window.removeEventListener("scroll", rec); };
  }, [tab, pathname]);
  useEffect(() => restoreScroll(tab === "backtesting" ? undefined : freshUI(tab)?.scroll?.[pathname]), [tab]);
  // Sub-vista de Stats: vive en la URL (?view=). Period y Account son estado de App, así que no cambian al alternar.
  const viewParam = new URLSearchParams(search).get("view");
  const statsView = STATS_VIEWS.some(v => v.id === viewParam) ? viewParam : STATS_VIEWS[0].id;
  const setStatsView = id => navigate(id === STATS_VIEWS[0].id ? PATHS.analisis : `${PATHS.analisis}?view=${id}`, { replace:true, state:routerLocation.state });
  const [tf,         setTf]        = useState("monthly");
  const [tfPeriod,   setTfPeriod]  = useState("");
  const [account,    setAccount]   = useState(() => loadSettings().account || "main");
  const [avatar,     setAvatarState] = useState(loadAvatar);
  const setAvatar = v => { setAvatarState(v); saveAvatar(v); };
  const [profileOpen, setProfileOpen] = useState(false);
  const [addOpen,    setAddOpen]   = usePersistentState("trades", "addOpen", false);
  const [editTrade,  setEditTrade] = usePersistentState("trades", "editTrade", null);
  // Contexto del bridge con xPlannation: solo tiene valor cuando el
  // formulario de Nuevo Trade fue abierto por un "trade:open-form" válido
  // recibido por postMessage. Mientras sea null, todo el flujo de Nuevo
  // Trade se comporta exactamente igual que hoy (ver 8. NO CAMBIAR EL FLUJO
  // NORMAL). Guarda también la window/origin de donde vino el mensaje, para
  // poder responder exactamente a ese remitente en trade:saved sin
  // necesidad de asumir window.parent.
  const [bridgeContext, setBridgeContext] = useState(null); // { context, sourceWindow, sourceOrigin } | null
  const [opError,    setOpError]   = useState(null);  // errores de CRUD
  const [dayOpen,    setDayOpen]   = useState(null);  // "YYYY-MM-DD" del modal del día
  const [newDate,    setNewDate]   = useState(null);  // fecha precargada en Nuevo Trade
  const [docTradeId, setDocTradeId] = useState(null);  // trade real abierto en su documento
  const [ovUnit, setOvUnit] = useState("R");            // toggle R/USD del Overview (gráfico + tarjetas)
  const [tradesPreset, setTradesPreset] = useState(null); // filtro que llega desde el Overview (p. ej. una sesión)
  const [tradesFilters, setTradesFilters] = useState({});   // chips de la tabla de Trades
  const jumpToTable = useRef(false);
  const [docTab, setDocTab] = useState("data");        // pestaña del documento abierto (Detalles / Thread): se conserva al cambiar de sección
  const docInnerScroll = useRef(0);                  // scroll dentro del documento, para devolverte donde lo dejaste
  const [docIds, setDocIds] = useState([]);            // orden de la lista desde la que se abrió (paso entre trades)
  const docScroll = useRef(0);
  // Toast temporal tras una operación exitosa sobre un trade — el usuario se
  // queda dentro de Doers después de Registrar (xPlannation ya no cierra el
  // Dashboard automáticamente), así que necesita una señal visual clara,
  // no permanente, de que la operación sí ocurrió. Un único mecanismo,
  // reutilizado por addTrade (éxito) y deleteTrade (éxito) — ver
  // showToast() más abajo — nunca un segundo sistema de notificación.
  //
  // "visible" → "closing" → "hidden" en vez de un simple booleano: la barra
  // de progreso se consume durante "visible" (duración = TOAST_VISIBLE_MS,
  // vía la animación CSS toastDrain), luego pasamos a "closing" para el
  // fade-out (TOAST_FADE_MS, vía la clase .closing) antes de desmontar del
  // todo. toastKey fuerza un remount del toast completo en cada trigger —
  // si el usuario dispara una segunda operación mientras el toast anterior
  // sigue visible, la barra de progreso reinicia limpiamente desde 100%
  // en vez de intentar reiniciar una animación CSS ya en curso sobre el
  // mismo nodo del DOM.
  const [toastPhase,   setToastPhase]   = useState("hidden"); // "hidden" | "visible" | "closing"
  const [toastMessage, setToastMessage] = useState("");
  const [toastKey,     setToastKey]     = useState(0);
  const toastTimersRef = useRef([]);
  useEffect(() => () => toastTimersRef.current.forEach(clearTimeout), []); // limpieza si App llegara a desmontarse
  const [trendHovered,  setTrendHovered]  = useState(null);
  const [seqOpen,       setSeqOpen]       = useState(false);
  const [profileInfo,   setProfileInfo]   = useState(null); // { title, formula, desc }
  const [setupModal,    setSetupModal]    = useState(null);
  const [confModal,     setConfModal]     = useState(null);
  const [validezModal,  setValidezModal]  = useState(null);
  const [rDistModal,    setRDistModal]    = useState(null);
  const [expTimeModal,  setExpTimeModal]  = useState(null);
  const [execDetails,   setExecDetails]   = useState(false); // { label, count, pct } // { setup, wr, pnl, r, total }
  const [exportModal,   setExportModal]   = useState(false);
  const [importModal,   setImportModal]   = useState(false);
  const [importConfirm, setImportConfirm] = useState(null); // { trades, source }
  const [importFeedback,setImportFeedback]= useState(null); // { ok, msg }
  const [importLoading, setImportLoading] = useState(false);
  const [importMapping, setImportMapping] = useState(null); // { csvHeaders, rows, mapping, saveMapping }
  const [savedMappings, setSavedMappings] = useState(() => { try { return JSON.parse(localStorage.getItem("doersx_col_mappings")||"{}"); } catch{ return {}; } });
  // Modales de métricas e importación/exportación: Atrás los cierra antes de cambiar de sección.
  useOverlay(!!setupModal, () => setSetupModal(null));
  useOverlay(!!confModal, () => setConfModal(null));
  useOverlay(!!validezModal, () => setValidezModal(null));
  useOverlay(!!rDistModal, () => setRDistModal(null));
  useOverlay(!!expTimeModal, () => setExpTimeModal(null));
  useOverlay(!!profileInfo, () => setProfileInfo(null));
  useOverlay(execDetails, () => setExecDetails(false));
  useOverlay(exportModal, () => setExportModal(false));
  useOverlay(importModal && !importConfirm, () => setImportModal(false));
  useOverlay(!!importMapping, () => setImportMapping(null));
  useOverlay(!!importConfirm, () => setImportConfirm(null));

  // ── Bridge: recibir "trade:open-form" desde xPlannation ────────────────────
  // Un solo listener por vida del componente App (deps: [] — nunca se vuelve
  // a registrar en cada render, evita duplicados). Validación estricta y en
  // orden, fail-closed en cualquier paso: origin exacto (nunca "*"), fuente
  // de la ventana, canal/versión del bridge, y forma mínima del contexto.
  useEffect(() => {
    function handleBridgeMessage(event) {
      // 1) Origin exacto — el primer y más importante filtro. Sin esto,
      //    cualquier pestaña/sitio podría abrir el formulario de Doers.
      if (event.origin !== XPLANNATION_ORIGIN) return;

      // 2) event.source cuando sea posible: Doers se embebe como iframe
      //    dentro de xPlannation, así que el remitente legítimo es el
      //    documento padre. En un iframe, event.source === window.parent.
      //    (Se compara contra window.parent en vez de exigir que exista un
      //    parent distinto de window, para no romper el flujo normal si
      //    Doers se abre standalone durante desarrollo — en ese caso nunca
      //    va a llegar un trade:open-form real de todos modos.)
      if (event.source !== window.parent) return;

      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      // 3) Envelope del bridge — canal y versión, no solo el "type".
      if (msg.channel !== BRIDGE_CHANNEL) return;
      if (msg.version !== BRIDGE_VERSION) return;
      if (msg.type !== "trade:open-form") return;

      // 4) Forma mínima del contexto — source/postId siempre; subtemaId
      //    solo si source === "subtema". Si no calza, se ignora el mensaje
      //    completo en vez de abrir el formulario sin contexto confiable.
      //    `postUrl` (opcional) viaja dentro de este mismo `context` sin
      //    necesidad de validación aparte — solo se usa, si es un string,
      //    para precargar el campo Link (ver el render de <TradeForm> más
      //    abajo); su ausencia o un tipo inesperado simplemente deja el
      //    campo vacío, nunca bloquea la apertura del formulario.
      const context = msg.context;
      const validPost    = context && context.source === "post"    && typeof context.postId === "string" && context.postId;
      const validSubtema  = context && context.source === "subtema" && typeof context.postId === "string" && context.postId && typeof context.subtemaId === "string" && context.subtemaId;
      if (!validPost && !validSubtema) return;

      setBridgeContext({ context, sourceWindow: event.source, sourceOrigin: event.origin });
      setTab("trades");
      setEditTrade(null);
      setAddOpen(true);
    }

    window.addEventListener("message", handleBridgeMessage);
    return () => window.removeEventListener("message", handleBridgeMessage);
  }, []);

  // ── Bridge: red de seguridad — nunca dejar un bridgeContext "colgado" ──────
  // Si el formulario se cierra por CUALQUIER camino (× Cancelar, el propio
  // botón "+ Nuevo Trade" actuando como toggle, guardado exitoso) sin que
  // ese cierre haya limpiado bridgeContext explícitamente, esto lo limpia
  // igual. Sin esto, una sesión de Nuevo Trade abierta manualmente DESPUÉS
  // de cancelar una que vino de xPlannation heredaría el contexto viejo y
  // dispararía trade:saved para un trade que el usuario creó por su cuenta.
  useEffect(() => {
    if (!addOpen && bridgeContext) setBridgeContext(null);
  }, [addOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const wideNav = useWideNav();
  const TABS = [
    {id:"dashboard", label:T("Overview")},
    {id:"trades",    label:T("Trades")},
    {id:"analisis",  label:T("Stats")},
    {id:"analytics", label:T("Analytics")},
    {id:"reportes",  label:T("Reportes")},
    {id:"backtesting", label:"Backtesting"},
  ];
  // Mock accounts — trades are not tagged by account yet, so this is UI-only.
  const ACCOUNTS = [
    {id:"main",   label:"Main · Live",   sub:"Cuenta principal"},
    {id:"funded", label:"Funded",        sub:"Prop firm"},
    {id:"demo",   label:"Demo",          sub:"Práctica"},
  ];
  function changeAccount(id) { setAccount(id); saveSettings({ ...loadSettings(), account:id }); }

  // Sincroniza el período seleccionado cuando cambia el timeframe
  // IMPORTANTE: no depende de `trades` directamente para evitar re-fetch loop.
  // Solo se recalcula cuando cambia tf/analTf o cuando trades pasa de vacío a poblado.
  const tradesLoadedRef = useRef(false);
  const skipTfResetRef = useRef(false);
  function pickPeriod(t, id) { if (t !== tf) skipTfResetRef.current = true; setTf(t); setTfPeriod(id); }
  useEffect(() => {
    if (skipTfResetRef.current) { skipTfResetRef.current = false; return; }
    if (!trades.length && tradesLoadedRef.current) return; // ya inicializado, no resetear
    if (trades.length) tradesLoadedRef.current = true;
    const opts = buildPeriodOptions(tf, trades);
    setTfPeriod(opts.length ? opts[0].id : "");
  }, [tf]); // eslint-disable-line react-hooks/exhaustive-deps

  // Carga inicial de periodo cuando llegan los trades por primera vez
  const tfInitRef   = useRef(false);
  useEffect(() => {
    if (!trades.length) return;
    if (!tfInitRef.current) {
      tfInitRef.current = true;
      const opts = buildPeriodOptions(tf, trades);
      setTfPeriod(opts.length ? opts[0].id : "");
    }
  }, [trades.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Si el periodo elegido deja de tener datos (p. ej. al eliminar el último trade), pasa al más reciente.
  useEffect(() => {
    if (!trades.length || tf === "alltime" || !tfPeriod) return;
    const opts = buildPeriodOptions(tf, trades);
    if (opts.length && !opts.some(o => o.id === tfPeriod)) setTfPeriod(opts[0].id);
  }, [trades]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = new Date("2026-05-07");
  const latestDate = useMemo(() => { if(!trades.length)return now; return new Date([...trades].sort((a,b)=>new Date(b.date)-new Date(a.date))[0].date); }, [trades]);
  const curYr=latestDate.getFullYear(), curMon=latestDate.getMonth();
  const currentMonthTrades = useMemo(() => trades.filter(t=>{const[yr,mo]=t.date.split("-").map(Number);return yr===curYr&&(mo-1)===curMon;}), [trades,curYr,curMon]);
  const filteredTrades = useMemo(() => filterByPeriod(trades,tf,tfPeriod), [trades,tf,tfPeriod]);
  const stats          = useMemo(() => calcStats(filteredTrades), [filteredTrades]);
  const analTrades     = useMemo(() => [...filteredTrades].sort(chronoCmp), [filteredTrades]); // corte del período global, en orden cronológico

  function groupByKey(arr,key,onlyExec=true){const m={};arr.filter(t=>onlyExec?t.ejecutado:true).forEach(t=>{const k=t[key]||"Otro";if(!m[k])m[k]={wins:0,losses:0,total:0,pnl:0,r:0};const r=getResult(t);if(r==="Win")m[k].wins++;else if(r==="Loss")m[k].losses++;m[k].total++;m[k].pnl+=t.pnl;m[k].r+=t.rr;});return Object.entries(m).sort(([,a],[,b])=>b.pnl-a.pnl).map(([label,d])=>({label,...d}));}

  const confAnalysis=useMemo(()=>{const c={cb:{wins:0,losses:0,total:0,pnl:0,r:0},dc:{wins:0,losses:0,total:0,pnl:0,r:0},both:{wins:0,losses:0,total:0,pnl:0,r:0}};analTrades.filter(t=>t.validez>=VALID_MIN_STARS).forEach(t=>{const hasCB=(t.confluencias||[]).includes("Candle Bias");const hasDC=(t.confluencias||[]).includes("Daily Cycle");const add=key=>{const r=getSysResult(t);if(r==="Win")c[key].wins++;else if(r==="Loss")c[key].losses++;c[key].total++;c[key].pnl+=t.pnl;c[key].r+=t.rr;};if(hasCB&&hasDC){add("both");add("cb");add("dc");}else if(hasCB)add("cb");else if(hasDC)add("dc");});return[{label:"Candle Bias",...c.cb},{label:"Daily Cycle",...c.dc},{label:"Ambos",...c.both}].filter(d=>d.total>0);},[analTrades]);
  const validAnalysis=useMemo(()=>[1,2,3,4,5].map(n=>{const vt=analTrades.filter(t=>t.validez===n);return{n,total:vt.length,wins:vt.filter(t=>getSysResult(t)==="Win").length,losses:vt.filter(t=>getSysResult(t)==="Loss").length,pnl:vt.reduce((s,t)=>s+t.pnl,0),r:vt.reduce((s,t)=>s+t.rr,0)};}).filter(d=>d.total>0),[analTrades]);
  const dayStats  =useMemo(()=>statsByDayOfWeek(trades),[trades]);
  const weekStats =useMemo(()=>statsByWeekOfMonth(trades),[trades]);
  const monthStats=useMemo(()=>statsByMonth(trades),[trades]);
  const monthlySeqs=useMemo(()=>{const m={};analTrades.filter(t=>t.ejecutado).forEach(t=>{const[yr,mo]=t.date.split("-").map(Number);const mon=mo-1;const k=`${yr}-${String(mon).padStart(2,"0")}`;if(!m[k])m[k]={label:`${MESES_ES[mon]} ${yr}`,trades:[]};m[k].trades.push(t);});return Object.entries(m).sort(([a],[b])=>a>b?1:-1).map(([,v])=>v);},[analTrades]);
  const marketStats=useMemo(()=>MERCADOS.map(m=>{const mt=filteredTrades.filter(t=>t.mercado===m&&t.ejecutado);if(!mt.length)return null;const w=mt.filter(t=>getResult(t)==="Win").length,l=mt.filter(t=>getResult(t)==="Loss").length,wl=w+l;return{m,pnl:mt.reduce((s,t)=>s+t.pnl,0),r:mt.reduce((s,t)=>s+t.rr,0),wr:wl?((w/wl)*100).toFixed(0):"—",len:mt.length};}).filter(Boolean),[filteredTrades]);
  const sesionStats=useMemo(()=>SESIONES.map(s=>{const st=filteredTrades.filter(t=>t.sesion===s&&t.ejecutado);if(!st.length)return null;const w=st.filter(t=>getResult(t)==="Win").length,l=st.filter(t=>getResult(t)==="Loss").length,wl=w+l;return{s,pnl:st.reduce((a,t)=>a+t.pnl,0),r:st.reduce((a,t)=>a+t.rr,0),wr:wl?((w/wl)*100).toFixed(0):"—",len:st.length};}).filter(Boolean),[filteredTrades]);
  const dominantEmotion=useMemo(()=>{const counts={};filteredTrades.forEach(t=>{const s=t.estado_mental;if(s)counts[s]=(counts[s]||0)+1;});if(!Object.keys(counts).length)return null;const top=Object.entries(counts).sort(([,a],[,b])=>b-a)[0];return{state:top[0],count:top[1],total:filteredTrades.length,polarity:getMentalPolarity(top[0])};},[filteredTrades]);
  const mentalStateAnalysis=useMemo(()=>{const m={};analTrades.forEach(t=>{const s=t.estado_mental;if(!s)return;if(!m[s])m[s]={total:0,exec:0,wins:0,losses:0,netPnl:0,missedProfit:0,avoidedLoss:0};m[s].total++;if(t.ejecutado){m[s].exec++;m[s].netPnl+=t.pnl;const r=getResult(t);if(r==="Win")m[s].wins++;else if(r==="Loss")m[s].losses++;}else{if(t.rr>0)m[s].missedProfit+=Math.abs(t.pnl);if(t.rr<0)m[s].avoidedLoss+=Math.abs(t.pnl);}});return Object.entries(m).map(([state,d])=>{const wl=d.wins+d.losses;return{state,total:d.total,exec:d.exec,wins:d.wins,netPnl:d.netPnl,missedProfit:d.missedProfit,avoidedLoss:d.avoidedLoss,winRate:wl>0?((d.wins/wl)*100).toFixed(0):"—",polarity:getMentalPolarity(state)};}).sort((a,b)=>b.netPnl-a.netPnl);},[analTrades]);

  // ── Bridge: responder "trade:saved" a xPlannation ──────────────────────────
  // Se responde a event.source/event.origin capturados en el momento en que
  // llegó el trade:open-form (ya validados ahí contra XPLANNATION_ORIGIN),
  // no a un window.parent recalculado aquí — así el mensaje va exactamente
  // a la ventana que lo pidió, sin volver a asumir nada sobre la relación
  // iframe/parent en este punto del código.
  function sendTradeSaved(createdTrade) {
    if (!bridgeContext) return; // guarda extra: nunca se llama fuera del flujo del bridge (ver addTrade)
    const { context, sourceWindow, sourceOrigin } = bridgeContext;
    const payload = {
      channel: BRIDGE_CHANNEL,
      version: BRIDGE_VERSION,
      type: "trade:saved",
      context,
      trade: createdTrade ? { id: createdTrade.id } : null,
    };
    try {
      sourceWindow.postMessage(payload, sourceOrigin);
    } catch (e) {
      // Un fallo al notificar a xPlannation no debe afectar el trade ya
      // guardado en Supabase ni el estado de Doers — solo se registra.
      console.error("[bridge] no se pudo enviar trade:saved:", e);
    }
  }

  // ── CRUD wrappers (compatibles con modo demo y Supabase) ──────────────────
  const TOAST_VISIBLE_MS = 3200; // duración de la barra de progreso
  const TOAST_FADE_MS    = 320;  // duración del fade-out tras consumirse

  // Único disparador del toast — reutilizado tal cual por addTrade (éxito) y
  // deleteTrade (éxito) más abajo. Mismo componente, misma posición, misma
  // animación, misma duración, misma barra de progreso, mismo fade-out: solo
  // cambia el texto.
  function showToast(message) {
    toastTimersRef.current.forEach(clearTimeout);
    setToastMessage(message);
    setToastKey(k => k + 1);
    setToastPhase("visible");
    toastTimersRef.current = [
      setTimeout(() => setToastPhase("closing"), TOAST_VISIBLE_MS),
      setTimeout(() => setToastPhase("hidden"), TOAST_VISIBLE_MS + TOAST_FADE_MS),
    ];
  }

  useEffect(() => { if (!addOpen) setNewDate(null); }, [addOpen]);
  useEffect(() => { if (tab !== "trades") setDayOpen(null); }, [tab]);   // el documento abierto se conserva al cambiar de sección
  const prevTab = useRef(tab);
  useEffect(() => {
    if (prevTab.current === "trades" && tab !== "trades") { setTradesPreset(null); setTradesFilters({}); }              // el filtro vive mientras se está en Trades
    if (prevTab.current !== "trades" && tab === "trades" && docTradeId) settleScroll(docInnerScroll.current);           // de vuelta: mismo documento, misma pestaña y mismo scroll
    prevTab.current = tab;
  }, [tab]);
  useEffect(() => {   // recuerda el scroll del documento solo mientras se está en Trades (al irse, la página salta arriba y no debe pisarlo)
    if (!(tab === "trades" && docTradeId)) return;
    const h = () => { if (window.location.pathname === sectionPath("trades")) docInnerScroll.current = window.scrollY; };
    window.addEventListener("scroll", h, { passive:true });
    return () => window.removeEventListener("scroll", h);
  }, [tab, docTradeId]);
  // «Ver trades» de Stats: abre la tabla con los mismos filtros que forman el grupo.
  // replace: reemplaza la entrada del modal, así Atrás vuelve a Stats; el gestor de capas cierra el modal.
  const openGroupInTrades = filters => {
    setTradesFilters(filters);
    setTradesPreset(allTrades.some(t => t.ejecucion === "no_entry") ? { label:"Sin No entry", match:t => t.ejecucion !== "no_entry" } : null);   // Stats no los cuenta
    jumpToTable.current = true;
    navigate(PATHS.trades, { replace:true });
  };
  const tableRef = useCallback(el => {
    if (!el || !jumpToTable.current) return;
    jumpToTable.current = false;
    setTimeout(() => el.scrollIntoView({ block:"start" }), 80);   // después de restaurar el scroll de la sección
  }, []);
  // «Ver todos →» del Overview: abre Trades con el filtro de sesión (periodo y cuenta activos se conservan: son globales).
  const openSessionInTrades = id => {
    setTradesPreset(id ? { id, label:`${T("Sesión")}: ${id}`, match:t => normalizeSession(t.sesion) === id } : null);
    setTab("trades");
  };
  const closeDay = useCallback(() => setDayOpen(null), []);
  const addTradeOnDay = date => {
    setDayOpen(null); setEditTrade(null); setNewDate(date); setAddOpen(true);
    setTimeout(() => window.scrollTo({ top:0, behavior:"smooth" }), 80);
  };
  // Documento del trade (Detalles + Thread): se abre desde una fila de la tabla o desde el modal del día.
  const tradesById = useMemo(() => new Map(allTrades.map(t => [t.id, t])), [allTrades]);
  const docTrade = docTradeId ? tradesById.get(docTradeId) : null;
  const docList = useMemo(() => docIds.filter(id => tradesById.has(id)), [docIds, tradesById]);
  const closeDoc = useCallback(() => { setDocTradeId(null); setTimeout(() => window.scrollTo(0, docScroll.current), 30); }, []);
  // `ids`: lista que se estaba viendo (tabla filtrada o trades del día); con ella se pasa de un trade al siguiente.
  const openTrade = (t, ids) => { setDayOpen(null); docScroll.current = window.scrollY; setDocIds(ids?.length ? ids : [t.id]); setDocTab("data"); docInnerScroll.current = 0; setDocTradeId(t.id); setTimeout(() => window.scrollTo(0, 0), 0); };
  const goDoc = useCallback((id, y) => { setDocTradeId(id); setTimeout(() => window.scrollTo(0, y || 0), 0); }, []);
  useOverlay(!!docTradeId && tab === "trades", closeDoc);   // «Atrás» cierra el documento; fuera de Trades no hay capa (el documento queda guardado)

  async function addTrade(t) {
    setOpError(null);
    const { data, error: err } = await addTradeAsync(t);
    if (err) { setOpError(err); return false; }
    if (tf !== "alltime" && t.date) { const own = buildPeriodOptions(tf, [{ date:t.date }])[0]; if (own) setTfPeriod(own.id); }   // el trade nuevo queda a la vista // INSERT falló: NO se envía trade:saved, formulario sigue abierto — comportamiento actual intacto, y sin toast de éxito
    setAddOpen(false);
    if (bridgeContext) {
      sendTradeSaved(data);
      setBridgeContext(null);
    }
    showToast(T("Trade registrado correctamente"));
    return true;
  }

  async function updateTrade(t) {
    setOpError(null);
    const { error: err } = await updateTradeAsync(t.id, t);
    if (err) { setOpError(err); return false; }
    setEditTrade(null);
    return true;
  }

  async function deleteTrade(id) {
    setOpError(null);
    await deleteTradeThreadMedia(id);   // retira de Storage los archivos de su Thread (las filas se borran en cascada)
    const { error: err } = await deleteTradeAsync(id);
    if (err) { setOpError(err); return; } // eliminación falló: sin toast, mismo manejo de error de siempre
    showToast(T("Trade eliminado"));
  }

  const curMonthPnl=currentMonthTrades.filter(t=>t.ejecutado).reduce((s,t)=>s+t.pnl,0);

  // ── Loading / Error global ────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight:"100vh", background:G.bg, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:16 }}>
        <style>{STYLE}</style>
        <div style={{ fontFamily:G.fontDisplay, fontWeight:500, fontSize:18, letterSpacing:"-0.03em" }}>Doers<span style={{ color:G.amber }}>X</span></div>
        <div style={{ display:"flex", alignItems:"center", gap:10, color:G.textSec, fontSize:12, fontFamily:G.fontMono }}>
          <div style={{ width:16, height:16, borderRadius:"50%", border:`2px solid ${G.border}`, borderTopColor:G.accent, animation:"spin 0.8s linear infinite" }}/>
          {USE_SUPABASE ? "Conectando a Supabase..." : "Cargando datos..."}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight:"100vh", background:G.bg, display:"flex", alignItems:"center", justifyContent:"center", padding:32 }}>
        <style>{STYLE}</style>
        <div style={{ maxWidth:460, textAlign:"center" }}>
          <div style={{ fontFamily:G.fontDisplay, fontWeight:500, fontSize:18, marginBottom:24 }}>Doers<span style={{ color:G.amber }}>X</span></div>
          <div style={{ background:"rgba(240,64,96,0.10)", border:"1px solid rgba(240,64,96,0.3)", borderRadius:10, padding:24 }}>
            <div style={{ fontSize:14, fontWeight:500, color:G.red, marginBottom:8 }}>Error de conexión a Supabase</div>
            <div style={{ fontSize:11, color:G.textSec, fontFamily:G.fontMono, marginBottom:16 }}>{error}</div>
            <button onClick={reload} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500 }}>Reintentar</button>
          </div>
          <div style={{ marginTop:16, fontSize:10, color:G.textMuted, fontFamily:G.fontMono }}>
            Verifica VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local
          </div>
        </div>
      </div>
    );
  }

  const sectionNav = (
          <nav className="tabs-scroll" aria-label="Secciones" style={{ background:G.surface, borderRadius:999, padding:4, gap:2, maxWidth:"100%" }}>
            {TABS.map(t => {
              const on = tab === t.id;
              return (
                <button key={t.id} onClick={() => setTab(t.id)} aria-current={on ? "page" : undefined}
                  style={{
                    background:on ? G.surfaceHov : "transparent", border:"none", borderRadius:999,
                    color:on ? G.textPrimary : G.textMuted, padding:wideNav ? "7px 12px" : "9px 18px", cursor:"pointer", fontSize:13,
                    fontFamily:G.fontUI, fontWeight:on ? 500 : 400, whiteSpace:"nowrap", transition:"all 0.18s",
                  }}>
                  {t.label}
                </button>
              );
            })}
          </nav>
  );

  return (
    <SettingsCtx.Provider value={{ theme, lang, setTheme, setLang, T }}>
    <div style={{ minHeight:"100vh", background:theme==="light"?G.bg:`radial-gradient(900px 420px at 50% 100%, rgba(40,36,96,0.28), transparent 70%), ${G.bg}`, backgroundAttachment:"fixed", transition:"background 0.3s" }}>
      <style>{STYLE}</style>

      {/* Toast de confirmación — posición fija, no bloquea la interacción
          (no hay overlay/backdrop), se autodestruye sola. Vive fuera de
          cualquier tab/pantalla para que sea visible sin importar dónde
          esté el usuario dentro de Doers en el momento del guardado. */}
      {toastPhase !== "hidden" && (
        <div key={toastKey} className={`trade-toast${toastPhase === "closing" ? " closing" : ""}`}
          style={{ position:"fixed", left:"50%", bottom:24, zIndex:9999, minWidth:280, maxWidth:"90vw", background:G.surfaceAlt, border:`1px solid ${G.accent}55`, borderRadius:10, boxShadow:"0 12px 36px rgba(0,0,0,0.45)", overflow:"hidden", pointerEvents:"none" }}>
          <div style={{ display:"flex", alignItems:"center", gap:9, padding:"12px 16px 10px" }}>
            <span style={{ color:G.accent, fontSize:15, lineHeight:1 }}>✓</span>
            <span style={{ color:G.textPrimary, fontFamily:G.fontDisplay, fontWeight:500, fontSize:13 }}>{toastMessage}</span>
          </div>
          <div style={{ height:3, background:G.border }}>
            <div className="trade-toast-bar" style={{ height:"100%", background:G.accent, animationDuration:`${TOAST_VISIBLE_MS}ms` }} />
          </div>
        </div>
      )}

      {/* ── TOP BAR: DoersX · Account · Profile ── */}
      <header style={{ position:"sticky", top:0, zIndex:50, background:`${G.bg}f2`, backdropFilter:"blur(18px)", WebkitBackdropFilter:"blur(18px)", transition:"background 0.3s,border-color 0.3s" }}>
        <div className="px-page" style={{ maxWidth:1380, margin:"0 auto", height:54, display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ display:"flex", alignItems:"center", gap:9, flex:wideNav ? "0 0 auto" : "1 1 auto", minWidth:0 }}>
            <div className="blink hide-sm" title={USE_SUPABASE ? "Supabase" : "Demo"} style={{ width:6, height:6, borderRadius:"50%", background:USE_SUPABASE ? G.accent : G.yellow, flexShrink:0 }}/>
            <span style={{ fontFamily:G.fontUI, fontWeight:500, fontSize:20, letterSpacing:"-0.04em", color:G.textPrimary, lineHeight:1 }}>Doers<span style={{ color:G.accent }}>X</span></span>
            {syncing && <span className="hide-sm" style={{ fontSize:9, color:G.textSec, fontFamily:G.fontMono }}>{T("↻ guardando…")}</span>}
          </div>
          {wideNav && <div style={{ flex:1, minWidth:0, display:"flex", justifyContent:"center" }}>{sectionNav}</div>}
          {["dashboard", "trades", "analisis", "analytics"].includes(tab) && (
            <div className="tog-wrap tog-period"><PeriodToggle tf={tf} tfPeriod={tfPeriod} trades={trades} onPick={pickPeriod}/></div>
          )}
          {tab !== "backtesting" && <div className="tog-wrap"><Dropdown label={<span style={{ display:"inline-flex", alignItems:"center", gap:5 }}>{T("Account")}<span style={{ width:7, height:7, borderRadius:"50%", background:account==="demo"?G.yellow:G.accent }}/></span>} value={account} options={ACCOUNTS} onChange={changeAccount} align="right" minWidth={150}/></div>}
          <button onClick={() => setProfileOpen(true)} aria-label={T("Perfil")} title={T("Perfil")}
            style={{ background:"none", border:"none", padding:0, cursor:"pointer", borderRadius:"50%", flexShrink:0, display:"flex" }}>
            <Avatar src={avatar} size={36} ring={profileOpen}/>
          </button>
        </div>
      </header>

      <ConfirmHost G={G} lang={lang}/>
      {profileOpen && <ProfileDrawer onClose={() => setProfileOpen(false)} avatar={avatar} setAvatar={setAvatar}/>}

      {/* ── Sticky sub-bar: navigation + period ── */}
      {!wideNav && <div data-subbar style={{ position:"sticky", top:54, zIndex:40, background:`${G.bg}f2`, backdropFilter:"blur(18px)", WebkitBackdropFilter:"blur(18px)" }}>
        <div className="px-page subbar-in" style={{ maxWidth:1380, margin:"0 auto" }}>
          {sectionNav}
        </div>
      </div>}

      <main key={epoch} className="page-pad" style={{ maxWidth:1380, margin:"0 auto" }}>
        {!tab && pathname !== "/" && <div style={{ textAlign:"center", padding:"56px 20px" }}>
          <p style={{ color:G.textSec, fontSize:13, marginBottom:14 }}>Esta página no existe.</p>
          <button onClick={() => setTab("dashboard")} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontSize:12 }}>Ir a Overview</button>
        </div>}

        {/* ══════════ DASHBOARD ════════════════════════════════════════════ */}
        {tab === "analisis" && (
          <nav aria-label={T("Vistas de Stats")} style={{ display:"flex", marginBottom:10 }}>
            {STATS_VIEWS.map(v => {
              const on = statsView === v.id;
              return <button key={v.id} type="button" onClick={() => setStatsView(v.id)} aria-current={on ? "page" : undefined}
                style={{ flex:1, background:"none", border:"none", color:on ? G.textPrimary : G.textMuted, padding:"8px 4px", cursor:"pointer", fontSize:13, fontFamily:G.fontUI, fontWeight:on ? 500 : 400, whiteSpace:"nowrap" }}>
                <span style={{ position:"relative" }}>{T(v.label)}
                  {on && <span aria-hidden="true" style={{ position:"absolute", left:"calc(100% + 5px)", top:"50%", marginTop:-3, width:6, height:6, borderRadius:"50%", background:G.accent }}/>}
                </span>
              </button>;
            })}
          </nav>
        )}
        {["dashboard", "analisis", "analytics"].includes(tab) && <PeriodCount count={filteredTrades.length}/>}
        {tab === "dashboard" && (
          <div className="fade-up">
            {/* Headline stats */}
            <div className="hero-grid" style={{ marginBottom:10 }}>
              <HeroStat label={T("Win Rate")} value={stats.winRate} unit="%"
                col={parseFloat(stats.winRate) >= 50 ? G.accent : G.red} tint={parseFloat(stats.winRate) >= 50 ? G.accent : G.red}
                ring={<SegRing size={76} segments={[{n:stats.wins,color:G.accent},{n:stats.bes,color:G.surfaceHov},{n:stats.losses,color:G.red}]} center={stats.total} centerSub="trades"/>}
                sub={<><span style={{ color:G.accent }}>{stats.wins}W</span><span style={{ color:G.textMuted }}>·</span><span style={{ color:G.red }}>{stats.losses}L</span><span style={{ color:G.textMuted }}>·</span><span>{stats.bes}BE</span></>}/>
              <HeroStat label={T("Profit")}
                value={stats.execCount < 1 ? "—" : Math.abs(stats.totalPnl) >= 1000 ? fmtNum1(stats.totalPnl) : `${stats.totalPnl<0?"-":""}${fmtNum1(stats.totalPnl)}`}
                prefix={stats.execCount > 0 && Math.abs(stats.totalPnl) >= 1000 ? (stats.totalPnl<0?"-$":"$") : undefined}
                unit={stats.execCount > 0 && Math.abs(stats.totalPnl) < 1000 ? "$" : undefined}
                tint={stats.totalPnl < 0 ? G.red : G.accent}
                col={stats.execCount > 0 ? (stats.totalPnl<0?G.red:G.textPrimary) : G.textMuted}
                sub={stats.execCount > 0
                  ? <span style={{ color:pColor(parseFloat(stats.totalR)), background:parseFloat(stats.totalR)<0?G.redDim:G.accentDim, borderRadius:999, padding:"2px 10px", fontWeight:500 }}>{fmtR1(stats.totalR)}</span>
                  : <span style={{ fontSize:11 }}>{T("Sin trades ejecutados")}</span>}/>
            </div>

            {/* Secondary KPIs */}
            <div className="kpi-grid" style={{ marginBottom:14 }}>
              <KpiCard label={T("Profit Factor")} val={stats.profitFactor} col={parseFloat(stats.profitFactor)>=1.5?G.accent:parseFloat(stats.profitFactor)>=1?G.yellow:G.red}/>
              <KpiCard label={T("Exp. Value")}   val={`${stats.expValue}R`} col={parseFloat(stats.expValue)>0?G.accent:G.red} tag={T("por trade")}/>
              <KpiCard label={T("Trades Ejec.")} val={stats.total}          sub={`Exec. Rate ${stats.execRate}%`}/>
              <BestTradeCard trades={filteredTrades}/>
              <KpiCard label={T("Mejor Racha")}  val={stats.bestStreak>0?`${stats.bestStreak} ${T("trades")}`:"—"}  col={G.accent} sub={T("consecutivos ganadores")}/>
              <KpiCard label={T("Peor Racha")}   val={stats.worstStreak<0?`${Math.abs(stats.worstStreak)} ${T("trades")}`:"—"} col={G.red} sub={T("consecutivos perdedores")}/>
              <KpiCard label={T("Dominant Emotion")} sub={dominantEmotion ? `${dominantEmotion.count} de ${dominantEmotion.total} ${T("trades")}` : undefined}>
                {dominantEmotion ? <MentalStateChip val={dominantEmotion.state} size="lg"/> : <span style={{fontSize:13,color:G.textMuted}}>{T("Sin datos")}</span>}
              </KpiCard>
              <KpiCard label={T("Max. Drawdown")} val={parseFloat(stats.maxDD)>0?`-$${stats.maxDD}`:"—"} col={parseFloat(stats.maxDD)>0?G.red:G.textMuted} sub={fmtR(-Math.abs(parseFloat(stats.maxDDR)))}/>
            </div>

            {/* Equity curve + tooltip */}
            <div style={{ background:`linear-gradient(180deg, ${G.surface}, ${G.surface} 60%, ${G.surfaceAlt}55)`, borderRadius:24, padding:"20px 20px 12px", marginBottom:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:4, gap:8 }}>
                <span style={{ fontSize:17, fontWeight:500, letterSpacing:"-0.01em", color:G.textPrimary }}>{T("Curva de Equity")}</span>
                <span className="num" style={{ fontSize:12.5, color:pColor(stats.totalPnl) }}>{fmtMoneySigned(stats.totalPnl)} <span style={{ color:G.textMuted }}>·</span> {fmtR1(stats.totalR)}</span>
              </div>
              <EquityCurve trades={filteredTrades} H={250}/>
            </div>

            {/* Performance by period (moved from More Stats) */}
            <OverviewSection trades={filteredTrades} tf={tf} period={tfPeriod} unit={ovUnit} onUnit={setOvUnit}/>

            <div className="split-2" style={{ marginBottom:12 }}>
              <MarketBreakdownCard G={G} T={T} trades={filteredTrades} unit={ovUnit} header={<SectionHeader title={T("Por Mercado")}/>}
                marketOf={marketLabel} getResult={getResult} fmtR={fmtR} fmtMoney={fmtD} color={pColor}/>
              <SessionMapCard G={G} T={T} trades={filteredTrades} unit={ovUnit} onUnit={setOvUnit} header={<SectionHeader title={T("Por Sesión")}/>}
                getResult={getResult} fmtR={fmtR} fmtMoney={fmtD} color={pColor} onViewAll={openSessionInTrades}/>
            </div>
            <div style={{ marginBottom:12 }}>{(() => {
              const months = periodMonthList(tf, tfPeriod, filteredTrades);
              return months.length > 1 ? <VarianceGallery months={months} trades={filteredTrades}/> : <ExecSequence trades={filteredTrades} year={months[0].y} month={months[0].m}/>;
            })()}</div>
            <EconomicCalendar/>
          </div>
        )}

        {/* ══════════ TRADES ═══════════════════════════════════════════════ */}
        {tab === "trades" && docTrade && (
          <RealTradeDocument G={G} lang={lang} theme={G.bg} tab={docTab} onTab={setDocTab} ids={docList} byId={tradesById} tradeId={docTradeId} onGo={goDoc} onClose={closeDoc}
            Form={RealTradeForm} onUpdate={updateTrade} onDelete={deleteTrade} opError={opError} Avatar={Avatar} avatar={avatar}
            ui={{ money:fmtMoneyTrade, fmtR, color:tradeVisualColor, market:marketLabel }}/>
        )}
        {tab === "trades" && !docTrade && (
          <div className="fade-up">
            {(()=>{
              const periodTrades = [...filteredTrades].sort((a,b) => parseLocalDate(b.date)-parseLocalDate(a.date));   // válidos (estadísticas)
              // Journal del periodo: TODOS los trades (incluye No entry), recientes arriba. Es también el orden del paso entre documentos.
              const periodAll = [...filterByPeriod(allTrades, tf, tfPeriod)].sort((a,b) => parseLocalDate(b.date)-parseLocalDate(a.date) || (b.hora||"").localeCompare(a.hora||""));
              const monthLabel = periodLabel(tf, tfPeriod);
              // Meses que muestra el calendario: los del periodo elegido.
              const ym = d => ({ y:d.getFullYear(), m:d.getMonth() });
              const withData = [...new Map(filteredTrades.map(t => { const d = parseLocalDate(t.date); return [`${d.getFullYear()}-${d.getMonth()}`, ym(d)]; })).values()].sort((a,b) => (b.y-a.y)||(b.m-a.m));
              let calMonths;
              if (tf === "monthly" && tfPeriod) { const [y,m] = tfPeriod.split("-").map(Number); calMonths = [{ y, m }]; }
              else if (tf === "quarterly" && tfPeriod) { const [y,q] = tfPeriod.split("-Q").map(Number); calMonths = [2,1,0].map(i => ({ y, m:(q-1)*3+i })); }
              else if (tf === "weekly" && tfPeriod) { const [y,m,d] = tfPeriod.split("-").map(Number); const a = ym(new Date(y,m-1,d)), z = ym(new Date(y,m-1,d+6)); calMonths = a.m === z.m ? [a] : [z, a]; }
              else calMonths = withData.length ? (tf === "annual" ? withData : withData.slice(0,1)) : [ym(new Date())];
              return (<>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:18 }}>
              <div>
                <h1 style={{ fontFamily:G.fontUI, fontSize:22, fontWeight:500, letterSpacing:"-0.03em", marginBottom:2 }}>{T("Trades")}</h1>
                <p style={{ fontSize:11, color:G.textSec }}>{periodAll.length} {T("registros en")} {monthLabel} {USE_SUPABASE ? "· Supabase" : "· Demo"}</p>
              </div>
              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                {USE_SUPABASE && trades.length === 0 && (
                  <button onClick={() => seedFromSample(SAMPLE)}
                    style={{ background:`${G.yellow}20`, border:`1px solid ${G.yellow}66`, color:G.yellow, borderRadius:7, padding:"8px 14px", cursor:"pointer", fontSize:10, fontFamily:G.fontMono }}>
                    ↑ {T("Migrar datos de muestra")}
                  </button>
                )}
                <button onClick={()=>{setAddOpen(p=>!p);setEditTrade(null);}} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:8, padding:"9px 18px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>{addOpen?T("× Cancelar"):T("+ Nuevo Trade")}</button>
              </div>
            </div>
            {opError && (
              <div style={{ background:"rgba(240,64,96,0.10)", border:"1px solid rgba(240,64,96,0.3)", borderRadius:8, padding:"10px 14px", marginBottom:12, fontSize:11, color:G.red, fontFamily:G.fontMono, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                ⚠ {opError}
                <button onClick={() => setOpError(null)} style={{ background:"none", border:"none", color:G.red, cursor:"pointer", fontSize:16, lineHeight:1 }}>×</button>
              </div>
            )}
            {addOpen&&!editTrade&&<RealTradeForm
              onSave={addTrade}
              onCancel={()=>{setAddOpen(false);setBridgeContext(null);}}
              key={newDate || "new"}
              initial={newDate || typeof bridgeContext?.context?.postUrl === "string" ? {
                ...(newDate ? { date:newDate } : {}),
                ...(typeof bridgeContext?.context?.postUrl === "string" ? { link:bridgeContext.context.postUrl } : {}),
              } : undefined}
            />}
            {editTrade&&<RealTradeForm initial={editTrade} onSave={updateTrade} onCancel={()=>setEditTrade(null)}/>}
            {(()=>{
              const k = calcStats(filteredTrades), r = Number(k.totalR);
              return (
                <>
                  <div className="kpi-grid kpi-desktop" style={{ marginBottom:14 }}>
                    <KpiCard label="Net P&L" val={k.total ? fmtMoneyTrade(k.totalPnl) : "—"} col={pColor(k.totalPnl)}/>
                    <KpiCard label="Win Rate" val={k.total ? `${k.winRate}%` : "—"}/>
                    <KpiCard label="Total R" val={k.total ? fmtR(r) : "—"} col={pColor(r)}/>
                    <KpiCard label="Trades" val={periodTrades.length}/>
                  </div>
                  {/* Móvil: 2 tarjetas — el dato principal grande y el secundario en la esquina superior derecha */}
                  <div className="kpi-mobile" style={{ marginBottom:14 }}>
                    <KpiCard label="Net P&L" tag={k.total ? <span style={{ color:pColor(r), fontWeight:500 }}>{fmtR(r)}</span> : null}>
                      <BigNum value={k.total ? fmtMoneyTrade(k.totalPnl) : "—"} col={pColor(k.totalPnl)} size={28}/>
                    </KpiCard>
                    <KpiCard label="Win Rate" tag={`${periodTrades.length} ${periodTrades.length === 1 ? "trade" : "trades"}`}>
                      <BigNum value={k.total ? `${k.winRate}%` : "—"} size={28}/>
                    </KpiCard>
                  </div>
                </>
              );
            })()}
            <div style={{ marginBottom:14 }}>
              {calMonths.length > 1
                ? <CalendarGallery months={calMonths} renderMonth={({y,m}) => <TradingCalendar trades={filteredTrades} viewYear={y} viewMonth={m} hideNav onDayClick={setDayOpen}/>}/>
                : calMonths.map(({y,m}) => <TradingCalendar key={`${y}-${m}`} trades={filteredTrades} viewYear={y} viewMonth={m} hideNav onDayClick={setDayOpen}/>)}
            </div>
            <div ref={tableRef} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, scrollMarginTop:120 }}>
              <TradesToolbar trades={periodAll} G={G} Icon={Icon} filters={tradesFilters} onFiltersChange={setTradesFilters} preset={tradesPreset} onClearPreset={() => setTradesPreset(null)}>{shown => (<>
                <TradeTable stacked onOpen={t => openTrade(t, periodAll.map(x => x.id))} trades={shown} onDelete={deleteTrade} onEdit={t=>{setEditTrade(t);setAddOpen(false);window.scrollTo({top:0,behavior:'smooth'});}} showDelete={true}/>
                {!shown.length && (
                  <div style={{ textAlign:"center", padding:"28px 0", color:G.textMuted, fontSize:12 }}>
                    {periodAll.length ? "Sin resultados para la búsqueda o los filtros." : `${T("Sin trades en")} ${monthLabel}.`}
                  </div>
                )}
              </>)}</TradesToolbar>
            </div>
            {dayOpen && (()=>{
              const d = parseLocalDate(dayOpen);
              return <DayModal date={dayOpen} title={`${DIAS_ES[d.getDay()]}, ${d.getDate()} ${MESES_ES[d.getMonth()].slice(0,3)} ${d.getFullYear()}`}
                trades={allTrades.filter(t=>t.date===dayOpen)} onClose={closeDay} onAdd={addTradeOnDay} onOpenTrade={t => openTrade(t, periodAll.map(x => x.id))}
                ui={{ G, Icon, fmtR, money:fmtMoneyTrade, color:tradeVisualColor, market:marketLabel }}/>;
            })()}
              </>);
            })()}
          </div>
        )}

        {/* ══════════ ANALYSIS ═════════════════════════════════════════════ */}
        {tab === "analisis" && (()=>{
          // ── Executor metrics ────────────────────────────────────────────
          const atExec    = analTrades.filter(t=>t.ejecutado);
          const atNonExec = analTrades.filter(t=>!t.ejecutado);
          const atValid   = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);
          const atValidExec    = atValid.filter(t=>t.ejecutado);
          const atValidNonExec = atValid.filter(t=>!t.ejecutado);

          // Execution Efficiency
          const execR   = atExec.reduce((s,t)=>s+t.rr,0);
          const missedR = atValidNonExec.reduce((s,t)=>s+t.rr,0);
          const totalAvailR = execR + missedR;
          const execEff = totalAvailR!==0 ? Math.max(0,Math.min(100,(execR/totalAvailR)*100)) : null;
          const execEffStatus = execEff===null?"—":execEff>=85?"Elite Execution":execEff>=65?"Good Execution":execEff>=40?"Inconsistent Execution":"Critical Underexecution";
          const execEffCol    = execEff===null?G.textMuted:execEff>=85?G.accent:execEff>=65?G.blue:execEff>=40?G.yellow:G.red;

          // Cost of Inaction
          const coiR        = atValidNonExec.reduce((s,t)=>s+t.rr,0);
          const coiCount    = atValidNonExec.length;
          const coiAvg      = coiCount>0?(coiR/coiCount).toFixed(2):"0.00";
          const coiWinners  = atValidNonExec.filter(t=>t.rr>0);
          const coiLosers   = atValidNonExec.filter(t=>t.rr<0);
          const coiBigWin   = coiWinners.length?Math.max(...coiWinners.map(t=>t.rr)):null;
          const coiBigLoss  = coiLosers.length?Math.min(...coiLosers.map(t=>t.rr)):null;

          // Cost of Overtrading — all invalid trades executed
          const cotTrades   = atExec.filter(t=>t.validez<VALID_MIN_STARS);
          const cotR        = cotTrades.reduce((s,t)=>s+t.rr,0);
          const cotCount    = cotTrades.length;
          const cotAvg      = cotCount>0?(cotR/cotCount).toFixed(2):"0.00";
          const cotWinners  = cotTrades.filter(t=>t.rr>0);
          const cotLosers   = cotTrades.filter(t=>t.rr<0);
          const cotBigWin   = cotWinners.length?Math.max(...cotWinners.map(t=>t.rr)):null;
          const cotBigLoss  = cotLosers.length?Math.min(...cotLosers.map(t=>t.rr)):null;

          // Trust Deviation Index
          const totalValid  = atValid.length;
          const tdi = totalValid>0?((1-(atValidExec.length/totalValid))*100):null;
          const tdiStatus = tdi===null?"—":tdi<=15?"High System Trust":tdi<=35?"Moderate Deviation":"Low Trust Alignment";
          const tdiCol    = tdi===null?G.textMuted:tdi<=15?G.accent:tdi<=35?G.yellow:G.red;

          // Execution Insight
          const getInsight = ()=>{
            if(execEff===null||tdi===null) return "Sin datos suficientes para generar un insight.";
            if(execEff>=85&&tdi<=15) return "You are capturing most of your system's edge consistently.";
            if(coiR>Math.abs(execR)*0.5&&execEff<65) return "Missed valid setups are causing significant performance leakage.";
            if(tdi>35) return "Current data suggests inaction is creating more damage than losing trades.";
            if(execEff<40) return "Execution inconsistency is limiting overall results.";
            if(tdi<=15) return "You are highly aligned with your trading plan.";
            return "Execution inconsistency is limiting overall results.";
          };

          return (
          <div className="fade-up">

            {statsView === "sistema" && <>
            {/* ── SECCIÓN 1: Desempeño del Sistema ── */}
            {/* Sistema KPI cards 2×3 */}
            {(()=>{
              const sT   = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);
              const sW   = sT.filter(t=>getSysResult(t)==="Win");
              const sL   = sT.filter(t=>getSysResult(t)==="Loss");
              const sWL  = sW.length+sL.length;
              const sWR  = sWL ? ((sW.length/sWL)*100).toFixed(1) : null;
              const sGW  = sW.reduce((s,t)=>s+t.rr,0);
              const sGL  = Math.abs(sL.reduce((s,t)=>s+t.rr,0));
              const sPF  = sGL>0 ? (sGW/sGL).toFixed(2) : sGW>0?"∞":null;
              const sExp = sT.length ? (sT.reduce((s,t)=>s+t.rr,0)/sT.length).toFixed(2) : null;
              const sAvgW= sW.length ? (sGW/sW.length).toFixed(2) : null;
              const sAvgL= sL.length ? (-(sGL/sL.length)).toFixed(2) : null;
              let sPeak=0,sDD=0,sRun=0;
              [...sT].sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(t=>{sRun+=t.rr;if(sRun>sPeak)sPeak=sRun;const d=sPeak-sRun;if(d>sDD)sDD=d;});
              const cards=[
                {label:"Win Rate",    val:sWR!==null?`${sWR}%`:"—",   col:sWR!==null?parseFloat(sWR)>=50?G.accent:G.red:G.textMuted},
                {label:"Prof. Factor",val:sPF??   "—",                col:sPF&&sPF!=="—"&&parseFloat(sPF)>=1?G.accent:G.red},
                {label:"Drawdown",    val:sDD>0?`-${sDD.toFixed(2)}R`:"—", col:sDD>0?G.red:G.textMuted},
                {label:"Val. Esperado",val:sExp!==null?`${sExp>0?"+":""}${sExp}R`:"—", col:sExp!==null?pColor(parseFloat(sExp)):G.textMuted},
                {label:"Avg Win",     val:sAvgW!==null?`+${sAvgW}R`:"—", col:G.accent},
                {label:"Avg Loss",    val:sAvgL!==null?`${sAvgL}R`:"—", col:G.red},
              ];
              return(
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
                  {cards.map(c=>(
                    <div key={c.label} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:"12px 14px" }}>
                      <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:6 }}>{c.label}</div>
                      <div style={{ fontSize:20, fontWeight:500, color:c.col, fontFamily:G.fontUI, letterSpacing:"-0.03em", lineHeight:1 }}>{c.val}</div>
                    </div>
                  ))}
                </div>
              );
            })()}
            {/* Distribución R → Underwater Drawdown → Desgloses */}
            {(()=>{
              const sysT = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);
              const group = (list, keyOf) => Object.values(list.reduce((m, t) => {
                const key = keyOf(t), g = m[key] || (m[key] = { key, wins:0, losses:0, total:0, pnl:0, r:0 });
                const res = getSysResult(t);
                if (res==="Win") g.wins++;
                if (res==="Loss") g.losses++;
                g.total++; g.pnl += t.pnl; g.r += t.rr;
                return m;
              }, {}));
              const rows = (list, extra) => list.map(g => ({ ...g, ...extra(g), wr:(g.wins+g.losses) ? Math.round(g.wins/(g.wins+g.losses)*100) : 0 })).sort((a,b)=>b.wr-a.wr);
              const setups = rows(group(sysT, t=>t.setup||"Otro"), g => ({ setup:g.key, name:g.key }));
              const confs  = rows(confAnalysis, g => ({ name:g.label }));
              const stars  = rows(group(analTrades, t=>Number(t.validez)>0 ? Number(t.validez) : 0),   // 0 = sin validez (no se mezcla con 1★)
                g => { const label = g.key>0 ? `${g.key}★` : "Sin validez"; return { n:g.key, label, name:label }; });
              return (<>
                <RDistribution trades={sysT}/>
                <UnderwaterDrawdown trades={sysT}/>
                <BreakdownBars title={T("Por Setup")} rows={setups} onSelect={setSetupModal}/>
                <BreakdownBars title={T("Por Confluencias")} rows={confs} onSelect={setConfModal}/>
                <BreakdownBars title={T("Por Validez")} rows={stars} onSelect={setValidezModal}/>
              </>);
            })()}
            {/* Expectancy by Time + System Insight */}
            {(()=>{
              const sysT = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);
              const MARKETS = ["Índices","Forex","Commodities"];

              // Extract hour from trade (hora field "HH:MM" or "H:MM")
              const getHour = t => {
                const h = resolveField(t,"hora")||t.hora||"";
                const m = h.match(/^(\d{1,2}):/);
                return m ? parseInt(m[1]) : null;
              };

              // Collect all hours that appear in data
              const hourSet = new Set();
              sysT.forEach(t=>{ const h=getHour(t); if(h!==null) hourSet.add(h); });
              const HOURS = [...hourSet].sort((a,b)=>a-b);

              // Build matrix: hour × market
              const matrix = {};
              HOURS.forEach(h=>{
                matrix[h]={};
                MARKETS.forEach(m=>{ matrix[h][m]={trades:[],r:0,pnl:0,wins:0,losses:0}; });
              });
              sysT.forEach(t=>{
                const h=getHour(t); if(h===null||!matrix[h]) return;
                const mk = t.mercado||detectMercado(t.pair||"");
                const cell = matrix[h][mk]; if(!cell) return;
                cell.trades.push(t);
                cell.r   += t.rr;
                cell.pnl += t.pnl||0;
                const r=getSysResult(t);
                if(r==="Win")  cell.wins++;
                if(r==="Loss") cell.losses++;
              });

              // Expectancy per cell
              const getCellExp = (h,m) => {
                const c = matrix[h]?.[m]; if(!c||!c.trades.length) return null;
                return c.r/c.trades.length;
              };

              // Global max/min for scale
              const allExp = HOURS.flatMap(h=>MARKETS.map(m=>getCellExp(h,m))).filter(v=>v!==null);
              const maxE = allExp.length ? Math.max(...allExp) : 1;
              const minE = allExp.length ? Math.min(...allExp) : 0;
              const range = (maxE-minE)||1;

              // Best/Worst 10-min window per cell
              const getBestWorst = (h,m) => {
                const c = matrix[h]?.[m]; if(!c||!c.trades.length) return {best:null,worst:null};
                const windows = {};
                c.trades.forEach(t=>{
                  const hora = resolveField(t,"hora")||t.hora||"";
                  const mins = hora.match(/:(\d{2})/);
                  if(!mins) return;
                  const min = parseInt(mins[1]);
                  const slot = Math.floor(min/10)*10;
                  const key = `${String(h).padStart(2,"0")}:${String(slot).padStart(2,"0")}–${String(h).padStart(2,"0")}:${String(slot+9).padStart(2,"0")}`;
                  if(!windows[key]) windows[key]={r:0,n:0};
                  windows[key].r += t.rr;
                  windows[key].n++;
                });
                const valid = Object.entries(windows).filter(([,v])=>v.n>=2);
                if(!valid.length) return {best:"Insufficient data",worst:"Insufficient data"};
                valid.sort(([,a],[,b])=>(b.r/b.n)-(a.r/a.n));
                return { best:valid[0][0], worst:valid[valid.length-1][0] };
              };

              // Insight metrics (reused from before)
              const sW  = sysT.filter(t=>getSysResult(t)==="Win");
              const sL  = sysT.filter(t=>getSysResult(t)==="Loss");
              const sWL = sW.length+sL.length;
              const wr  = sWL ? (sW.length/sWL)*100 : 0;
              const gW  = sW.reduce((s,t)=>s+t.rr,0);
              const gL  = Math.abs(sL.reduce((s,t)=>s+t.rr,0));
              const pf  = gL>0 ? gW/gL : null;
              const exp = sysT.length ? sysT.reduce((s,t)=>s+t.rr,0)/sysT.length : 0;
              let peak=0,dd=0,run=0;
              [...sysT].sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(t=>{run+=t.rr;if(run>peak)peak=run;const d=peak-run;if(d>dd)dd=d;});
              const lossRate=(sysT.filter(t=>t.rr<-0.5).length)/Math.max(sysT.length,1)*100;
              const bigWins=(sysT.filter(t=>t.rr>=4.5).length)/Math.max(sysT.length,1)*100;

              const insight=(()=>{
                if(!sysT.length) return "Sin datos suficientes para evaluar el sistema en este período.";
                if(exp>=0.5&&pf!==null&&pf>=1.5&&wr>=50) return "The system maintains a solid statistical edge. Profitability appears consistent and supported by healthy performance characteristics rather than isolated outcomes.";
                if(exp>0&&bigWins>20) return "The system remains profitable, although current results rely more heavily on a smaller number of high-performing trades. Edge sustainability should be monitored.";
                if(exp>=0.3&&dd<3&&lossRate<30) return "The system continues to generate positive returns with a balanced risk profile, suggesting a stable and sustainable edge.";
                if(exp>0&&pf!==null&&pf<1.3) return "The system's statistical advantage appears weaker during this period, reducing the margin for execution errors. Focus on setup quality.";
                if(exp<=0) return "The system is currently operating below breakeven. Prioritize reviewing setup validity and avoid expanding risk until the edge is re-established.";
                return "The system shows a moderate edge. Results are within expected range, though consistency across different trade outcomes could be improved.";
              })();

              return (<>
                {/* Expectancy by Time */}
                <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:12 }}>
                  <SectionHeader title="Expectancy by Time"/>

                  {!HOURS.length
                    ? <div style={{ color:G.textMuted, fontSize:11, textAlign:"center", padding:"18px 0" }}>
                        Sin datos de hora — asegúrate de registrar la hora en tus trades.
                      </div>
                    : <>
                        {/* Column headers */}
                        <div style={{ display:"grid", gridTemplateColumns:`52px repeat(${MARKETS.length},1fr)`, gap:3, marginBottom:3 }}>
                          <div/>
                          {MARKETS.map(m=>(
                            <div key={m} style={{ fontSize:8, fontWeight:500, color:G.textSec, fontFamily:G.fontDisplay,
                              letterSpacing:"0.08em", textTransform:"uppercase", textAlign:"center", padding:"4px 0" }}>
                              {m}
                            </div>
                          ))}
                        </div>

                        {/* Matrix rows */}
                        {HOURS.map(h=>(
                          <div key={h} style={{ display:"grid", gridTemplateColumns:`52px repeat(${MARKETS.length},1fr)`, gap:3, marginBottom:3 }}>
                            {/* Hour label */}
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"flex-end", paddingRight:8 }}>
                              <span style={{ fontSize:10, fontWeight:500, color:G.textSec, fontFamily:G.fontMono }}>
                                {h===0?"12 am":h<12?`${h} am`:h===12?"12 pm":`${h-12} pm`}
                              </span>
                            </div>
                            {/* Market cells */}
                            {MARKETS.map(m=>{
                              const c    = matrix[h]?.[m];
                              const eVal = getCellExp(h,m);
                              const n    = c?.trades.length||0;

                              if(!n) return(
                                <div key={m} style={{ borderRadius:6, height:48, background:G.surfaceAlt,
                                  border:`1px solid ${G.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                                  <span style={{ fontSize:9, color:G.textMuted }}>—</span>
                                </div>
                              );

                              // Blue intensity
                              const norm   = Math.max(0, Math.min(1, (eVal-minE)/range));
                              const alpha  = Math.round((norm*0.7+0.15)*255).toString(16).padStart(2,"0");
                              const bgCell = `#3b82f6${alpha}`;
                              const textC  = norm>0.5?"#ffffff":"#93c5fd";
                              const {best,worst} = getBestWorst(h,m);
                              const wr2    = c.wins+c.losses ? Math.round(c.wins/(c.wins+c.losses)*100) : 0;

                              return(
                                <button key={m} onClick={()=>setExpTimeModal({
                                  hour:h, market:m, exp:eVal, r:c.r, pnl:c.pnl,
                                  trades:n, wr:wr2, best, worst
                                })}
                                  style={{ borderRadius:6, height:48, background:bgCell, border:"none", cursor:"pointer",
                                    outline:`1px solid #3b82f6${Math.round((norm*0.5+0.1)*255).toString(16).padStart(2,"0")}`,
                                    display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
                                    gap:2, transition:"opacity 0.15s" }}>
                                  <span style={{ fontSize:13, fontWeight:500, color:textC, fontFamily:G.fontMono,
                                    letterSpacing:"-0.02em" }}>
                                    {eVal>=0?"+":""}{eVal.toFixed(2)}R
                                  </span>
                                  <span style={{ fontSize:8, color:norm>0.4?"#bfdbfe":"#64748b", fontFamily:G.fontMono }}>
                                    {n} trade{n>1?"s":""}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </>
                  }
                </div>

              </>);
            })()}

            {/* Mejor / Peor */}
            <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:12 }}>
              <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.14em", textTransform:"uppercase", marginBottom:14, fontFamily:G.fontDisplay }}>{T("MEJOR / PEOR — basado en win rate histórico (todos los datos)")}</div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
                <BWCard label={T("Mejor Semana")} arr={weekStats}  best={true}/>
                <BWCard label={T("Mejor Día")}    arr={dayStats}   best={true}/>
                <BWCard label={T("Mejor Mes")}    arr={monthStats} best={true}/>
                <BWCard label={T("Peor Semana")}  arr={weekStats}  best={false}/>
                <BWCard label={T("Peor Día")}     arr={dayStats}   best={false}/>
                <BWCard label={T("Peor Mes")}     arr={monthStats} best={false}/>
              </div>
            </div>

            {/* System Insight — last element of Sistema section */}
            {(()=>{
              const sysT2 = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);
              const sW2=sysT2.filter(t=>getSysResult(t)==="Win"),sL2=sysT2.filter(t=>getSysResult(t)==="Loss"),sWL2=sW2.length+sL2.length;
              const wr2=sWL2?(sW2.length/sWL2)*100:0,gW2=sW2.reduce((s,t)=>s+t.rr,0),gL2=Math.abs(sL2.reduce((s,t)=>s+t.rr,0));
              const pf2=gL2>0?gW2/gL2:null,exp2=sysT2.length?sysT2.reduce((s,t)=>s+t.rr,0)/sysT2.length:0;
              let pk=0,dd2=0,rn=0;[...sysT2].sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(t=>{rn+=t.rr;if(rn>pk)pk=rn;const d=pk-rn;if(d>dd2)dd2=d;});
              const bW=(sysT2.filter(t=>t.rr>=4.5).length)/Math.max(sysT2.length,1)*100;
              const lR=(sysT2.filter(t=>t.rr<-0.5).length)/Math.max(sysT2.length,1)*100;
              const ins=(()=>{
                if(!sysT2.length) return "Sin datos suficientes para evaluar el sistema en este período.";
                if(exp2>=0.5&&pf2!==null&&pf2>=1.5&&wr2>=50) return "The system maintains a solid statistical edge. Profitability appears consistent and supported by healthy performance characteristics rather than isolated outcomes.";
                if(exp2>0&&bW>20) return "The system remains profitable, although current results rely more heavily on a smaller number of high-performing trades. Edge sustainability should be monitored.";
                if(exp2>=0.3&&dd2<3&&lR<30) return "The system continues to generate positive returns with a balanced risk profile, suggesting a stable and sustainable edge.";
                if(exp2>0&&pf2!==null&&pf2<1.3) return "The system's statistical advantage appears weaker during this period, reducing the margin for execution errors. Focus on setup quality.";
                if(exp2<=0) return "The system is currently operating below breakeven. Prioritize reviewing setup validity and avoid expanding risk until the edge is re-established.";
                return "The system shows a moderate edge. Results are within expected range, though consistency across different trade outcomes could be improved.";
              })();
              return(
                <div style={{ background:`${G.accent}0a`, border:`1px solid ${G.accent}30`, borderRadius:10, padding:"14px 18px", marginBottom:32, display:"flex", gap:12, alignItems:"flex-start" }}>
                  <span style={{ fontSize:16, flexShrink:0, marginTop:1 }}>📊</span>
                  <div>
                    <div style={{ fontSize:9, color:G.accent, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>System Insight</div>
                    <div style={{ fontSize:12, color:G.textPrimary, lineHeight:1.65 }}>{ins}</div>
                  </div>
                </div>
              );
            })()}
            </>}

            {statsView === "ejecutor" && <>
            {/* ── SECCIÓN 2: Desempeño del Ejecutor ── */}
            {/* Ejecutor KPI cards 2×3 */}
            {(()=>{
              const eT   = analTrades.filter(t=>t.ejecutado);
              const eW   = eT.filter(t=>getResult(t)==="Win");
              const eL   = eT.filter(t=>getResult(t)==="Loss");
              const eWL  = eW.length+eL.length;
              const eWR  = eWL ? ((eW.length/eWL)*100).toFixed(1) : null;
              const eGW  = eW.reduce((s,t)=>s+t.rr,0);
              const eGL  = Math.abs(eL.reduce((s,t)=>s+t.rr,0));
              const ePF  = eGL>0 ? (eGW/eGL).toFixed(2) : eGW>0?"∞":null;
              const eExp = eT.length ? (eT.reduce((s,t)=>s+t.rr,0)/eT.length).toFixed(2) : null;
              const eAvgW= eW.length ? (eGW/eW.length).toFixed(2) : null;
              const eAvgL= eL.length ? (-(eGL/eL.length)).toFixed(2) : null;
              let ePeak=0,eDD=0,eRun=0;
              [...eT].sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(t=>{eRun+=t.rr;if(eRun>ePeak)ePeak=eRun;const d=ePeak-eRun;if(d>eDD)eDD=d;});
              const cards=[
                {label:"Win Rate",    val:eWR!==null?`${eWR}%`:"—",    col:eWR!==null?parseFloat(eWR)>=50?G.accent:G.red:G.textMuted},
                {label:"Prof. Factor",val:ePF??    "—",                 col:ePF&&ePF!=="—"&&parseFloat(ePF)>=1?G.accent:G.red},
                {label:"Drawdown",    val:eDD>0?`-${eDD.toFixed(2)}R`:"—", col:eDD>0?G.red:G.textMuted},
                {label:"Val. Esperado",val:eExp!==null?`${eExp>0?"+":""}${eExp}R`:"—", col:eExp!==null?pColor(parseFloat(eExp)):G.textMuted},
                {label:"Avg Win",     val:eAvgW!==null?`+${eAvgW}R`:"—", col:G.accent},
                {label:"Avg Loss",    val:eAvgL!==null?`${eAvgL}R`:"—", col:G.red},
              ];
              return(
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
                  {cards.map(c=>(
                    <div key={c.label} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:"12px 14px" }}>
                      <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:6 }}>{c.label}</div>
                      <div style={{ fontSize:20, fontWeight:500, color:c.col, fontFamily:G.fontUI, letterSpacing:"-0.03em", lineHeight:1 }}>{c.val}</div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Unified block: Execution Rate + Efficiency + CoI + CoO */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:1, marginBottom:12, background:G.border, borderRadius:10, overflow:"hidden" }}>

              {/* Execution Rate */}
              {(()=>{
                const analExecCount    = analTrades.filter(t=>t.ejecutado).length;
                const analNonExecCount = analTrades.filter(t=>!t.ejecutado).length;
                const analTotal        = analTrades.length;
                const analExecRate     = analTotal>0?Math.round((analExecCount/analTotal)*100):0;
                return(
                  <div style={{ background:G.surface, padding:"18px 16px", display:"flex", flexDirection:"column", gap:0 }}>
                    <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:10 }}>Execution Rate</div>
                    {/* Big % centered */}
                    <div style={{ textAlign:"center", marginBottom:14 }}>
                      <div style={{ fontSize:48, fontWeight:500, fontFamily:G.fontUI, color:execEffCol, lineHeight:1, letterSpacing:"-0.05em" }}>{analExecRate}%</div>
                    </div>
                    {/* Executed | Missed */}
                    <div style={{ display:"flex", justifyContent:"space-around", alignItems:"center", marginBottom:12, paddingBottom:12, borderBottom:`1px solid ${G.border}` }}>
                      <div style={{ textAlign:"center" }}>
                        <div style={{ fontSize:20, fontWeight:500, color:G.accent, fontFamily:G.fontMono, lineHeight:1 }}>{analExecCount}</div>
                        <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, marginTop:3 }}>Executed</div>
                      </div>
                      <div style={{ width:1, height:28, background:G.border }}/>
                      <div style={{ textAlign:"center" }}>
                        <div style={{ fontSize:20, fontWeight:500, color:G.red, fontFamily:G.fontMono, lineHeight:1 }}>{analNonExecCount}</div>
                        <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, marginTop:3 }}>Missed</div>
                      </div>
                    </div>
                    {/* Total Trades clickable */}
                    <button onClick={()=>setExecDetails(true)}
                      style={{ background:"none", border:"none", cursor:"pointer", padding:0, display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%" }}>
                      <span style={{ fontSize:10, color:G.textSec, fontFamily:G.fontDisplay }}>Total Trades: <span style={{ color:G.textPrimary, fontWeight:500 }}>{analTotal}</span></span>
                      <span style={{ fontSize:12, color:G.blue }}>→</span>
                    </button>
                  </div>
                );
              })()}

              {/* Execution Efficiency */}
              <div style={{ background:G.surface, padding:"18px 16px", display:"flex", flexDirection:"column", gap:8 }}>
                <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase" }}>Execution Efficiency</div>
                <div style={{ textAlign:"center", marginBottom:4 }}>
                  <div style={{ fontSize:48, fontWeight:500, fontFamily:G.fontUI, color:execEffCol, lineHeight:1, letterSpacing:"-0.05em" }}>
                    {execEff!==null?`${execEff.toFixed(1)}%`:"—"}
                  </div>
                  <div style={{ display:"inline-flex", marginTop:8, background:`${execEffCol}18`, border:`1px solid ${execEffCol}44`, borderRadius:5, padding:"3px 9px" }}>
                    <span style={{ fontSize:9, fontWeight:500, color:execEffCol, fontFamily:G.fontDisplay, letterSpacing:"0.06em" }}>{execEffStatus}</span>
                  </div>
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5, marginTop:2 }}>
                  {[["Executed R", fmtR(execR), pColor(execR)],["Missed R", fmtR(missedR), pColor(missedR)],["Total Available", fmtR(totalAvailR), G.textPrimary]].map(([l,v,c])=>(
                    <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:10 }}>
                      <span style={{ color:G.textSec }}>{l}</span>
                      <span style={{ color:c, fontFamily:G.fontMono, fontWeight:500 }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cost of Inaction */}
              <div style={{ background:G.surface, padding:"18px 16px", display:"flex", flexDirection:"column", gap:8 }}>
                <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase" }}>Cost of Inaction</div>
                <div style={{ fontSize:22, fontWeight:500, fontFamily:G.fontUI, color:coiR>0?G.red:coiR<0?G.accent:G.textMuted, lineHeight:1.1, letterSpacing:"-0.03em" }}>
                  {coiR>0?`+${coiR.toFixed(1)}R Perdidos`:coiR<0?`${coiR.toFixed(1)}R Ahorrados`:"0R"}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5, marginTop:2 }}>
                  {[["Missed Valid",`${coiCount}`,G.textPrimary],["Avg Missed R",fmtR(parseFloat(coiAvg)),pColor(parseFloat(coiAvg))],["Best Missed",coiBigWin!==null?`+${coiBigWin.toFixed(1)}R`:"—",G.accent],["Worst Missed",coiBigLoss!==null?`${coiBigLoss.toFixed(1)}R`:"—",G.red]].map(([l,v,c])=>(
                    <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:10 }}>
                      <span style={{ color:G.textSec }}>{l}</span>
                      <span style={{ color:c, fontFamily:G.fontMono, fontWeight:500 }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cost of Overtrading */}
              <div style={{ background:G.surface, padding:"18px 16px", display:"flex", flexDirection:"column", gap:8 }}>
                <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase" }}>Cost of Overtrading</div>
                <div style={{ fontSize:22, fontWeight:500, fontFamily:G.fontUI, color:cotR<0?G.red:cotR>0?G.yellow:G.textMuted, lineHeight:1.1, letterSpacing:"-0.03em" }}>
                  {cotR<0?`${cotR.toFixed(1)}R Perdidos`:cotR>0?`+${cotR.toFixed(1)}R Off-Plan`:"0R"}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5, marginTop:2 }}>
                  {[["Invalid Exec.",`${cotCount}`,G.textPrimary],["Avg Invalid R",fmtR(parseFloat(cotAvg)),pColor(parseFloat(cotAvg))],["Best Off-Plan",cotBigWin!==null?`+${cotBigWin.toFixed(1)}R`:"—",G.accent],["Worst Off-Plan",cotBigLoss!==null?`${cotBigLoss.toFixed(1)}R`:"—",G.red]].map(([l,v,c])=>(
                    <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:10 }}>
                      <span style={{ color:G.textSec }}>{l}</span>
                      <span style={{ color:c, fontFamily:G.fontMono, fontWeight:500 }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>


            {/* Executor Profile — Radar */}
            {(()=>{
              const allT  = analTrades;
              const total = allT.length;
              if(!total) return null;

              // 1. Discipline: valid trades / total trades
              const validT     = allT.filter(t=>t.validez>=VALID_MIN_STARS);
              const discipline = Math.round((validT.length/total)*100);

              // 2. Trust: executed valid / total valid
              const execValid  = validT.filter(t=>t.ejecutado);
              const trust      = validT.length ? Math.round((execValid.length/validT.length)*100) : 0;

              // 3. Risk: risk-compliant (executed valid + not-executed valid) / total
              const riskOk     = validT.length; // valid setups = risk-compliant behavior
              const risk       = Math.round((riskOk/total)*100);

              // 4. Consistency: post-win & post-loss stability
              const sorted = [...allT].sort((a,b)=>new Date(a.date)-new Date(b.date));
              let postWinOpp=0,postWinBad=0,postLossOpp=0,postLossBad=0;
              for(let i=1;i<sorted.length;i++){
                const prev=sorted[i-1], cur=sorted[i];
                const prevR=getResult(prev);
                if(prevR!=="Win"&&prevR!=="Loss") continue;
                const isBad = !cur.ejecutado&&cur.validez>=VALID_MIN_STARS || cur.ejecutado&&cur.validez<VALID_MIN_STARS;
                if(prevR==="Win"){  postWinOpp++;  if(isBad) postWinBad++;  }
                if(prevR==="Loss"){ postLossOpp++; if(isBad) postLossBad++; }
              }
              const pwStab = postWinOpp  ? 1-postWinBad/postWinOpp   : 1;
              const plStab = postLossOpp ? 1-postLossBad/postLossOpp : 1;
              const consistency = Math.round(((pwStab+plStab)/2)*100);

              const metrics = [
                { key:"discipline",  label:"Discipline",  score:discipline,  color:"#60a5fa",
                  title:"Discipline", formula:"Valid Trades / Total Trades × 100",
                  desc:"Measures how consistently the trader avoids invalid setups and follows the trading plan." },
                { key:"trust",       label:"Trust",       score:trust,       color:G.accent,
                  title:"Trust", formula:"Executed Valid Setups / Total Valid Setups × 100",
                  desc:"Measures how often the trader trusts and acts on valid opportunities instead of skipping them." },
                { key:"consistency", label:"Consistency", score:consistency, color:G.yellow,
                  title:"Consistency", formula:"(Post-Win Stability + Post-Loss Stability) / 2 × 100",
                  desc:"Measures whether recent results affect execution. High = stable behavior after wins and losses. Low = hesitation, revenge trading, or overconfidence." },
                { key:"risk",        label:"Risk",        score:risk,        color:"#a78bfa",
                  title:"Risk Adherence", formula:"Valid Setups (risk-compliant) / Total Trades × 100",
                  desc:"Measures adherence to risk management rules. Valid setups represent correct risk behavior." },
              ];

              // Radar SVG — larger
              const SIZE=220, CX=110, CY=110, R=78, N=4;
              const angleOf = i => (i/N)*2*Math.PI - Math.PI/2;
              const pt = (i, r) => ({
                x: CX + r * Math.cos(angleOf(i)),
                y: CY + r * Math.sin(angleOf(i)),
              });
              const rings = [25,50,75,100];
              const polyPts = metrics.map((m,i)=>pt(i, (m.score/100)*R));
              const poly = polyPts.map(p=>`${p.x},${p.y}`).join(" ");
              const score = Math.round(metrics.reduce((s,m)=>s+m.score,0)/metrics.length);
              const scoreCol = score>=85?G.accent:score>=65?G.blue:score>=40?G.yellow:G.red;

              return (
                <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:"18px 18px 14px", marginBottom:12 }}>
                  <SectionHeader title="Executor Profile"/>

                  {/* Radar — full width, centered */}
                  <div style={{ display:"flex", justifyContent:"center", marginBottom:4 }}>
                    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ overflow:"visible" }}>
                      {/* Ring grid */}
                      {rings.map(pct=>(
                        <polygon key={pct}
                          points={metrics.map((_,i)=>{ const p=pt(i,(pct/100)*R); return `${p.x},${p.y}`; }).join(" ")}
                          fill="none" stroke={G.border} strokeWidth={pct===100?1.5:0.7}
                          strokeDasharray={pct===100?"none":"3,3"}/>
                      ))}
                      {/* Axis lines */}
                      {metrics.map((_,i)=>{
                        const o=pt(i,R);
                        return <line key={i} x1={CX} y1={CY} x2={o.x} y2={o.y} stroke={G.border} strokeWidth={0.7}/>;
                      })}
                      {/* Data fill */}
                      <polygon points={poly} fill={`${G.blue}22`} stroke={G.blue} strokeWidth={2.2} strokeLinejoin="round"/>
                      {/* Colored dots */}
                      {polyPts.map((p,i)=>(
                        <circle key={i} cx={p.x} cy={p.y} r={4}
                          fill={metrics[i].color} stroke={G.surface} strokeWidth={1.5}/>
                      ))}
                      {/* Axis labels */}
                      {metrics.map((m,i)=>{
                        const lp=pt(i,R+16);
                        return(
                          <text key={i} x={lp.x} y={lp.y+4} textAnchor="middle"
                            fontSize={9} fill={m.color} fontFamily={G.fontDisplay}
                            fontWeight="700">{m.label}</text>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Score */}
                  <div style={{ textAlign:"center", marginBottom:16 }}>
                    <div style={{ fontSize:9, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.14em", textTransform:"uppercase", marginBottom:4 }}>Score</div>
                    <div style={{ fontSize:48, fontWeight:500, fontFamily:G.fontUI, color:scoreCol, lineHeight:1, letterSpacing:"-0.05em" }}>{score}</div>
                  </div>

                  {/* 2×2 metric grid */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"1px", background:G.border, borderRadius:8, overflow:"hidden" }}>
                    {metrics.map(m=>(
                      <div key={m.key} style={{ background:G.surfaceAlt, padding:"10px 12px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                          <div style={{ width:3, height:14, borderRadius:2, background:m.color, flexShrink:0 }}/>
                          <span style={{ fontSize:9, fontWeight:500, color:G.textSec, fontFamily:G.fontDisplay, letterSpacing:"0.08em", textTransform:"uppercase" }}>{m.label}</span>
                          <button onClick={()=>setProfileInfo(m)}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:9, color:G.textMuted, padding:0, lineHeight:1, flexShrink:0 }}>ℹ️</button>
                        </div>
                        <span style={{ fontSize:14, fontWeight:500, color:m.color, fontFamily:G.fontMono, letterSpacing:"-0.02em" }}>{m.score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Execution Insight */}
            <div style={{ background:`${G.blue}0e`, border:`1px solid ${G.blue}33`, borderRadius:10, padding:"14px 18px", marginBottom:32, display:"flex", alignItems:"flex-start", gap:12 }}>
              <span style={{ fontSize:16, flexShrink:0, marginTop:1 }}>💡</span>
              <div>
                <div style={{ fontSize:9, color:G.blue, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>Execution Insight</div>
                <div style={{ fontSize:12, color:G.textPrimary, lineHeight:1.6 }}>{getInsight()}</div>
              </div>
            </div>

            {/* Totales del período + Secuencia de Ejecución */}
            <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:32 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.14em", textTransform:"uppercase", fontFamily:G.fontDisplay }}>{mkTfOpts(T).find(o=>o.id===tf)?.label}</div>
                <div style={{ textAlign:"right" }}>
                  {(()=>{const ex=analTrades.filter(t=>t.ejecutado);const pnl=ex.reduce((s,t)=>s+t.pnl,0);const r=ex.reduce((s,t)=>s+t.rr,0);return(<><div style={{fontSize:14,fontWeight:500,fontFamily:G.fontUI,color:pColor(pnl),lineHeight:1,letterSpacing:"-0.03em"}}>{fmtD(pnl)}</div><div style={{fontSize:11,fontWeight:500,fontFamily:G.fontUI,color:pColor(r),letterSpacing:"-0.02em",marginTop:2}}>{fmtR(r)}</div></>);})()} 
                </div>
              </div>

              {/* Collapsible Secuencia de Ejecución */}
              <div style={{ border:`1px solid ${G.border}`, borderRadius:8, overflow:"hidden" }}>
                <button onClick={()=>setSeqOpen(o=>!o)}
                  style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"11px 14px", background:G.surfaceAlt, border:"none", cursor:"pointer", textAlign:"left" }}>
                  <span style={{ fontSize:11, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay }}>Secuencia de Ejecución</span>
                  <span style={{ fontSize:12, color:G.textMuted, transition:"transform 0.2s", display:"inline-block", transform:seqOpen?"rotate(180deg)":"rotate(0deg)" }}>▾</span>
                </button>
                {seqOpen && (
                  <div style={{ padding:"14px 14px 8px", display:"flex", flexDirection:"column", gap:18 }}>
                    {!monthlySeqs.length && <div style={{color:G.textMuted,fontSize:11}}>Sin datos</div>}
                    {monthlySeqs.map(({label,trades:mt})=>{
                      const count=mt.length,validCount=mt.filter(t=>t.validez>=VALID_MIN_STARS).length,achieved=validCount>=6;
                      const boxes=Math.max(10,count+(10-count%10===10?0:10-count%10));
                      const sorted=[...mt].sort((a,b)=>new Date(a.date)-new Date(b.date));
                      const resC=r=>r==="Win"?G.accent:r==="Loss"?G.red:r==="BE"?G.white:G.border;
                      const resBg=r=>r==="Win"?`${G.accent}22`:r==="Loss"?`${G.red}22`:r==="BE"?"rgba(232,237,248,0.08)":"transparent";
                      return(
                        <div key={label}>
                          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                            <span style={{fontSize:11,fontWeight:500,fontFamily:G.fontDisplay}}>{label}</span>
                            {achieved&&<span style={{fontSize:13}}>🏆</span>}
                            <span style={{fontSize:9,color:G.textSec,marginLeft:"auto"}}>{validCount} válidos · {count} ejec.</span>
                          </div>
                          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                            {Array.from({length:boxes}).map((_,i)=>{
                              const t=sorted[i],r=t?getResult(t):null,counts=t&&t.validez>=VALID_MIN_STARS;
                              return(<div key={i} title={t?`${t.date} · ${t.pair} · ${r||"BE"}`:""} style={{width:24,height:24,borderRadius:"50%",background:r?resBg(r):G.surfaceAlt,border:`2px solid ${r?resC(r):G.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,color:r?resC(r):G.textMuted,fontWeight:500,flexShrink:0,boxShadow:counts&&r?`0 0 5px ${resC(r)}44`:"none",opacity:t&&!counts?0.4:1}}>{r==="Win"?"W":r==="Loss"?"L":r==="BE"?"B":""}</div>);
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            </>}

            {statsView === "mental" && <>
            {/* ── SECCIÓN 4: Performance Psicológico ── */}
            <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, marginBottom:32 }}>
              <SectionHeader title={T("Mental State vs Performance")}/>
              {!mentalStateAnalysis.length&&<div style={{color:G.textMuted,fontSize:11,textAlign:"center",padding:"18px 0"}}>{T("Sin datos de estado mental en este período")}</div>}
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
                  <thead><tr style={{ borderBottom:`1px solid ${G.border}` }}>{[T("Estado Mental"),"Total","Exec","Exec Rate","Win Rate","Net PnL","Missed Profit","Avoided Loss"].map(h=><th key={h} style={{padding:"7px 12px",textAlign:"left",color:G.textSec,fontWeight:400,fontSize:9,letterSpacing:"0.1em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead>
                  <tbody>
                    {mentalStateAnalysis.map(r=>{
                      const avoidedLoss=r.avoidedLoss||0;
                      return(
                        <tr key={r.state} className="rh" style={{borderBottom:`1px solid ${G.border}`}}>
                          <td style={{padding:"10px 12px"}}><MentalStateChip val={r.state}/></td>
                          <td style={{padding:"10px 12px",color:G.textSec}}>{r.total}</td>
                          <td style={{padding:"10px 12px",color:G.textSec}}>{r.exec}</td>
                          <td style={{padding:"10px 12px"}}>{r.exec>0?<span style={{color:parseFloat((r.exec/r.total*100).toFixed(0))>=70?G.accent:G.yellow}}>{(r.exec/r.total*100).toFixed(0)}%</span>:<span style={{color:G.textMuted}}>—</span>}</td>
                          <td style={{padding:"10px 12px"}}>{r.winRate!=="—"?<span style={{color:parseFloat(r.winRate)>=50?G.accent:G.red}}>{r.winRate}%</span>:<span style={{color:G.textMuted}}>—</span>}</td>
                          <td style={{padding:"10px 12px",fontFamily:G.fontMono,whiteSpace:"nowrap"}}><span style={{color:pColor(r.netPnl)}}>{fmtD(r.netPnl)}</span></td>
                          <td style={{padding:"10px 12px",fontFamily:G.fontMono,whiteSpace:"nowrap"}}>{r.missedProfit>0?<span style={{color:G.yellow}}>{fmtD(r.missedProfit).replace(/^[+-]/,"")}</span>:<span style={{color:G.textMuted}}>—</span>}</td>
                          <td style={{padding:"10px 12px",fontFamily:G.fontMono,whiteSpace:"nowrap"}}>{avoidedLoss>0?<span style={{color:G.accent}}>{fmtD(avoidedLoss).replace(/^[+-]/,"")}</span>:<span style={{color:G.textMuted}}>—</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            </>}
          </div>
          );
        })()}

        {/* ══════════ ANALYTICS ════════════════════════════════════════════ */}
        {tab === "analytics" && (
          <div className="fade-up">
            <SystemVsExecutor analTrades={analTrades}/>
          </div>
        )}

        {/* ══════════ REPORTES ═════════════════════════════════════════════ */}
        {showBt && <Backtesting key={btEpoch} active={tab === "backtesting"} loc={tab === "backtesting" ? routerLocation : btLoc.current} theme={theme} G={G} lang={lang} TradeForm={TradeForm} Avatar={Avatar} avatar={avatar}/>}
        {tab === "reportes" && <ReportesTab trades={trades} setExportModal={setExportModal} setImportModal={setImportModal} importFeedback={importFeedback} setImportFeedback={setImportFeedback}/>}

      </main>

      {/* ── EXECUTION DETAILS BOTTOM SHEET ── */}
      {execDetails && (()=>{
        const validT = analTrades.filter(t=>t.validez>=VALID_MIN_STARS);
        const execT  = analTrades.filter(t=>t.ejecutado);

        // Section 1: Execution Rate by Setup
        const setupExec = {};
        validT.forEach(t=>{
          const k = t.setup||"Otro";
          if(!setupExec[k]) setupExec[k]={total:0,exec:0};
          setupExec[k].total++;
          if(t.ejecutado) setupExec[k].exec++;
        });
        const execBySetup = Object.entries(setupExec)
          .map(([s,d])=>({ setup:s, rate:d.total?Math.round((d.exec/d.total)*100):0, exec:d.exec, total:d.total }))
          .sort((a,b)=>b.rate-a.rate);

        // Section 2: Win Rate by Executed Setup
        const setupWR = {};
        execT.forEach(t=>{
          const k = t.setup||"Otro";
          if(!setupWR[k]) setupWR[k]={wins:0,losses:0};
          const r = getResult(t);
          if(r==="Win")  setupWR[k].wins++;
          if(r==="Loss") setupWR[k].losses++;
        });
        const wrBySetup = Object.entries(setupWR)
          .map(([s,d])=>{ const wl=d.wins+d.losses; return { setup:s, wr:wl?Math.round((d.wins/wl)*100):0, wins:d.wins, losses:d.losses }; })
          .sort((a,b)=>b.wr-a.wr);

        return(
          <div onClick={()=>setExecDetails(false)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:9900, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
            <div onClick={e=>e.stopPropagation()}
              style={{ background:G.surface, borderRadius:"14px 14px 0 0", width:"100%", maxWidth:520, maxHeight:"80vh",
                display:"flex", flexDirection:"column", boxShadow:"0 -8px 40px rgba(0,0,0,0.4)" }}>
              {/* Handle + header */}
              <div style={{ padding:"12px 20px 0", flexShrink:0 }}>
                <div style={{ width:36, height:4, borderRadius:2, background:G.border, margin:"0 auto 14px" }}/>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                  <span style={{ fontSize:15, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary }}>Execution Details</span>
                  <button onClick={()=>setExecDetails(false)}
                    style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:20, lineHeight:1 }}>×</button>
                </div>
              </div>
              {/* Scrollable content */}
              <div style={{ overflowY:"auto", flex:1, padding:"0 20px 24px" }}>

                {/* Section 1 */}
                <div style={{ fontSize:9, color:G.textSec, letterSpacing:"0.12em", textTransform:"uppercase",
                  fontFamily:G.fontDisplay, marginBottom:10 }}>Execution Rate by Setup</div>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {execBySetup.length===0 && <div style={{ color:G.textMuted, fontSize:11 }}>Sin datos</div>}
                  {execBySetup.map(row=>{
                    const col = row.rate>=80?G.accent:row.rate>=50?G.yellow:G.red;
                    return(
                      <div key={row.setup} style={{ display:"flex", alignItems:"center", gap:10 }}>
                        <div style={{ width:72, flexShrink:0, fontSize:11, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay }}>{row.setup}</div>
                        <div style={{ flex:1, height:6, background:G.surfaceAlt, borderRadius:3, overflow:"hidden" }}>
                          <div style={{ height:"100%", width:`${row.rate}%`, background:col, borderRadius:3, transition:"width 0.4s" }}/>
                        </div>
                        <div style={{ width:80, flexShrink:0, textAlign:"right", fontSize:11, fontFamily:G.fontMono, color:col, fontWeight:500 }}>
                          {row.rate}% <span style={{ color:G.textMuted, fontWeight:400, fontSize:9 }}>({row.exec}/{row.total})</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* ── EXPECTANCY BY TIME MODAL ── */}
      {expTimeModal && (
        <div onClick={()=>setExpTimeModal(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div onClick={e=>e.stopPropagation()} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:24, width:"100%", maxWidth:300 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
              <div>
                <div style={{ fontSize:13, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary }}>{expTimeModal.hour===0?"12 am":expTimeModal.hour<12?`${expTimeModal.hour} am`:expTimeModal.hour===12?"12 pm":`${expTimeModal.hour-12} pm`} · {expTimeModal.market}</div>
              </div>
              <button onClick={()=>setExpTimeModal(null)} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:18, lineHeight:1 }}>×</button>
            </div>
            {/* Main stat */}
            <div style={{ textAlign:"center", padding:"14px 0", background:G.surfaceAlt, borderRadius:9, marginBottom:14 }}>
              <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>Expectancy</div>
              <div style={{ fontSize:36, fontWeight:500, fontFamily:G.fontMono, color:pColor(expTimeModal.exp), lineHeight:1, letterSpacing:"-0.04em" }}>
                {expTimeModal.exp>=0?"+":""}{expTimeModal.exp.toFixed(2)}R
              </div>
            </div>
            {/* Stats grid */}
            <div style={{ display:"flex", flexDirection:"column", gap:0, marginBottom:14 }}>
              {[
                ["Total R",   `${expTimeModal.r>=0?"+":""}${expTimeModal.r.toFixed(2)}R`, pColor(expTimeModal.r)],
                ["P/L",       `${expTimeModal.pnl>=0?"+":"−"}$${Math.abs(expTimeModal.pnl).toFixed(0)}`,  pColor(expTimeModal.pnl)],
                ["Trades",    `${expTimeModal.trades}`,  G.textPrimary],
                ["Win Rate",  `${expTimeModal.wr}%`,     expTimeModal.wr>=50?G.accent:G.red],
              ].map(([l,v,c])=>(
                <div key={l} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${G.border}` }}>
                  <span style={{ fontSize:11, color:G.textSec, fontFamily:G.fontDisplay }}>{l}</span>
                  <span style={{ fontSize:12, fontWeight:500, color:c, fontFamily:G.fontMono }}>{v}</span>
                </div>
              ))}
            </div>
            {/* Best / Worst window */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {[["Best Window", expTimeModal.best, G.accent],["Worst Window", expTimeModal.worst, G.red]].map(([label,val,col])=>(
                <div key={label} style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"10px 10px" }}>
                  <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontDisplay, letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:5 }}>{label}</div>
                  <div style={{ fontSize:val==="Insufficient data"?9:11, fontWeight:500, color:val==="Insufficient data"?G.textMuted:col, fontFamily:G.fontMono, lineHeight:1.3 }}>{val||"—"}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── DETALLE DE GRUPO ── */}
      {setupModal && <GroupModal title={setupModal.setup} data={setupModal} onClose={()=>setSetupModal(null)}
        onViewTrades={()=>openGroupInTrades({ setup:setupModal.setup, stars:VALID_STARS })}/>}
      {confModal && <GroupModal title={confModal.label} data={confModal} onClose={()=>setConfModal(null)}
        onViewTrades={()=>openGroupInTrades({ confluencia:confModal.label, stars:VALID_STARS })}/>}
      {validezModal && <GroupModal title={<>Validez {validezModal.n>0 ? <ValidityStars G={G} value={validezModal.n} size={13}/> : "—"}</>} data={validezModal} onClose={()=>setValidezModal(null)}
        onViewTrades={()=>openGroupInTrades({ stars:[validezModal.n] })}/>}

      {/* ── EXECUTOR PROFILE INFO MODAL ── */}
      {profileInfo && (
        <div onClick={()=>setProfileInfo(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div onClick={e=>e.stopPropagation()} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:24, width:"100%", maxWidth:340 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
              <span style={{ fontSize:13, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary }}>{profileInfo.title}</span>
              <button onClick={()=>setProfileInfo(null)} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:18, lineHeight:1 }}>×</button>
            </div>
            <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"10px 12px", marginBottom:12 }}>
              <div style={{ fontSize:8, color:G.textMuted, letterSpacing:"0.12em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:5 }}>Formula</div>
              <div style={{ fontSize:11, color:G.accent, fontFamily:G.fontMono, lineHeight:1.5 }}>{profileInfo.formula}</div>
            </div>
            <div style={{ fontSize:11, color:G.textSec, lineHeight:1.65 }}>{profileInfo.desc}</div>
          </div>
        </div>
      )}

      {/* ── EXPORT MODAL ── */}
      {exportModal && (
        <div onClick={()=>setExportModal(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:28, width:"100%", maxWidth:380 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
              <div>
                <div style={{ fontSize:15, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary, marginBottom:2 }}>Export Data</div>
                <div style={{ fontSize:10, color:G.textSec }}>{trades.length} trades disponibles</div>
              </div>
              <button onClick={()=>setExportModal(false)} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:18 }}>×</button>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {[
                { fmt:"xlsx", icon:"📊", label:"Excel (.xlsx)", sub:"Hoja de cálculo editable", col:G.accent },
                { fmt:"csv",  icon:"📋", label:"CSV (.csv)",   sub:"Compatible con cualquier app", col:G.blue },
                { fmt:"json", icon:"💾", label:"Backup (.json)",sub:"Respaldo completo del dashboard", col:"#a78bfa" },
              ].map(opt=>(
                <button key={opt.fmt} onClick={()=>{ opt.fmt==="json"?exportJSON(allTrades):opt.fmt==="csv"?exportCSV(allTrades):exportXLSX(allTrades); setExportModal(false); }}
                  style={{ display:"flex", alignItems:"center", gap:14, background:`${opt.col}0e`, border:`1px solid ${opt.col}33`, borderRadius:10, padding:"14px 16px", cursor:"pointer", textAlign:"left", transition:"all 0.15s" }}>
                  <span style={{ fontSize:24, flexShrink:0 }}>{opt.icon}</span>
                  <div>
                    <div style={{ fontSize:12, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay, marginBottom:2 }}>{opt.label}</div>
                    <div style={{ fontSize:10, color:G.textSec }}>{opt.sub}</div>
                  </div>
                  <span style={{ marginLeft:"auto", color:opt.col, fontSize:14 }}>↓</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── IMPORT MODAL ── */}
      {importModal && !importConfirm && (
        <div onClick={()=>setImportModal(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:28, width:"100%", maxWidth:420 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
              <div>
                <div style={{ fontSize:15, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary, marginBottom:2 }}>Import Data</div>
                <div style={{ fontSize:10, color:G.textSec }}>Soporta .xlsx, .csv, .json</div>
              </div>
              <button onClick={()=>setImportModal(false)} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:18 }}>×</button>
            </div>
            <div style={{ border:`2px dashed ${G.border}`, borderRadius:10, padding:"32px 20px", textAlign:"center", marginBottom:16, position:"relative" }}>
              <div style={{ fontSize:32, marginBottom:8 }}>📁</div>
              <div style={{ fontSize:12, color:G.textPrimary, fontWeight:500, marginBottom:4 }}>Selecciona un archivo</div>
              <div style={{ fontSize:10, color:G.textMuted, marginBottom:16 }}>Excel, CSV o Backup JSON</div>
              <input type="file" accept=".xlsx,.csv,.json"
                style={{ position:"absolute", inset:0, opacity:0, cursor:"pointer", width:"100%", height:"100%" }}
                onChange={async e => {
                  const file = e.target.files?.[0]; if(!file) return;
                  setImportLoading(true);
                  try {
                    const result = await parseImportFile(file);
                    if (result.needsMapping) {
                      // Auto-detect mapping from saved or Notion heuristic
                      const saved = savedMappings[Object.keys(result.csvHeaders).join(",")] || null;
                      const autoMap = {};
                      result.csvHeaders.forEach(h => {
                        const hl = h.toLowerCase().replace(/[^a-z0-9]/g,"");
                        const match =
                          saved?.[h] ??
                          (hl==="date"?"date":hl==="time"||hl==="hora"?"hora":hl==="pair"||hl==="asset"||hl==="symbol"?"pair"
                          :hl==="session"||hl==="sesion"?"sesion":hl==="setup"?"setup"
                          :hl==="result"||hl==="outcome"?"result":hl==="rr"||hl==="ratio"||hl==="riskreward"?"rr"
                          :hl==="pl"||hl==="pnl"||hl==="profit"?"pnl":hl==="risk"||hl==="capital"?"capital"
                          :hl==="executed"||hl==="ejecutado"?"ejecutado":hl==="validez"||hl==="validity"?"validez"
                          :hl==="confluencias"||hl==="confluences"?"confluencias":hl==="mental"||hl==="estadomental"?"estado_mental"
                          :hl==="link"||hl==="url"?"link":hl==="notes"||hl==="notas"?"notas":"__ignore__");
                        autoMap[h] = match;
                      });
                      setImportMapping({ csvHeaders: result.csvHeaders, rows: result.raw, mapping: autoMap, saveMapping: false });
                      setImportModal(false);
                    } else {
                      setImportConfirm(result);
                    }
                  } catch(err) {
                    setImportFeedback({ ok:false, msg:err.message });
                    setImportModal(false);
                  } finally { setImportLoading(false); }
                }}
              />
              {importLoading && <div style={{ fontSize:11, color:G.blue }}>Procesando...</div>}
            </div>
            <div style={{ fontSize:10, color:G.textMuted, lineHeight:1.6, background:`${G.blue}0a`, border:`1px solid ${G.blue}22`, borderRadius:8, padding:"10px 12px" }}>
              ℹ Los datos importados se <strong style={{color:G.textSec}}>fusionarán</strong> con los trades existentes. Los trades con ID duplicado serán omitidos.
            </div>
          </div>
        </div>
      )}

      {/* ── COLUMN MAPPING MODAL ── */}
      {importMapping && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:12, overflowY:"auto" }}>
          <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, width:"100%", maxWidth:520, maxHeight:"90vh", display:"flex", flexDirection:"column" }}>
            {/* Header */}
            <div style={{ padding:"20px 24px 16px", borderBottom:`1px solid ${G.border}`, flexShrink:0 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                <div style={{ fontSize:15, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary }}>Column Mapping</div>
                <button onClick={()=>setImportMapping(null)} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:18 }}>×</button>
              </div>
              <div style={{ fontSize:10, color:G.textSec }}>{importMapping.rows.length} filas · {importMapping.csvHeaders.length} columnas detectadas</div>
            </div>

            {/* Preview row */}
            <div style={{ padding:"12px 24px", background:G.surfaceAlt, borderBottom:`1px solid ${G.border}`, flexShrink:0 }}>
              <div style={{ fontSize:8, color:G.textMuted, letterSpacing:"0.12em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:6 }}>Vista previa — primera fila</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {importMapping.csvHeaders.map(h => (
                  <div key={h} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:6, padding:"3px 8px" }}>
                    <span style={{ fontSize:8, color:G.textMuted, display:"block" }}>{h}</span>
                    <span style={{ fontSize:9, color:G.textPrimary, fontFamily:G.fontMono }}>{String(importMapping.rows[0]?.[h]||"").slice(0,18)||"—"}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mapping rows */}
            <div style={{ overflowY:"auto", flex:1, padding:"16px 24px" }}>
              <div style={{ fontSize:8, color:G.textMuted, letterSpacing:"0.12em", textTransform:"uppercase", fontFamily:G.fontDisplay, marginBottom:10 }}>Asigna cada columna del CSV a un campo del dashboard</div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {importMapping.csvHeaders.map(csvCol => (
                  <div key={csvCol} style={{ display:"grid", gridTemplateColumns:"1fr auto 1fr", alignItems:"center", gap:10 }}>
                    <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:7, padding:"8px 10px" }}>
                      <div style={{ fontSize:10, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay }}>{csvCol}</div>
                      <div style={{ fontSize:8, color:G.textMuted, fontFamily:G.fontMono, marginTop:2 }}>{String(importMapping.rows[0]?.[csvCol]||"").slice(0,20)||"—"}</div>
                    </div>
                    <span style={{ fontSize:14, color:G.textMuted }}>→</span>
                    <select value={importMapping.mapping[csvCol]||"__ignore__"}
                      onChange={e => setImportMapping(m => ({ ...m, mapping: { ...m.mapping, [csvCol]: e.target.value } }))}
                      style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, color:G.textPrimary, borderRadius:7, padding:"8px 10px", fontSize:10, fontFamily:G.fontDisplay, cursor:"pointer", appearance:"auto" }}>
                      {DASHBOARD_FIELDS.map(f => (
                        <option key={f.key} value={f.key}>{f.label}{f.hint?` (${f.hint})`:""}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding:"16px 24px", borderTop:`1px solid ${G.border}`, flexShrink:0 }}>
              <label style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14, cursor:"pointer" }}>
                <input type="checkbox" checked={importMapping.saveMapping}
                  onChange={e => setImportMapping(m => ({ ...m, saveMapping: e.target.checked }))}/>
                <span style={{ fontSize:11, color:G.textSec }}>Guardar este mapeo para futuros imports</span>
              </label>
              <div style={{ display:"flex", gap:10 }}>
                <button onClick={()=>setImportMapping(null)}
                  style={{ flex:1, background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:8, padding:"10px 0", cursor:"pointer", fontFamily:G.fontDisplay, fontSize:12 }}>
                  Cancelar
                </button>
                <button onClick={()=>{
                  if (importMapping.saveMapping) {
                    const key = importMapping.csvHeaders.join(",");
                    const updated = { ...savedMappings, [key]: importMapping.mapping };
                    setSavedMappings(updated);
                    try { localStorage.setItem("doersx_col_mappings", JSON.stringify(updated)); } catch {}
                  }
                  const mapped = applyMapping(importMapping.rows, importMapping.mapping);
                  setImportMapping(null);
                  setImportConfirm({ trades: mapped, source: "csv" });
                }}
                  style={{ flex:2, background:G.accent, border:"none", color:G.bg, borderRadius:8, padding:"10px 0", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>
                  Continuar →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── IMPORT CONFIRM DIALOG ── */}
      {importConfirm && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:28, width:"100%", maxWidth:400 }}>
            <div style={{ fontSize:15, fontWeight:500, fontFamily:G.fontDisplay, color:G.textPrimary, marginBottom:6 }}>Confirmar Importación</div>
            <div style={{ fontSize:11, color:G.textSec, marginBottom:20, lineHeight:1.6 }}>
              Se encontraron <strong style={{color:G.textPrimary}}>{importConfirm.trades.length} trades</strong> válidos en el archivo ({importConfirm.source.toUpperCase()}).
              Los trades con ID existente serán omitidos automáticamente.
            </div>
            <div style={{ background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:14, padding:"10px 14px", marginBottom:20, fontSize:10, color:G.textMuted }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}><span>Trades en archivo</span><span style={{color:G.textPrimary,fontFamily:G.fontMono}}>{importConfirm.trades.length}</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span>Trades actuales</span><span style={{color:G.textPrimary,fontFamily:G.fontMono}}>{trades.length}</span></div>
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={()=>setImportConfirm(null)}
                style={{ flex:1, background:"none", border:`1px solid ${G.border}`, color:G.textSec, borderRadius:8, padding:"10px 0", cursor:"pointer", fontFamily:G.fontDisplay, fontSize:12 }}>
                Cancelar
              </button>
              <button onClick={async ()=>{
                  const existingIds = new Set(allTrades.map(t=>t.id));
                  const newTrades   = importConfirm.trades.filter(t=>!existingIds.has(t.id));
                  let ok=0, fail=0;
                  for(const t of newTrades){ try{ await addTrade(t); ok++; }catch{ fail++; } }
                  setImportConfirm(null);
                  setImportModal(false);
                  setImportFeedback({ ok:true, msg:`Importación completada: ${ok} trades añadidos${fail?`, ${fail} errores`:""}` });
                }}
                style={{ flex:1, background:G.accent, border:"none", color:G.bg, borderRadius:8, padding:"10px 0", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>
                Importar {importConfirm.trades.length} trades
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </SettingsCtx.Provider>
  );
}
