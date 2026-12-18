import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Icon } from '../components/Icon';
import { useAppData } from '../components/Layout';
import { VerdictPill } from '../components/VerdictPill';
import { api, ApiError } from '../lib/api';
import { CAUTION_TEXT, formatDateTime, GROWTH_STAGES, ITEMS, label, PURPOSES, READINESS, VERDICTS } from '../lib/labels';
import type { Diagnosis, Readiness, ReadinessItem } from '../lib/types';

const BAR: Record<Readiness, number> = { yes: 100, partial: 50, no: 12 };

function itemValue(d: Diagnosis, key: ReadinessItem): Readiness {
  if (key === 'evaluator_experience') return d.evaluator_experience ? 'yes' : 'no';
  return d[key];
}

export function ResultPage() {
  const { id = '' } = useParams();
  const { diagnoses } = useAppData();
  const cached = diagnoses.find((x) => x.id === id) ?? null;
  const [fetched, setFetched] = useState<Diagnosis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const d = cached ?? fetched;

  useEffect(() => {
    if (cached) return;
    let alive = true;
    setError(null);
    api
      .getDiagnosis(id)
      .then((r) => alive && setFetched(r.diagnosis))
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : '불러오지 못했어요.'));
    return () => {
      alive = false;
    };
  }, [id, cached]);

  if (error)
    return (
      <section className="panel empty">
        <h2>{error}</h2>
        <Link to="/diagnoses" className="btn">진단 이력 보기</Link>
      </section>
    );
  if (!d) return <div className="center-note">불러오는 중…</div>;

  const reasonOf = (key: ReadinessItem) => d.reasons.find((r) => r.item === key);
  const isLatest = diagnoses[0]?.id === d.id;
  const stage = VERDICTS.findIndex((v) => v.key === d.verdict);
  const met = ITEMS.filter(([k]) => itemValue(d, k) === 'yes').length;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>진단 결과</h1>
          <p className="page-sub">
            {formatDateTime(d.created_at)} · 규칙 {d.rule_version}
            {!isLatest && ' · 지난 진단'}
          </p>
        </div>
        <Link to="/diagnose" className="btn btn-primary"><Icon name="refresh" /> 다시 진단</Link>
      </header>

      <section className="kpis">
        <div className="kpi selected">
          <span><VerdictPill verdict={d.verdict} short /></span>
          <div className="kpi-value text">{stage + 1}단계<small>/ 3</small></div>
        </div>
        <div className="kpi">
          <span className="pill pill-plain">충족 항목</span>
          <div className="kpi-value">{met}<small>/ 4</small></div>
        </div>
        <div className="kpi">
          <span className="pill pill-plain">임직원</span>
          <div className="kpi-value">{d.employee_count}<small>명</small></div>
        </div>
        <div className="kpi">
          <span className="pill pill-plain">부서</span>
          <div className="kpi-value">{d.department_count}<small>개</small></div>
        </div>
      </section>

      <div className="chips">
        <span className="chip">판정 <b>{VERDICTS[stage]?.label}</b></span>
        <span className="chip">성장단계 <b>{label(GROWTH_STAGES, d.growth_stage)}</b></span>
        <span className="chip">평가 목적 <b>{d.purposes.map((p) => label(PURPOSES, p)).join('·')}</b></span>
      </div>

      <section className="panel table-panel">
        <div className="table">
          <div className="tr th result-cols">
            <span>준비도 항목</span>
            <span>입력</span>
            <span>상태</span>
            <span>근거</span>
            <span>판정 영향</span>
          </div>
          {ITEMS.map(([key, l]) => {
            const value = itemValue(d, key);
            const reason = reasonOf(key);
            const flagged = !!reason && d.verdict !== 'ready';
            return (
              <div key={key} className={`tr result-cols${flagged ? ' flagged' : ''}`}>
                <span className="c-name">{l}</span>
                <span className="c-value">{label(READINESS, value)}</span>
                <span className="c-bar bar-wrap">
                  <span className={`bar ${value}`}><span style={{ width: `${BAR[value]}%` }} /></span>
                  <span className="sub">{label(READINESS, value)}</span>
                </span>
                <span className="c-reason sub">{flagged ? reason.message : value === 'yes' ? '충족' : '보완 필요'}</span>
                <span className="c-status">{flagged ? <VerdictPill verdict={d.verdict} short /> : <span className="sub">-</span>}</span>
              </div>
            );
          })}
        </div>
      </section>

      {d.show_caution && (
        <div className="note-box">
          <span className="pill pill-accent">도입 전 확인</span>
          <span>{CAUTION_TEXT}</span>
        </div>
      )}
      <p className="disclaimer">초기 설계 가설이며 확정 결론이 아님</p>
    </>
  );
}
