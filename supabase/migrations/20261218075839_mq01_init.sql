-- MQ01: 회사 등록 + 평가제도 도입 준비도 진단 (PRD.md 4·5·6·8장)
-- 원칙
--   * 로그인한 사용자만, 자기 행만 읽고 쓴다 (RLS).
--   * 회사는 계정당 1곳. 회사 정보 수정·진단 수정·삭제는 MQ01 범위 밖이라 막는다.
--   * 판정(verdict)은 DB 트리거가 입력값으로 계산한다. 클라이언트가 보낸 판정값은 무시된다.
--   * 판정 결과는 입력값과 함께 저장되고 rule_version을 남긴다. 규칙이 바뀌어도 과거 이력은 그대로다.

-- ─────────────────────────────────────────────
-- 1. 선택지 타입
-- ─────────────────────────────────────────────
create type public.growth_stage as enum ('startup', 'growth', 'mature', 'transition');      -- 창업/성장/성숙/전환
create type public.readiness_level as enum ('yes', 'partial', 'no');                        -- 있음/일부/없음
create type public.evaluation_purpose as enum (
  'motivation',    -- 동기부여
  'compensation',  -- 보상
  'promotion',     -- 승진
  'development',   -- 육성
  'strategy'       -- 전략 목표 연계
);
create type public.diagnosis_verdict as enum (
  'prerequisite_first',  -- 선행과제 우선
  'limited_pilot',       -- 제한적 시범운영
  'ready'                -- 도입 가능
);

-- ─────────────────────────────────────────────
-- 2. 회사 (계정당 1곳)
-- ─────────────────────────────────────────────
create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 100),
  industry    text not null check (char_length(btrim(industry)) between 1 and 100),
  created_at  timestamptz not null default now(),
  constraint companies_one_per_owner unique (owner_id),   -- 두 번째 회사 등록 거부
  constraint companies_id_owner_key unique (id, owner_id) -- 진단이 '내 회사'만 가리키게 하는 복합 FK용
);

-- ─────────────────────────────────────────────
-- 3. 진단 기록 (입력값 + 판정 스냅샷)
-- ─────────────────────────────────────────────
create table public.diagnoses (
  id                    uuid primary key default gen_random_uuid(),
  company_id            uuid not null,
  owner_id              uuid not null default auth.uid(),

  -- 진단 시점 정보
  employee_count        integer not null check (employee_count >= 1),
  department_count      integer not null check (department_count >= 1),
  growth_stage          public.growth_stage not null,
  purposes              public.evaluation_purpose[] not null
                          check (cardinality(purposes) >= 1 and array_position(purposes, null) is null),

  -- 준비도
  job_assignment        public.readiness_level not null,  -- 업무분장 정리
  job_description       public.readiness_level not null,  -- 직무기술서
  performance_data      public.readiness_level not null,  -- 성과 측정 데이터
  evaluator_experience  boolean not null,                 -- 평가자의 평가 경험

  -- 판정 결과 (트리거가 채움)
  verdict               public.diagnosis_verdict not null,
  reasons               jsonb not null,
  show_caution          boolean not null,
  rule_version          text not null,
  created_at            timestamptz not null default now(),

  constraint diagnoses_department_le_employee check (department_count <= employee_count),
  -- 회사가 없으면 진단 불가 + 남의 회사로 진단 불가
  constraint diagnoses_company_owner_fk foreign key (company_id, owner_id)
    references public.companies (id, owner_id) on delete cascade
);

create index diagnoses_owner_created_idx on public.diagnoses (owner_id, created_at desc);
create index diagnoses_company_idx on public.diagnoses (company_id);

