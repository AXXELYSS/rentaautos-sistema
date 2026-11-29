import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { readableError, supabase } from '../supabase';
export { BookingForm } from './BookingForm';
export { CarForm } from './CarForm';
export { ReservationDetail } from './ReservationDetail';
export function AuthForm({ onDone }: { onDone?: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  function show(next: typeof mode) {
    setMode(next);
    setError('');
    setMessage('');
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError('Abre la aplicación en modo oficina para iniciar sesión.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    const f = new FormData(event.currentTarget);
    const credentials = {
      email: String(f.get('email')).trim(),
      password: String(f.get('password')),
    };
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(credentials.email, {
          redirectTo: location.origin,
        });
        if (error) throw error;
        setMessage('Si el correo está registrado, recibirás un enlace para cambiar la contraseña.');
        return;
      }
      const { data, error } =
        mode === 'signup'
          ? await supabase.auth.signUp({
              ...credentials,
              options: { emailRedirectTo: location.origin },
            })
          : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (data.session) onDone?.();
      else setMessage('Revisa tu correo para confirmar tu cuenta. Después podrás iniciar sesión.');
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-content" onSubmit={submit}>
      <h2>
        {mode === 'signup'
          ? 'Crear una cuenta'
          : mode === 'reset'
            ? 'Recuperar el acceso'
            : 'Acceso a la oficina'}
      </h2>
      <label>
        Correo electrónico
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="tu@correo.com"
        />
      </label>
      {mode !== 'reset' && (
        <label>
          Contraseña
          <input
            type="password"
            name="password"
            required
            minLength={mode === 'signup' ? 8 : undefined}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            aria-describedby={mode === 'signup' ? 'password-hint' : undefined}
          />
          {mode === 'signup' && (
            <small className="field-hint" id="password-hint">
              Mínimo 8 caracteres.
            </small>
          )}
        </label>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="success-message" role="status">
          {message}
        </p>
      )}
      <button className="button primary full" disabled={busy} type="submit">
        {busy
          ? 'Enviando…'
          : mode === 'signup'
            ? 'Crear cuenta'
            : mode === 'reset'
              ? 'Enviar enlace'
              : 'Iniciar sesión'}
        <ArrowRight size={16} />
      </button>
      <div className="access-links">
        <button
          className="text-button"
          disabled={busy}
          type="button"
          onClick={() => show(mode === 'login' ? 'signup' : 'login')}
        >
          {mode === 'login' ? 'Crear cuenta nueva' : 'Volver al inicio de sesión'}
        </button>
        {mode === 'login' && (
          <button
            className="text-button"
            disabled={busy}
            type="button"
            onClick={() => show('reset')}
          >
            Olvidé mi contraseña
          </button>
        )}
      </div>
    </form>
  );
}
