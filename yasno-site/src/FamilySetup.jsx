import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import './auth.css';

export default function FamilySetup({ user }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [member, setMember] = useState(null);
  const [inviteCode, setInviteCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [role, setRole] = useState('wife');
  const [mode, setMode] = useState('create');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadFamily = useCallback(async () => {
    if (!supabase || !user?.id) return;
    setLoading(true);
    setError('');
    const { data, error: memberError } = await supabase.from('family_members')
      .select('family_id, member_role').eq('user_id', user.id).maybeSingle();
    if (memberError) {
      setError('Не удалось проверить семейную группу: ' + memberError.message);
      setLoading(false);
      return;
    }
    if (!data) {
      setMember(null); setInviteCode(''); setLoading(false); return;
    }
    const { data: family, error: familyError } = await supabase.from('families')
      .select('invite_code').eq('id', data.family_id).single();
    if (familyError) setError('Группа найдена, но код приглашения не удалось загрузить: ' + familyError.message);
    setMember(data);
    setInviteCode(family?.invite_code || '');
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { loadFamily(); }, [loadFamily]);

  async function createFamily() {
    setBusy(true); setError(''); setNotice('');
    const { error: rpcError } = await supabase.rpc('create_family', { p_role: role });
    if (rpcError) setError(rpcError.message);
    else { setNotice('Семейная группа создана.'); await loadFamily(); }
    setBusy(false);
  }

  async function joinFamily(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const { error: rpcError } = await supabase.rpc('join_family', {
      p_invite_code: joinCode.trim().toUpperCase(), p_role: role
    });
    if (rpcError) setError(rpcError.message);
    else { setNotice('Вы присоединились к семейной группе.'); await loadFamily(); }
    setBusy(false);
  }

  if (loading) return <section className="family-card"><p>Проверяем семейную группу…</p></section>;

  if (member) return (
    <section className="family-card">
      <div className="family-kicker">ВАША СЕМЕЙНАЯ ГРУППА</div>
      <h2>Вы вместе в ЯСНО</h2>
      <p>Ваша роль: <b>{member.member_role === 'wife' ? 'Жена' : 'Муж'}</b>.</p>
      {inviteCode ? <div className="family-code"><span>Код приглашения для второго участника</span><strong>{inviteCode}</strong><button type="button" onClick={() => navigator.clipboard?.writeText(inviteCode)}>Копировать код</button></div> : <p>Код приглашения пока не удалось получить.</p>}
      <p className="family-hint">Передайте код второму участнику. Ему нужно войти в свой аккаунт, выбрать «Присоединиться» и указать роль «Муж».</p>
      {error && <div className="auth-alert auth-error" role="alert">{error}</div>}
    </section>
  );

  return (
    <section className="family-card">
      <div className="family-kicker">НАСТРОЙКА ПРОСТРАНСТВА ДЛЯ ДВОИХ</div>
      <h2>Создайте семейную группу</h2>
      <p>Один участник создаёт группу и передаёт второму код приглашения.</p>
      <label className="family-label">Ваша роль
        <select value={role} onChange={e => setRole(e.target.value)}>
          <option value="wife">Жена</option><option value="husband">Муж</option>
        </select>
      </label>
      <div className="family-tabs">
        <button type="button" className={mode === 'create' ? 'selected' : ''} onClick={() => { setMode('create'); setError(''); }}>Создать группу</button>
        <button type="button" className={mode === 'join' ? 'selected' : ''} onClick={() => { setMode('join'); setError(''); }}>Присоединиться</button>
      </div>
      {mode === 'create' ? <button type="button" className="family-action" onClick={createFamily} disabled={busy}>{busy ? 'Создаём…' : 'Создать семейную группу'}</button> : (
        <form onSubmit={joinFamily} className="family-join">
          <label className="family-label">Код приглашения
            <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} required maxLength={32} placeholder="Введите код от партнёра" />
          </label>
          <button className="family-action" disabled={busy || !joinCode.trim()}>{busy ? 'Подключаем…' : 'Присоединиться к группе'}</button>
        </form>
      )}
      {notice && <div className="auth-alert auth-message">{notice}</div>}
      {error && <div className="auth-alert auth-error" role="alert">{error}</div>}
    </section>
  );
}
