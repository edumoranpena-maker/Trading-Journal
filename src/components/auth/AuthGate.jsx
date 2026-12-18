import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import Login, { NewPassword, T } from "./Login";

// Muestra la app solo con sesión iniciada. Sin sesión: pantalla de acceso.
export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined);   // undefined = comprobando
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <div style={{ minHeight:"100dvh", background:T.bg }}/>;
  if (!session) return <Login/>;
  if (recovery) return <NewPassword onDone={() => setRecovery(false)}/>;
  return children;
}
