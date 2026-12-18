/**
 * RLS / 계정 격리 테스트 (PRD Must ①·③)
 *
 * 준비: 계정 A는 회사 등록 + 진단 1회 이상. 계정 B는 다른 계정(회사 등록 여부 무관).
 * 실행: npm --prefix server run rls-test
 * 비밀번호는 터미널에서만 입력받고 저장하지 않는다. 데이터를 바꾸는 시도는 전부 '거부되어야 하는' 요청뿐이다.
 */
import '../src/env.js';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { stdin, stdout } from 'node:process';
import * as readline from 'node:readline';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;
const API = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 8787}`;

// ── 입력 (비밀번호는 화면에 안 보이게)
function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: stdin, output: stdout, terminal: true });
    if (hidden) {
      const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl);
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
        if (s.startsWith(question)) write(s);
        else if (s.includes('\n') || s.includes('\r')) write('\n');
        else write('*');
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

const client = () =>
  createClient(SUPABASE_URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

async function login(name: string): Promise<{ db: SupabaseClient; token: string; id: string; email: string }> {
  const email = await ask(`계정 ${name} 이메일: `);
  const password = await ask(`계정 ${name} 비밀번호: `, true);
  const db = client();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error(`계정 ${name} 로그인 실패: ${error?.message ?? '세션 없음'}`);
  return { db, token: data.session.access_token, id: data.user.id, email };
}

async function call(path: string, token?: string, init: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  return { status: res.status, body: (await res.json().catch(() => ({}))) as Record<string, any> };
}

// ── 결과 기록
const results: { group: string; name: string; ok: boolean; detail: string }[] = [];
function check(group: string, name: string, ok: boolean, detail: string) {
  results.push({ group, name, ok, detail });
  console.log(`${ok ? '  ✅ PASS' : '  ❌ FAIL'}  ${name}  — ${detail}`);
}

async function main() {
  console.log('\n=== HR Ready · RLS / 계정 격리 테스트 ===');
  console.log(`API: ${API}\nDB : ${SUPABASE_URL}\n`);

  // 0. 서버 확인
  const health = await call('/health').catch(() => null);
  if (!health || health.status !== 200) throw new Error(`백엔드가 응답하지 않아요 (${API}). 먼저 서버를 켜세요.`);

  // 1. 비로그인
  console.log('\n[Must ①] 비로그인 차단');
  for (const p of ['/api/company', '/api/diagnoses']) {
    const r = await call(p);
    check('Must ①', `토큰 없이 GET ${p}`, r.status === 401, `HTTP ${r.status}`);
  }
  const anon = client();
  const anonSel = await anon.from('companies').select('id');
  check('Must ①', '비로그인 DB 직접 조회 (companies)', !!anonSel.error || (anonSel.data ?? []).length === 0, anonSel.error ? `거부 ${anonSel.error.code}` : `${anonSel.data?.length}건`);
  const anonDiag = await anon.from('diagnoses').select('id');
  check('Must ①', '비로그인 DB 직접 조회 (diagnoses)', !!anonDiag.error || (anonDiag.data ?? []).length === 0, anonDiag.error ? `거부 ${anonDiag.error.code}` : `${anonDiag.data?.length}건`);

  // 2. 로그인
  console.log('');
  const A = await login('A');
  const B = await login('B');
  if (A.id === B.id) throw new Error('A와 B가 같은 계정이에요. 서로 다른 계정으로 로그인하세요.');
  console.log(`\nA = ${A.email}\nB = ${B.email}`);

  // 3. A의 데이터 (기준)
  console.log('\n[기준] 계정 A 본인 데이터');
  const aCompany = (await call('/api/company', A.token)).body.company as { id: string; name: string } | null;
  const aList = (await call('/api/diagnoses', A.token)).body.diagnoses as { id: string; created_at: string }[];
  check('기준', 'A 본인 회사 조회', !!aCompany, aCompany ? `${aCompany.name}` : '회사 없음 → A로 회사 등록 후 다시 실행하세요');
  check('기준', 'A 본인 진단 이력 조회', aList.length > 0, `${aList.length}건`);
  const sorted = aList.every((d, i) => i === 0 || aList[i - 1].created_at >= d.created_at);
  check('Must ②', 'A 이력이 최신순 정렬', sorted, aList.map((d) => d.created_at.slice(5, 19).replace('T', ' ')).join(' > ') || '-');
  if (!aCompany || aList.length === 0) throw new Error('A 계정에 회사와 진단 1회 이상이 있어야 격리 테스트를 할 수 있어요.');
  const aDiagId = aList[0].id;

  // 4. B가 A의 데이터에 접근
  console.log('\n[Must ③] 계정 B → 계정 A 데이터 접근 시도');
  const bCompany = (await call('/api/company', B.token)).body.company as { id: string } | null;
  check('Must ③', 'B의 회사 조회에 A 회사가 안 나옴', bCompany?.id !== aCompany.id, bCompany ? 'B 본인 회사만 보임' : 'B는 회사 없음');
  const bList = (await call('/api/diagnoses', B.token)).body.diagnoses as { id: string }[];
  check('Must ③', 'B의 이력에 A 진단이 0건', !bList.some((d) => aList.some((a) => a.id === d.id)), `B 이력 ${bList.length}건, A 것 0건`);

  const byId = await call(`/api/diagnoses/${aDiagId}`, B.token);
  check('Must ③', 'B가 A 진단 ID로 API 직접 요청', byId.status === 404, `HTTP ${byId.status}`);

  const dbCompany = await B.db.from('companies').select('*').eq('id', aCompany.id);
  check('Must ③', 'B가 A 회사 ID로 DB 직접 조회', !dbCompany.error && (dbCompany.data ?? []).length === 0, dbCompany.error ? `오류 ${dbCompany.error.code}` : `${dbCompany.data?.length}건`);
  const dbDiag = await B.db.from('diagnoses').select('*').eq('id', aDiagId);
  check('Must ③', 'B가 A 진단 ID로 DB 직접 조회', !dbDiag.error && (dbDiag.data ?? []).length === 0, dbDiag.error ? `오류 ${dbDiag.error.code}` : `${dbDiag.data?.length}건`);

  // 5. B가 A의 데이터를 바꾸려는 시도 (모두 거부되어야 함)
  console.log('\n[서비스 규칙] 계정 B → 계정 A 데이터 변경 시도');
  const sample = {
    employee_count: 10, department_count: 2, growth_stage: 'growth', purposes: ['motivation'],
    job_assignment: 'yes', job_description: 'yes', performance_data: 'yes', evaluator_experience: true,
  };
  const ins = await B.db.from('diagnoses').insert({ ...sample, company_id: aCompany.id }).select('id');
  check('규칙', 'B가 A 회사로 진단 등록 (DB 직접)', !!ins.error, ins.error ? `거부 ${ins.error.code}` : '등록됨!');
  const ins2 = await B.db.from('diagnoses').insert({ ...sample, company_id: aCompany.id, owner_id: A.id }).select('id');
  check('규칙', 'B가 A 명의로 진단 등록 (DB 직접)', !!ins2.error, ins2.error ? `거부 ${ins2.error.code}` : '등록됨!');
  const upd = await B.db.from('companies').update({ name: 'hacked' }).eq('id', aCompany.id).select('id');
  check('규칙', 'B가 A 회사명 수정', !!upd.error || (upd.data ?? []).length === 0, upd.error ? `거부 ${upd.error.code}` : `${upd.data?.length}건 변경`);
  const del = await B.db.from('diagnoses').delete().eq('id', aDiagId).select('id');
  check('규칙', 'B가 A 진단 삭제', !!del.error || (del.data ?? []).length === 0, del.error ? `거부 ${del.error.code}` : `${del.data?.length}건 삭제`);

  // 6. A 본인도 수정·삭제 불가 / 두 번째 회사 불가
  console.log('\n[서비스 규칙] 계정 A 본인 제한');
  const second = await call('/api/company', A.token, { method: 'POST', body: JSON.stringify({ name: '두번째상사', industry: '유통' }) });
  check('규칙', 'A가 두 번째 회사 등록', second.status === 409, `HTTP ${second.status} ${second.body.error ?? ''}`);
  const selfDel = await A.db.from('diagnoses').delete().eq('id', aDiagId).select('id');
  check('규칙', 'A가 본인 진단 삭제', !!selfDel.error || (selfDel.data ?? []).length === 0, selfDel.error ? `거부 ${selfDel.error.code}` : `${selfDel.data?.length}건 삭제`);
  const after = (await call('/api/diagnoses', A.token)).body.diagnoses as unknown[];
  check('규칙', '테스트 후 A 이력 그대로', after.length === aList.length, `${aList.length}건 → ${after.length}건`);

  // 요약
  const fail = results.filter((r) => !r.ok);
  console.log(`\n=== 결과: ${results.length - fail.length} / ${results.length} 통과 ===`);
  if (fail.length) {
    console.log('실패 항목:');
    for (const f of fail) console.log(`  - [${f.group}] ${f.name}: ${f.detail}`);
  }
  await Promise.all([A.db.auth.signOut(), B.db.auth.signOut()]);
  process.exit(fail.length ? 1 : 0);
}

main().catch((e) => {
  console.error(`\n⚠️  ${e instanceof Error ? e.message : e}`);
  process.exit(2);
});
