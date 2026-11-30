// ─── Utilidades de exportación de reportes (PDF / imagen) ─────────────────────
// Las librerías se cargan bajo demanda desde cdnjs (igual que jsPDF en App.jsx),
// así no hay que añadir dependencias nuevas al package.json.

const JSPDF_SRC       = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
const HTML2CANVAS_SRC = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";

const pending = {};
function loadScript(src) {
  if (pending[src]) return pending[src];
  pending[src] = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => { delete pending[src]; reject(new Error("No se pudo cargar " + src)); };
    document.head.appendChild(s);
  });
  return pending[src];
}

export async function loadJsPDF() {
  if (!window.jspdf) await loadScript(JSPDF_SRC);
  return window.jspdf.jsPDF;
}

export async function loadHtml2Canvas() {
  if (!window.html2canvas) await loadScript(HTML2CANVAS_SRC);
  return window.html2canvas;
}

/**
 * Captura un nodo del DOM como canvas.
 * El nodo puede vivir fuera de pantalla (left: -10000px); en el clon se mueve
 * al <body> en (0,0) para que html2canvas no lo recorte.
 */
export async function captureNode(node, { scale = 2, backgroundColor = "#ffffff" } = {}) {
  const html2canvas = await loadHtml2Canvas();
  // Esperar a que las fuentes web estén listas para que el texto no cambie de métrica
  try { if (document.fonts?.ready) await document.fonts.ready; } catch {}
  const id = "__capture_" + Math.random().toString(36).slice(2);
  node.setAttribute("data-capture-id", id);
  try {
    return await html2canvas(node, {
      scale,
      backgroundColor,
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      onclone: (doc) => {
        // Sacamos el nodo de los contenedores de la app (animaciones, overflow, left:-10000px…)
        // y lo dejamos solo en el <body> del clon, en (0,0) y a tamaño real.
        const el = doc.querySelector(`[data-capture-id="${id}"]`);
        if (!el) return;
        const holder = doc.createElement("div");
        holder.style.cssText = `position:absolute;left:0;top:0;width:${el.offsetWidth}px;margin:0;padding:0;opacity:1;transform:none;animation:none;`;
        el.style.animation = "none";
        holder.appendChild(el);
        [...doc.body.children].forEach(n => { n.style.display = "none"; });
        doc.body.appendChild(holder);
        holder.style.display = "block";
      },
    });
  } finally {
    node.removeAttribute("data-capture-id");
  }
}

/** Une varios canvas verticalmente. Reduce la escala si supera el límite del navegador. */
export function stackCanvases(canvases, maxHeight = 16000) {
  if (canvases.length === 1) return canvases[0];
  const w = canvases[0].width;
  const totalH = canvases.reduce((s, c) => s + c.height, 0);
  const k = Math.min(1, maxHeight / totalH);
  const out = document.createElement("canvas");
  out.width  = Math.round(w * k);
  out.height = Math.round(totalH * k);
  const ctx = out.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);
  let y = 0;
  canvases.forEach(c => {
    const h = Math.round(c.height * k);
    ctx.drawImage(c, 0, y, out.width, h);
    y += h;
  });
  return out;
}

export function downloadCanvasPNG(canvas, fileName) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) return reject(new Error("No se pudo generar la imagen"));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      resolve();
    }, "image/png");
  });
}

/** PDF con una página por canvas; cada página tiene la misma proporción que su canvas. */
export async function canvasesToPDF(canvases, fileName, { pageWidthMm = 210 } = {}) {
  const jsPDF = await loadJsPDF();
  let doc = null;
  canvases.forEach((c, i) => {
    const hMm = pageWidthMm * (c.height / c.width);
    const fmt = [pageWidthMm, hMm];
    if (!doc) doc = new jsPDF({ orientation: hMm > pageWidthMm ? "portrait" : "landscape", unit: "mm", format: fmt });
    else doc.addPage(fmt, hMm > pageWidthMm ? "portrait" : "landscape");
    doc.addImage(c.toDataURL("image/png"), "PNG", 0, 0, pageWidthMm, hMm, undefined, "FAST");
  });
  doc.save(fileName);
}

export function reportFileName(reportType, periodLabel, ext) {
  const slug = String(periodLabel || "periodo").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").toLowerCase();
  return `pulsecore_${reportType}_${slug}_${new Date().toISOString().slice(0, 10)}.${ext}`;
}
