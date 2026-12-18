import { Router } from 'express';
import { requireAuth } from './auth.js';
import { sendDbError } from './errors.js';
import { companySchema, diagnosisSchema, fieldErrors, uuidSchema } from './schemas.js';

const COMPANY_COLUMNS = 'id, name, industry, created_at';
const DIAGNOSIS_COLUMNS =
  'id, company_id, employee_count, department_count, growth_stage, purposes, job_assignment, job_description, performance_data, evaluator_experience, verdict, reasons, show_caution, rule_version, created_at';

export const api = Router();
api.use(requireAuth);

// 내 회사
api.get('/company', async (req, res) => {
  const { data, error } = await req.db.from('companies').select(COMPANY_COLUMNS).maybeSingle();
  if (error) return sendDbError(res, error);
  res.json({ company: data });
});

// 회사 등록 (계정당 1곳 — DB unique 제약이 최종 방어)
api.post('/company', async (req, res) => {
  const parsed = companySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: '입력값을 다시 확인하세요.', fields: fieldErrors(parsed.error) });
    return;
  }
  const { data, error } = await req.db.from('companies').insert(parsed.data).select(COMPANY_COLUMNS).single();
  if (error) return sendDbError(res, error);
  res.status(201).json({ company: data });
});

// 진단 실행 — 판정은 DB 트리거가 계산한다
api.post('/diagnoses', async (req, res) => {
  const parsed = diagnosisSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: '입력값을 다시 확인하세요.', fields: fieldErrors(parsed.error) });
    return;
  }

  const company = await req.db.from('companies').select('id').maybeSingle();
  if (company.error) return sendDbError(res, company.error);
  if (!company.data) {
    res.status(409).json({ error: '회사를 먼저 등록하세요.', code: 'NO_COMPANY' });
    return;
  }

  const { data, error } = await req.db
    .from('diagnoses')
    .insert({ ...parsed.data, company_id: company.data.id })
    .select(DIAGNOSIS_COLUMNS)
    .single();
  if (error) return sendDbError(res, error);
  res.status(201).json({ diagnosis: data });
});

// 내 진단 이력 (최신순)
api.get('/diagnoses', async (req, res) => {
  const { data, error } = await req.db
    .from('diagnoses')
    .select(DIAGNOSIS_COLUMNS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });
  if (error) return sendDbError(res, error);
  res.json({ diagnoses: data });
});

// 진단 상세
api.get('/diagnoses/:id', async (req, res) => {
  if (!uuidSchema.safeParse(req.params.id).success) {
    res.status(404).json({ error: '진단 기록을 찾을 수 없어요.' });
    return;
  }
  const { data, error } = await req.db.from('diagnoses').select(DIAGNOSIS_COLUMNS).eq('id', req.params.id).maybeSingle();
  if (error) return sendDbError(res, error);
  if (!data) {
    res.status(404).json({ error: '진단 기록을 찾을 수 없어요.' });
    return;
  }
  res.json({ diagnosis: data });
});
