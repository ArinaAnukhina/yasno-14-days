import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import './auth.css';
import FamilySetup from './FamilySetup';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    if (!supabase) {
      setLoading(false);
      return undefined;
    }
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) setError(sessionError.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (!supabase) {
        throw new Error('Подключение ещё не настроено. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в переменные окружения сайта.');
      }
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() },
            emailRedirectTo: window.location.origin
          }
        });
        if (authError) throw authError;
        if (data.session) {
          setSession(data.session);
          setNotice('Аккаунт создан. Добро пожаловать!');
        } else {
          setMode('login');
          setNotice('Аккаунт создан. Проверьте почту и подтвердите адрес, затем войдите.');
        }
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (authError) throw authError;
        setSession(data.session);
      }
    } catch (e) {
      setError(e?.message || 'Не удалось выполнить действие. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    setError('');
    const { error: authError } = await supabase.auth.signOut();
    if (authError) setError(authError.message);
    setBusy(false);
  }

  if (loading) return <div className="auth-loading">Загружаем ЯСНО…</div>;

  if (!session) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand">✳ ЯСНО <span>ИНТЕНСИВ ДЛЯ ДВОИХ</span></div>
          <div className="auth-kicker">ВАШЕ ПРОСТРАНСТВО РАЗВИТИЯ</div>
          <h1>{mode === 'login' ? 'С возвращением.' : 'Создаём аккаунт.'}</h1>
          <p className="auth-intro">Войдите, чтобы продолжить занятия и сохранить свой прогресс.</p>
          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <label>Как к вам обращаться
                <input value={displayName} onChange={e => setDisplayName(e.target.value)} autoComplete="name" required maxLength={60} placeholder="Ваше имя" />
              </label>
            )}
            <label>Электронная почта
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com" />
            </label>
            <label>Пароль
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required placeholder="Не менее 6 символов" />
            </label>
            {error && <div className="auth-alert auth-error" role="alert">{error}</div>}
            {notice && <div className="auth-alert auth-message" role="status">{notice}</div>}
            <button className="auth-submit" disabled={busy}>{busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'} <span>→</span></button>
          </form>
          <div className="auth-switch">
            <span>{mode === 'login' ? 'Впервые здесь?' : 'Уже есть аккаунт?'}</span>
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setNotice(''); }}>
              {mode === 'login' ? 'Создать аккаунт' : 'Войти'}
            </button>
          </div>
          <p className="auth-footnote">Создайте два аккаунта — для каждого участника пары. Не передавайте пароль другому человеку.</p>
        </section>
      </main>
    );
  }

  return (
    <div className="authenticated-app">
      <div className="auth-session-bar">
        <span>Вы вошли как <b>{session.user.email}</b></span>
        <button onClick={signOut} disabled={busy}>{busy ? 'Выходим…' : 'Выйти'}</button>
      </div>
      {error && <div className="auth-global-error" role="alert">{error}</div>}
      <FamilySetup user={session.user} />
      {children}
    </div>
  );
}
