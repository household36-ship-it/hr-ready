import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useAppData } from '../components/Layout';
import { api, ApiError } from '../lib/api';
import { GROWTH_STAGES, ITEMS, PURPOSES, READINESS } from '../lib/labels';
import type { DiagnosisInput, GrowthStage, Purpose, Readiness } from '../lib/types';

type Draft = {
  employee_count: string;
  department_count: string;
  growth_stage: GrowthStage | '';
  purposes: Purpose[];
  job_assignment: Readiness | '';
  job_description: Readiness | '';
  performance_data: Readiness | '';
  evaluator_experience: 'yes' | 'no' | '';
};

function validate(d: Draft): { input?: DiagnosisInput; fields: Record<string, string> } {
  const f: Record<string, string> = {};
  const emp = Number(d.employee_count);
  const dep = Number(d.department_count);
  if (d.employee_count.trim() === '') f.employee_count = '임직원 수를 입력하세요.';
  else if (!Number.isInteger(emp)) f.employee_count = '임직원 수는 정수로 입력하세요.';
  else if (emp < 1) f.employee_count = '임직원 수는 1명 이상이어야 해요.';
  if (d.department_count.trim() === '') f.department_count = '부서 수를 입력하세요.';
  else if (!Number.isInteger(dep)) f.department_count = '부서 수는 정수로 입력하세요.';
  else if (dep < 1) f.department_count = '부서 수는 1개 이상이어야 해요.';
  else if (!f.employee_count && dep > emp) f.department_count = '부서 수는 임직원 수보다 많을 수 없어요.';
  if (!d.growth_stage) f.growth_stage = '성장단계를 선택하세요.';
  if (d.purposes.length === 0) f.purposes = '평가 목적을 1개 이상 고르세요.';
  for (const [key] of ITEMS) if (!d[key]) f[key] = '선택하세요.';
  if (Object.keys(f).length) return { fields: f };

  return {
    fields: f,
    input: {
      employee_count: emp,
      department_count: dep,
      growth_stage: d.growth_stage as GrowthStage,
      purposes: d.purposes,
      job_assignment: d.job_assignment as Readiness,
      job_description: d.job_description as Readiness,
      performance_data: d.performance_data as Readiness,
      evaluator_experience: d.evaluator_experience === 'yes',
    },
  };
}

function Choice<T extends string>({ options, value, onChange, name }: { options: [T, string][]; value: T | ''; onChange: (v: T) => void; name: string }) {
  return (
    <div className="choice-row" role="radiogroup" aria-label={name}>
      {options.map(([k, l]) => (
        <button type="button" key={k} role="radio" aria-checked={value === k} className={`choice${value === k ? ' on' : ''}`} onClick={() => onChange(k)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function DiagnosePage() {
  const { company, diagnoses, refresh } = useAppData();
  const navigate = useNavigate();
  const last = diagnoses[0];
  const [d, setD] = useState<Draft>({
    employee_count: last ? String(last.employee_count) : '',
    department_count: last ? String(last.department_count) : '',
    growth_stage: last?.growth_stage ?? '',
    purposes: last?.purposes ?? [],
    job_assignment: '',
    job_description: '',
    performance_data: '',
    evaluator_experience: '',
  });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!company) return <Navigate to="/company" replace />;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const togglePurpose = (p: Purpose) =>
    set('purposes', d.purposes.includes(p) ? d.purposes.filter((x) => x !== p) : [...d.purposes, p]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { input, fields: f } = validate(d);
    setFields(f);
    setError(null);
    if (!input) return setError('표시된 항목을 확인하세요.');

    setBusy(true);
    try {
      const { diagnosis } = await api.createDiagnosis(input);
      await refresh();
      navigate(`/diagnoses/${diagnosis.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setFields(err.fields);
        setError(err.message);
        if (err.code === 'NO_COMPANY') navigate('/company');
      } else setError('저장하지 못했어요. 잠시 후 다시 시도하세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>진단하기</h1>
          <p className="page-sub">{company.name} · 지금 시점의 상황을 입력하세요{last ? ' (회사 규모는 지난 진단값을 불러왔어요)' : ''}</p>
        </div>
      </header>

      <form onSubmit={submit} noValidate className="diagnose-form">
        <section className="panel">
          <h2 className="section-title">진단 시점 정보</h2>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">임직원 수</span>
              <input inputMode="numeric" value={d.employee_count} placeholder="40" onChange={(e) => set('employee_count', e.target.value)} />
              {fields.employee_count && <span className="field-error">{fields.employee_count}</span>}
            </label>
            <label className="field">
              <span className="field-label">부서 수</span>
              <input inputMode="numeric" value={d.department_count} placeholder="4" onChange={(e) => set('department_count', e.target.value)} />
              {fields.department_count && <span className="field-error">{fields.department_count}</span>}
            </label>
          </div>
          <div className="field">
            <span className="field-label">성장단계</span>
            <Choice name="성장단계" options={GROWTH_STAGES} value={d.growth_stage} onChange={(v) => set('growth_stage', v)} />
            {fields.growth_stage && <span className="field-error">{fields.growth_stage}</span>}
          </div>
          <div className="field">
            <span className="field-label">평가 목적 (복수 선택)</span>
            <div className="choice-row">
              {PURPOSES.map(([k, l]) => (
                <button type="button" key={k} aria-pressed={d.purposes.includes(k)} className={`choice${d.purposes.includes(k) ? ' on' : ''}`} onClick={() => togglePurpose(k)}>
                  {l}
                </button>
              ))}
            </div>
            {fields.purposes && <span className="field-error">{fields.purposes}</span>}
          </div>
        </section>

        <section className="panel">
          <h2 className="section-title">준비도</h2>
          <div className="readiness-table">
            {ITEMS.map(([key, l]) => (
              <div className="readiness-row" key={key}>
                <span className="readiness-label">{l}</span>
                <div>
                  {key === 'evaluator_experience' ? (
                    <Choice name={l} options={[['yes', '있음'], ['no', '없음']]} value={d.evaluator_experience} onChange={(v) => set('evaluator_experience', v)} />
                  ) : (
                    <Choice name={l} options={READINESS} value={d[key]} onChange={(v) => set(key, v)} />
                  )}
                  {fields[key] && <span className="field-error">{fields[key]}</span>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          <span className="muted small">진단 결과는 수정·삭제할 수 없고 이력으로 남아요.</span>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? '진단 중…' : '진단 실행'}</button>
        </div>
      </form>
    </>
  );
}
