import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAppData } from '../components/Layout';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/labels';

export function CompanyPage() {
  const { company, refresh } = useAppData();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    if (!name.trim()) f.name = '회사명을 입력하세요.';
    else if (name.trim().length > 100) f.name = '회사명은 100자 이내로 입력하세요.';
    if (!industry.trim()) f.industry = '업종을 입력하세요.';
    else if (industry.trim().length > 100) f.industry = '업종은 100자 이내로 입력하세요.';
    setFields(f);
    setError(null);
    if (Object.keys(f).length) return;

    setBusy(true);
    try {
      await api.createCompany({ name: name.trim(), industry: industry.trim() });
      await refresh();
      navigate('/diagnose');
    } catch (err) {
      if (err instanceof ApiError) {
        setFields(err.fields);
        setError(err.message);
        if (err.status === 409) await refresh();
      } else setError('등록하지 못했어요. 잠시 후 다시 시도하세요.');
    } finally {
      setBusy(false);
    }
  }

  if (company) {
    return (
      <>
        <header className="page-head">
          <div>
            <h1>회사 정보</h1>
            <p className="page-sub">등록일 {formatDateTime(company.created_at)}</p>
          </div>
          <Link to="/diagnose" className="btn btn-primary">진단하기</Link>
        </header>
        <section className="panel">
          <dl className="info-list">
            <div><dt>회사명</dt><dd>{company.name}</dd></div>
            <div><dt>업종</dt><dd>{company.industry}</dd></div>
          </dl>
          <p className="muted small">계정당 회사 1곳만 등록할 수 있어요. 회사 정보 수정은 다음 버전에서 지원해요.</p>
        </section>
      </>
    );
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>회사 등록</h1>
          <p className="page-sub">처음 한 번만 등록해요. 이후에는 진단만 반복합니다.</p>
        </div>
      </header>
      <section className="panel narrow">
        <div className="note-box">
          <span className="pill pill-accent">가상 회사</span>
          <span>실제 회사명이나 실제 정보를 입력하지 마세요.</span>
        </div>
        <form onSubmit={submit} noValidate>
          <label className="field">
            <span className="field-label">회사명 (가상)</span>
            <input value={name} maxLength={100} placeholder="가상상사" onChange={(e) => setName(e.target.value)} />
            {fields.name && <span className="field-error">{fields.name}</span>}
          </label>
          <label className="field">
            <span className="field-label">업종</span>
            <input value={industry} maxLength={100} placeholder="제조" onChange={(e) => setIndustry(e.target.value)} />
            {fields.industry && <span className="field-error">{fields.industry}</span>}
          </label>
          {error && <div className="alert">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? '등록 중…' : '회사 등록'}</button>
        </form>
      </section>
    </>
  );
}
