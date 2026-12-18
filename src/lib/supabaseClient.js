// src/lib/supabaseClient.js
// ─────────────────────────────────────────────────────────────────────────────
// Singleton del cliente Supabase.
// REGLA: importar `supabase` SOLO desde aquí.
// Nunca instanciar createClient directamente en componentes o hooks.
// ─────────────────────────────────────────────────────────────────────────────
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error(
    "[DoersX] Variables de entorno faltantes.\n" +
    "Asegúrate de tener VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local"
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    // Login activo (email/contraseña y Google): la sesión se guarda y se renueva sola.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,   // necesario para volver de Google y del correo de recuperación
  },
  db:     { schema: "public" },
  global: { headers: { "x-app-name": "doersx" } },
});
