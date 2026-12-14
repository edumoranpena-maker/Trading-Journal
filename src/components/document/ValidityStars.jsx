// Validez de un trade de Backtesting: 1–5 estrellas (4 o 5 = modelo válido). No se usa en Trades ni Stats.
const STAR = "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";
export const isValidModel = n => Number(n) >= 4;

export default function ValidityStars({ G, value, onChange, size = 18, lang }) {
  const n = Number(value) || 0, en = lang === "en";
  const star = i => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={i <= n ? G.yellow : G.textMuted} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display:"block", opacity:i <= n ? 1 : 0.45 }}><path d={STAR}/></svg>;
  if (!onChange) return <div role="img" aria-label={en ? `Validity: ${n} of 5` : `Validez: ${n} de 5`} style={{ display:"flex", gap:4 }}>{[1,2,3,4,5].map(i => <span key={i}>{star(i)}</span>)}</div>;
  return <div role="radiogroup" aria-label={en ? "Validity" : "Validez"} style={{ display:"flex" }}>{[1,2,3,4,5].map(i =>
    <button key={i} type="button" role="radio" aria-checked={i === n} aria-label={en ? `${i} of 5` : `${i} de 5`} onClick={() => onChange(i)} style={{ background:"none", border:"none", padding:"4px 3px", cursor:"pointer" }}>{star(i)}</button>)}</div>;
}