-- ─────────────────────────────────────────────
-- 4. 판정 규칙 (PRD 5장, 위에서부터 적용) — rule_version: mq01-v1
-- ─────────────────────────────────────────────
create or replace function public.diagnoses_apply_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_reasons jsonb := '[]'::jsonb;
begin
  -- 목적 중복 제거
  new.purposes := array(select distinct p from unnest(new.purposes) as p order by p);

  if new.job_assignment = 'no' or new.performance_data = 'no' then
    -- 1) 선행과제 우선
    new.verdict := 'prerequisite_first';
    if new.job_assignment = 'no' then
      v_reasons := v_reasons || jsonb_build_object('item', 'job_assignment', 'value', 'no',
        'message', '업무분장이 정리되어 있지 않습니다. 누가 무엇을 책임지는지부터 정리해야 평가 기준을 세울 수 있습니다.');
    end if;
    if new.performance_data = 'no' then
      v_reasons := v_reasons || jsonb_build_object('item', 'performance_data', 'value', 'no',
        'message', '성과 측정 데이터가 없습니다. 평가 근거로 쓸 실적·지표를 먼저 쌓아야 합니다.');
    end if;

  elsif new.job_assignment = 'partial'
     or new.job_description <> 'yes'
     or new.performance_data = 'partial'
     or not new.evaluator_experience then
    -- 2) 제한적 시범운영 (걸린 조건 모두 표시)
    new.verdict := 'limited_pilot';
    if new.job_assignment = 'partial' then
      v_reasons := v_reasons || jsonb_build_object('item', 'job_assignment', 'value', 'partial',
        'message', '업무분장이 일부만 정리되어 있습니다.');
    end if;
    if new.job_description = 'partial' then
      v_reasons := v_reasons || jsonb_build_object('item', 'job_description', 'value', 'partial',
        'message', '직무기술서가 일부만 있습니다.');
    elsif new.job_description = 'no' then
      v_reasons := v_reasons || jsonb_build_object('item', 'job_description', 'value', 'no',
        'message', '직무기술서가 없습니다.');
    end if;
    if new.performance_data = 'partial' then
      v_reasons := v_reasons || jsonb_build_object('item', 'performance_data', 'value', 'partial',
        'message', '성과 측정 데이터가 일부만 있습니다.');
    end if;
    if not new.evaluator_experience then
      v_reasons := v_reasons || jsonb_build_object('item', 'evaluator_experience', 'value', 'no',
        'message', '평가자의 평가 경험이 없습니다.');
    end if;

  else
    -- 3) 도입 가능 (갖춰진 조건 표시)
    new.verdict := 'ready';
    v_reasons := jsonb_build_array(
      jsonb_build_object('item', 'job_assignment',       'value', 'yes', 'message', '업무분장이 정리되어 있습니다.'),
      jsonb_build_object('item', 'job_description',      'value', 'yes', 'message', '직무기술서가 있습니다.'),
      jsonb_build_object('item', 'performance_data',     'value', 'yes', 'message', '성과 측정 데이터가 있습니다.'),
      jsonb_build_object('item', 'evaluator_experience', 'value', 'yes', 'message', '평가자의 평가 경험이 있습니다.')
    );
  end if;

  new.reasons      := v_reasons;
  -- 판정과 별도: 보상·승진 목적이면 주의 안내
  new.show_caution := new.purposes && array['compensation', 'promotion']::public.evaluation_purpose[];
  new.rule_version := 'mq01-v1';
  new.created_at   := now();
  return new;
end;
$$;

create trigger diagnoses_apply_rules
  before insert on public.diagnoses
  for each row execute function public.diagnoses_apply_rules();

-- ─────────────────────────────────────────────
-- 5. 권한: 비로그인 전면 차단, 로그인 사용자는 조회·등록만
-- ─────────────────────────────────────────────
revoke all on public.companies, public.diagnoses from anon, authenticated;
grant select, insert on public.companies, public.diagnoses to authenticated;
revoke execute on function public.diagnoses_apply_rules() from public, anon, authenticated;

alter table public.companies enable row level security;
alter table public.diagnoses enable row level security;

create policy "본인 회사 조회" on public.companies
  for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "본인 회사 등록" on public.companies
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "본인 진단 조회" on public.diagnoses
  for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "본인 진단 등록" on public.diagnoses
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

-- update / delete 정책 없음 + 권한 미부여 → 수정·삭제 불가 (PRD 7장 Won't 4)
