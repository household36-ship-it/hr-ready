import { useState, type FormEvent } from 'react';
import { PASSWORD_HINT, passwordProblem } from '../lib/auth';
import { VERDICTS } from '../lib/labels';
import { supabase } from '../lib/supabase';

type Mode = 'login' | 'signup';

function authMessage(message: string, code?: string): string {
  if (code === 'weak_password') return `비밀번호가 정책에 맞지 않아요. ${PASSWORD_HINT}.`;
  if (code === 'user_already_exists' || /already registered/i.test(message)) return '이미 가입된 이메일이에요. 로그인하세요.';
  if (code === 'invalid_credentials' || /invalid login/i.test(message)) return '이메일 또는 비밀번호를 확인하세요.';
  if (code === 'email_not_confirmed') return '가입 확인 메일의 링크를 먼저 눌러주세요.';
  if (code === 'over_request_rate_limit' || /rate limit/i.test(message)) return '요청이 많아요. 잠시 후 다시 시도하세요.';
  return '처리하지 못했어요. 잠시 후 다시 시도하세요.';
}

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim()) return setError('이메일을 입력하세요.');
    if (mode === 'signup') {
      const problem = passwordProblem(password);
      if (problem) return setError(problem);
    } else if (!password) {
      return setError('비밀번호를 입력하세요.');
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) setError(authMessage(error.message, error.code));
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) setError(authMessage(error.message, error.code));
        else if (!data.session) setNotice('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인하세요.');
      }
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  return (
    <div className="login-page">
      <div className="login-grid">
        <section className="panel login-card">
          <div className="brand">
            <span className="brand-mark">H</span>
            <span>HR Ready</span>
          </div>

          <h1 className="login-title">{mode === 'login' ? '로그인' : '회원가입'}</h1>
          <p className="login-sub">
            {mode === 'login' ? '계정이 없나요? ' : '이미 계정이 있나요? '}
            <button type="button" className="link" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? '회원가입' : '로그인'}
            </button>
          </p>

          <form onSubmit={submit} noValidate>
            <label className="field">
              <span className="field-label">이메일</span>
              <input type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">비밀번호</span>
              <div className="input-with-action">
                <input
                  type={show ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="input-action" onClick={() => setShow((s) => !s)}>
                  {show ? '숨기기' : '보기'}
                </button>
              </div>
              {mode === 'signup' && <span className="field-hint">{PASSWORD_HINT}</span>}
            </label>

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? '처리 중…' : mode === 'login' ? '로그인' : '가입하기'}
            </button>
          </form>

          {error && (
            <div className="inline-status">
              <span className="pill pill-prerequisite_first">{mode === 'login' ? '로그인 실패' : '가입 실패'}</span>
              <span>{error}</span>
            </div>
          )}
          {notice && <div className="inline-status"><span className="pill pill-ready">메일 확인</span><span>{notice}</span></div>}

          <div className="soft-note">가상 데이터 전용 · 실제 회사정보 입력 금지</div>
        </section>

        <section className="login-intro">
          <h2>
            평가제도,
            <br />
            도입해도 될까요?
          </h2>
          <p>준비도 4가지로 진단하고 근거와 이력을 남깁니다.</p>
          <div className="panel stage-stack">
            {VERDICTS.map((v, i) => (
              <div key={v.key} className={`stage-row${i === 2 ? ' current' : ''}`}>
                <div>
                  <span className={`pill pill-${v.key}`}>{v.label}</span>
                  <div className="stage-desc">{v.desc}</div>
                </div>
                <span className="stage-num">{i + 1}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
