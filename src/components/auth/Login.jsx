import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";

// Tokens del tema oscuro de la app (la pantalla de acceso aparece antes de cargar los ajustes).
export const T = { bg:"#080808", surface:"#111111", surfaceAlt:"#191919", border:"#2a2a2a", accent:"#C6F54A", accentDim:"rgba(198,245,74,0.10)",
  red:"#E94C70", text:"#F2F2F2", sec:"#9a9a9a", font:"'Satoshi','Inter',system-ui,sans-serif" };
const css = `@import url('https://api.fontshare.com/v2/css?f[]=satoshi@300,400,500,700&display=swap');`;
const input = { width:"100%", height:42, background:T.bg, color:T.text, border:`1px solid ${T.border}`, borderRadius:12, padding:"0 14px", fontSize:13, outline:"none", fontFamily:T.font };
const primary = { width:"100%", height:42, background:T.accent, color:T.bg, border:"none", borderRadius:12, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:T.font };
const ghost = { ...primary, background:"transparent", color:T.text, border:`1px solid ${T.border}` };
const link = { background:"none", border:"none", color:T.sec, fontSize:12, cursor:"pointer", fontFamily:T.font, padding:4 };

function Shell({ title, children }) {
  return (
    <div style={{ minHeight:"100dvh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center", padding:20, fontFamily:T.font }}>
      <style>{css}</style>
      <div style={{ width:"100%", maxWidth:360, background:T.surface, border:`1px solid ${T.border}`, borderRadius:24, padding:24, display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ fontSize:22, fontWeight:500, color:T.text }}>Doers<span style={{ color:T.accent }}>X</span></div>
        <div style={{ fontSize:13, color:T.sec, marginBottom:4 }}>{title}</div>
        {children}
      </div>
    </div>
  );
}
const Msg = ({ m }) => m ? <div role="alert" style={{ fontSize:12, color:m.ok ? T.accent : T.red, background:m.ok ? T.accentDim : "rgba(233,76,112,0.12)", borderRadius:10, padding:"9px 12px" }}>{m.text}</div> : null;
const friendly = e => /invalid login/i.test(e) ? "Correo o contraseña incorrectos."
  : /not confirmed/i.test(e) ? "Confirma tu correo antes de entrar (revisa tu bandeja)."
  : /signups? not allowed|signup is disabled/i.test(e) ? "El registro está cerrado por ahora."
  : /at least|weak/i.test(e) ? "La contraseña debe tener al menos 8 caracteres." : e;

export default function Login() {
  const [mode, setMode] = useState("in");   // in | up | reset
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const auth = supabase.auth;
    const { data, error } = mode === "in" ? await auth.signInWithPassword({ email, password })
      : mode === "up" ? await auth.signUp({ email, password, options:{ emailRedirectTo:window.location.origin } })
      : await auth.resetPasswordForEmail(email, { redirectTo:window.location.origin });
    setBusy(false);
    if (error) return setMsg({ text:friendly(error.message) });
    if (mode === "up" && !data.session) setMsg({ ok:true, text:"Cuenta creada. Revisa tu correo para confirmarla." });
    if (mode === "reset") setMsg({ ok:true, text:"Si el correo existe, recibirás un enlace para cambiar la contraseña." });
  }
  const google = async () => {
    setMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider:"google", options:{ redirectTo:window.location.origin } });
    if (error) setMsg({ text:error.message });
  };
  const go = m => { setMode(m); setMsg(null); };

  return (
    <Shell title={mode === "in" ? "Inicia sesión" : mode === "up" ? "Crea tu cuenta" : "Recupera tu contraseña"}>
      {mode !== "reset" && <><button type="button" style={ghost} onClick={google}>Continuar con Google</button>
        <div style={{ textAlign:"center", fontSize:11, color:T.sec }}>o con tu correo</div></>}
      <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:10 }}>
        <input style={input} type="email" required autoComplete="email" placeholder="Correo" value={email} onChange={e => setEmail(e.target.value)}/>
        {mode !== "reset" && <input style={input} type="password" required minLength={8} placeholder="Contraseña"
          autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)}/>}
        <Msg m={msg}/>
        <button style={{ ...primary, opacity:busy ? 0.6 : 1 }} disabled={busy}>{mode === "in" ? "Entrar" : mode === "up" ? "Crear cuenta" : "Enviar enlace"}</button>
      </form>
      <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap" }}>
        {mode === "in" ? <><button style={link} onClick={() => go("up")}>Crear cuenta</button><button style={link} onClick={() => go("reset")}>Olvidé mi contraseña</button></>
          : <button style={link} onClick={() => go("in")}>← Volver a entrar</button>}
      </div>
    </Shell>
  );
}

// Tras abrir el enlace del correo de recuperación.
export function NewPassword({ onDone }) {
  const [password, setPassword] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    error ? setMsg({ text:friendly(error.message) }) : onDone();
  }
  return (
    <Shell title="Elige una contraseña nueva">
      <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:10 }}>
        <input style={input} type="password" required minLength={8} autoComplete="new-password" placeholder="Contraseña nueva" value={password} onChange={e => setPassword(e.target.value)}/>
        <Msg m={msg}/>
        <button style={{ ...primary, opacity:busy ? 0.6 : 1 }} disabled={busy}>Guardar</button>
      </form>
    </Shell>
  );
}
