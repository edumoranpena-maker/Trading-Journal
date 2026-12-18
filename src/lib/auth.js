// Utilidades de sesión (para el botón "Cerrar sesión" que se colocará en la app).
import { supabase } from "./supabaseClient";
export const signOut = () => supabase.auth.signOut();
