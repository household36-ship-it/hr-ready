import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router';
import { api, ApiError } from '../lib/api';
import { supabase } from '../lib/supabase';
import type { Company, Diagnosis } from '../lib/types';
import { Icon } from './Icon';

export interface AppData {
  company: Company | null;
  diagnoses: Diagnosis[];
  ready: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export const useAppData = () => useOutletContext<AppData>();

function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">H</span>
      <span>HR Ready</span>
    </span>
  );
}

export function Layout() {
  const [company, setCompany] = useState<Company | null>(null);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  const refresh = useCallback(async () => {
    try {
      const [c, d] = await Promise.all([api.getCompany(), api.listDiagnoses()]);
      setCompany(c.company);
      setDiagnoses(d.diagnoses);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '데이터를 불러오지 못했어요.');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // 모바일 메뉴: 화면 이동 시 닫기
  useEffect(() => setMenuOpen(false), [pathname]);

  const latest = diagnoses[0];

  return (
    <div className={`app${menuOpen ? ' menu-open' : ''}`}>
      <header className="mobile-header">
        <button type="button" className="icon-btn" aria-label="메뉴 열기" onClick={() => setMenuOpen(true)}>
          <Icon name="menu" size={22} />
        </button>
        <Link to="/"><Brand /></Link>
        <Link to="/diagnose" className="icon-btn" aria-label="진단하기">
          <Icon name="plus" size={22} />
        </Link>
      </header>
      <div className="scrim" onClick={() => setMenuOpen(false)} />

      <aside className="sidebar">
        <button type="button" className="icon-btn drawer-close" aria-label="메뉴 닫기" onClick={() => setMenuOpen(false)}>
          <Icon name="x" size={20} />
        </button>
        <Brand />

        <NavLink to="/company" className="company-card">
          <div>
            <div className="company-name">{company?.name ?? '회사 미등록'}</div>
            <div className="company-sub">{company ? `${company.industry} · 가상 회사` : '먼저 회사를 등록하세요'}</div>
          </div>
          <Icon name="building" />
        </NavLink>

        <div className="nav-group">진단</div>
        <NavLink to="/diagnose" className="nav-item">
          <span><Icon name="plus" /> 진단하기</span>
        </NavLink>
        <NavLink
          to={latest ? `/diagnoses/${latest.id}` : '/diagnoses'}
          className={({ isActive }) => `nav-item${isActive && latest ? ' active' : ''}`}
          end
        >
          <span><Icon name="report" /> 최근 결과</span>
        </NavLink>
        <NavLink to="/diagnoses" className="nav-item" end>
          <span><Icon name="history" /> 진단 이력</span>
          <span className="count">{diagnoses.length}</span>
        </NavLink>

        <div className="nav-group">계정</div>
        <NavLink to="/company" className="nav-item">
          <span><Icon name="building" /> 회사 정보</span>
        </NavLink>
        <button type="button" className="nav-item" onClick={() => void supabase.auth.signOut()}>
          <span><Icon name="logout" /> 로그아웃</span>
        </button>

        <div className="sidebar-note">
          가상 데이터 전용
          <br />
          실제 회사정보 입력 금지
        </div>
      </aside>

      <main className="main">
        {error && <div className="alert">{error}</div>}
        {ready ? (
          <Outlet context={{ company, diagnoses, ready, error, refresh } satisfies AppData} />
        ) : (
          <div className="center-note">불러오는 중…</div>
        )}
      </main>
    </div>
  );
}
