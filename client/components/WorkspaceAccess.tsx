import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CalendarDays, CarFront, KeyRound } from 'lucide-react';
import App from '../App';
import { isDemo, readableError, supabase } from '../supabase';
import { AuthForm } from './Forms';
import { Brand } from './ui';

function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <main className="access-page">
      <div className="access-grid">
        <section className="access-intro" aria-labelledby="access-title">
          <Brand />
          <div>
            <h1 id="access-title">Oficina de alquileres</h1>
            <p>Organiza la flota y sigue cada reserva desde la cotización hasta la devolución.</p>
          </div>
          <ul className="access-workflow">
            <li>
              <CarFront size={18} /> Flota y disponibilidad
            </li>
            <li>
              <CalendarDays size={18} /> Reservas, entregas y devoluciones
            </li>
            <li>
              <KeyRound size={18} /> Acceso privado por cuenta
            </li>
          </ul>
        </section>
        <section className="access-panel" aria-label="Acceso">
          {children}
        </section>
      </div>
    </main>
  );
}

function PasswordReset({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      if (form.get('password') !== form.get('confirmation'))
        throw Error('Las contraseñas deben coincidir.');
      const { error } = await supabase!.auth.updateUser({ password: String(form.get('password')) });
      if (error) throw error;
      onDone();
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-content" onSubmit={submit}>
      <h2>Establece una contraseña nueva</h2>
      <label>
        Contraseña nueva{' '}
        <input type="password" name="password" autoComplete="new-password" minLength={8} required />
      </label>
      <label>
        Confirmar contraseña{' '}
        <input
          type="password"
          name="confirmation"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button primary full" disabled={busy}>
        {busy ? 'Guardando…' : 'Guardar contraseña'}
      </button>
    </form>
  );
}

export function WorkspaceAccess() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (!next) setRecovery(false);
      setSession(next);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (isDemo) return <App session={null} />;
  if (session && !recovery) return <App key={session.user.id} session={session} />;

  return (
    <AccessLayout>
      {!supabase ? (
        <div className="form-content">
          <h2>Configura la conexión</h2>
          <p role="status">
            La oficina necesita la URL y la clave pública de Supabase. Completa{' '}
            <code>.env.local</code> siguiendo la guía de instalación y vuelve a iniciar la
            aplicación.
          </p>
        </div>
      ) : recovery ? (
        <PasswordReset onDone={() => setRecovery(false)} />
      ) : session === undefined ? (
        <p className="loading-state" role="status">
          Comprobando sesión…
        </p>
      ) : (
        <AuthForm />
      )}
    </AccessLayout>
  );
}
