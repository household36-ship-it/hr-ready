import { Link, useNavigate } from 'react-router';
import { useAppData } from '../components/Layout';
import { VerdictPill } from '../components/VerdictPill';
import { formatDateTime, label, PURPOSES, VERDICTS } from '../lib/labels';

export function HistoryPage() {
  const { company, diagnoses } = useAppData();
  const navigate = useNavigate();
  const latest = diagnoses[0];

  return (
    <>
      <header className="page-head">
        <div>
          <h1>진단 이력</h1>
          <p className="page-sub">{company?.name ?? ''} · 최신순</p>
        </div>
        <Link to="/diagnose" className="btn btn-primary">진단하기</Link>
      </header>

      <section className="kpis">
        <div className="kpi">
          <span className="pill pill-plain">전체</span>
          <div className="kpi-value">{diagnoses.length}</div>
        </div>
        {VERDICTS.map((v) => (
          <div key={v.key} className={`kpi${latest?.verdict === v.key ? ' selected' : ''}`}>
            <span><VerdictPill verdict={v.key} short /></span>
            <div className="kpi-value">{diagnoses.filter((d) => d.verdict === v.key).length}</div>
          </div>
        ))}
      </section>

      {diagnoses.length === 0 ? (
        <section className="panel empty">
          <h2>첫 진단을 시작하세요</h2>
          <p className="muted">준비도 4가지를 입력하면 판정과 근거가 이곳에 쌓여요.</p>
          <Link to={company ? '/diagnose' : '/company'} className="btn btn-primary">{company ? '진단하기' : '회사 등록'}</Link>
        </section>
      ) : (
        <section className="panel table-panel">
          <div className="table">
            <div className="tr th history-cols">
              <span>진단 일시</span>
              <span>임직원 · 부서</span>
              <span>평가 목적</span>
              <span>판정</span>
              <span>주의 안내</span>
            </div>
            {diagnoses.map((d, i) => (
              <button type="button" key={d.id} className="tr history-cols row-link" onClick={() => navigate(`/diagnoses/${d.id}`)}>
                <span className="c-name">
                  {formatDateTime(d.created_at)}
                  {i === 0 && <span className="tag">최신</span>}
                </span>
                <span className="c-sub">{d.employee_count}명 · {d.department_count}부서</span>
                <span className="c-purpose sub">{d.purposes.map((p) => label(PURPOSES, p)).join(', ')}</span>
                <span className="c-status"><VerdictPill verdict={d.verdict} /></span>
                <span className="c-caution sub">{d.show_caution ? '확인 필요' : '-'}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
