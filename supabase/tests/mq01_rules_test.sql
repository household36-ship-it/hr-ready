-- MQ01 DB 단위 테스트: 판정 규칙 · RLS · 서비스 규칙 (23개)
-- 실행: Supabase SQL 편집기 또는 MCP execute_sql 로 개발 프로젝트에서 실행.
-- 결과는 마지막 RAISE EXCEPTION 메시지(TEST_RESULT [...])로 나오고, 테스트 데이터는 전부 롤백된다.
-- 각 항목의 ok 가 모두 true 여야 통과.
do $test$
declare
  a  uuid := '11111111-1111-1111-1111-111111111111';
  b  uuid := '22222222-2222-2222-2222-222222222222';
  ca uuid; cb uuid; r record; n int;
  out jsonb := '[]'::jsonb;
begin
  insert into auth.users (id, instance_id, aud, role, email)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a@test.local'),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b@test.local');

  -- ───── 비로그인(anon)
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform 1 from public.companies;
    out := out || jsonb_build_object('t','01 anon 회사 조회 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','01 anon 회사 조회 거부','ok',sqlstate='42501','got',sqlstate);
  end;
  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (gen_random_uuid(), 10, 2, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','02 anon 진단 등록 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','02 anon 진단 등록 거부','ok',sqlstate='42501','got',sqlstate);
  end;

  -- ───── 계정 A
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);

  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (gen_random_uuid(), 10, 2, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','03 회사 없이 진단 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','03 회사 없이 진단 거부','ok',sqlstate='23503','got',sqlstate);
  end;

  insert into public.companies (name, industry) values ('가상상사', '제조') returning id into ca;
  out := out || jsonb_build_object('t','04 A 회사 등록','ok',ca is not null,'got',ca);

  begin
    insert into public.companies (name, industry) values ('가상상사2', '유통');
    out := out || jsonb_build_object('t','05 두 번째 회사 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','05 두 번째 회사 거부','ok',sqlstate='23505','got',sqlstate);
  end;

  -- PRD 9장 1회차
  insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
    job_assignment, job_description, performance_data, evaluator_experience)
  values (ca, 40, 4, 'growth', '{compensation}', 'no','yes','yes', true)
  returning verdict, jsonb_array_length(reasons) as rc, show_caution into r;
  out := out || jsonb_build_object('t','06 1회차 선행과제+주의','ok', r.verdict='prerequisite_first' and r.rc=1 and r.show_caution,
                                   'got', concat(r.verdict,' / 근거 ',r.rc,' / 주의 ',r.show_caution));

  -- PRD 9장 2회차
  insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
    job_assignment, job_description, performance_data, evaluator_experience)
  values (ca, 40, 4, 'growth', '{compensation,promotion}', 'yes','yes','yes', false)
  returning verdict, jsonb_array_length(reasons) as rc, show_caution, reasons->0->>'item' as i0 into r;
  out := out || jsonb_build_object('t','07 2회차 시범운영(근거1)+주의','ok', r.verdict='limited_pilot' and r.rc=1 and r.i0='evaluator_experience' and r.show_caution,
                                   'got', concat(r.verdict,' / 근거 ',r.rc,' ',r.i0,' / 주의 ',r.show_caution));

  -- PRD 9장 3회차
  insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
    job_assignment, job_description, performance_data, evaluator_experience)
  values (ca, 40, 4, 'growth', '{motivation,development}', 'yes','yes','yes', true)
  returning verdict, jsonb_array_length(reasons) as rc, show_caution into r;
  out := out || jsonb_build_object('t','08 3회차 도입가능, 주의없음','ok', r.verdict='ready' and not r.show_caution,
                                   'got', concat(r.verdict,' / 근거 ',r.rc,' / 주의 ',r.show_caution));

  -- 판정 조작 시도
  insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
    job_assignment, job_description, performance_data, evaluator_experience, verdict, reasons, show_caution, rule_version)
  values (ca, 40, 4, 'growth', '{motivation}', 'no','no','no', false, 'ready', '[]', false, 'fake')
  returning verdict, rule_version into r;
  out := out || jsonb_build_object('t','09 판정 조작 무시','ok', r.verdict='prerequisite_first' and r.rule_version='mq01-v1',
                                   'got', concat(r.verdict,' / ',r.rule_version));

  -- 시범운영 조건 여러 개
  insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
    job_assignment, job_description, performance_data, evaluator_experience)
  values (ca, 40, 4, 'growth', '{strategy}', 'partial','no','partial', false)
  returning verdict, jsonb_array_length(reasons) as rc into r;
  out := out || jsonb_build_object('t','10 시범운영 조건 4개 모두 표시','ok', r.verdict='limited_pilot' and r.rc=4,
                                   'got', concat(r.verdict,' / 근거 ',r.rc));

  -- 입력값 검증
  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (ca, 0, 1, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','11 임직원 0명 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','11 임직원 0명 거부','ok',sqlstate='23514','got',sqlstate);
  end;
  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (ca, 5, 6, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','12 부서수>임직원수 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','12 부서수>임직원수 거부','ok',sqlstate='23514','got',sqlstate);
  end;
  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (ca, 5, 1, 'growth', '{}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','13 평가목적 0개 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','13 평가목적 0개 거부','ok',sqlstate='23514','got',sqlstate);
  end;
  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (ca, '1.5', 1, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','14 임직원 1.5 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','14 임직원 1.5 거부','ok',sqlstate='22P02','got',sqlstate);
  end;
  begin
    insert into public.companies (name, industry) values ('   ', '제조');
    out := out || jsonb_build_object('t','15 빈 회사명 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','15 빈 회사명 거부','ok',sqlstate in ('23514','23505'),'got',sqlstate);
  end;

  -- 수정·삭제 불가
  begin
    update public.companies set name = '변경' where id = ca;
    out := out || jsonb_build_object('t','16 회사 수정 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','16 회사 수정 거부','ok',sqlstate='42501','got',sqlstate);
  end;
  begin
    delete from public.diagnoses where company_id = ca;
    out := out || jsonb_build_object('t','17 진단 삭제 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','17 진단 삭제 거부','ok',sqlstate='42501','got',sqlstate);
  end;

  select count(*) into n from public.diagnoses;
  out := out || jsonb_build_object('t','18 A 본인 진단 조회','ok', n=5,'got',n);

  -- ───── 계정 B
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);

  select count(*) into n from public.companies;
  out := out || jsonb_build_object('t','19 B에게 A 회사 안 보임','ok', n=0,'got',n);
  select count(*) into n from public.diagnoses where company_id = ca;
  out := out || jsonb_build_object('t','20 B가 A 진단 ID로 조회 시 0건','ok', n=0,'got',n);

  insert into public.companies (name, industry) values ('가상물산', '서비스') returning id into cb;
  out := out || jsonb_build_object('t','21 B 회사 등록','ok',cb is not null,'got',cb);

  begin
    insert into public.diagnoses (company_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (ca, 10, 2, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','22 B가 A 회사로 진단 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','22 B가 A 회사로 진단 거부','ok',sqlstate='23503','got',sqlstate);
  end;
  begin
    insert into public.diagnoses (company_id, owner_id, employee_count, department_count, growth_stage, purposes,
      job_assignment, job_description, performance_data, evaluator_experience)
    values (ca, a, 10, 2, 'growth', '{motivation}', 'yes','yes','yes', true);
    out := out || jsonb_build_object('t','23 B가 A 명의로 진단 거부','ok',false,'got','허용됨');
  exception when others then
    out := out || jsonb_build_object('t','23 B가 A 명의로 진단 거부','ok',sqlstate='42501','got',sqlstate);
  end;

  -- 결과를 오류 메시지로 반환 → 테스트 데이터 전부 롤백
  raise exception 'TEST_RESULT %', out::text;
end
$test$;
