import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './supabase';

interface AuthState {
  session: Session | null;
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ session: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }));
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Supabase Auth가 특수문자로 인정하는 문자 */
const SYMBOLS = /[!@#$%^&*()_+\-=[\]{};':"|<>?,./`~]/;

export const PASSWORD_HINT = '8자 이상, 영문 대문자·소문자·숫자·특수문자 포함';

/** PRD 8장 비밀번호 정책 — Supabase Auth 설정(최소 8자, 대소문자+숫자+특수문자)과 같은 기준 */
export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return '비밀번호는 8자 이상이어야 해요.';
  const missing = [
    !/[A-Z]/.test(pw) && '대문자',
    !/[a-z]/.test(pw) && '소문자',
    !/\d/.test(pw) && '숫자',
    !SYMBOLS.test(pw) && '특수문자',
  ].filter(Boolean);
  if (missing.length) return `${missing.join('·')}를 포함하세요.`;
  return null;
}
