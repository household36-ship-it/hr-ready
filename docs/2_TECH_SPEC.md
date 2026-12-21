# 기술 명세 — HR Ready (MQ01)

2026-12-18 · 기준: `docs/1_PRD.md` · 작업 순서: `docs/3_WORK_UNITS.md` · 검증: `docs/5_VERIFICATION.md`

## 1. 구성

```
브라우저 (React 정적 사이트)
  ├─ 로그인·가입·로그아웃 ──────────────▶ Supabase Auth (공개 키)
  └─ 회사·진단 데이터 (Bearer 토큰) ─────▶ 백엔드 API (Express)
                                              └─ 사용자 토큰으로 DB 접근 ─▶ Supabase Postgres (RLS)
```

- **판정은 DB가 한다.** 진단 저장 시 DB 트리거가 판정·근거·주의 안내를 계산한다. 화면이나 API가 보낸 판정값은 무시된다.
- **권한도 DB가 막는다.** 백엔드는 비밀 키 없이 **사용자 본인의 토큰**으로 DB에 접근하므로, 백엔드에 버그가 있어도 RLS가 다른 계정 데이터를 막는다.
- 프론트는 Supabase를 **로그인에만** 쓰고, 데이터는 모두 백엔드 API를 거친다.

| 구성 | 기술 | 배포 |
|---|---|---|
| 프론트 | React 19, React Router 8, Vite 8, TypeScript | Render 정적 사이트 `hr-ready-web-li4p` |
| 백엔드 | Node 22, Express 5, zod 4, supabase-js 2, TypeScript | Render 웹 서비스 `hr-ready-api-li4p` (무료, 싱가포르) |
| DB·인증 | Supabase Postgres + Auth | 프로젝트 `hr-eval-agent-dev` (서울 리전) |
| 배포 설정 | `render.yaml` (Blueprint, `main` 푸시 시 자동 배포) | — |

**DB 결정:** 무료 플랜 프로젝트 수 제한(2개)으로 MQ01은 개발 프로젝트를 배포에도 쓴다. 가상 데이터 시연용이므로 허용하며, 실제 운영 전에는 운영 프로젝트를 따로 만들고 같은 마이그레이션을 적용한다.

## 2. 폴더

```
server/   백엔드 API
  src/index.ts     서버 시작, CORS, JSON 크기 제한(10kb), /health
  src/auth.ts      토큰 확인 → 요청별 Supabase 클라이언트
  src/routes.ts    API 5개
  src/schemas.ts   입력값 검증 (zod)
  src/errors.ts    DB 오류 → 사용자 안내 문구
  scripts/rls-test.ts  계정 2개로 돌리는 격리 테스트 (19항목)
web/      프론트
  src/pages/       로그인, 회사, 진단, 결과, 이력
  src/lib/         API 호출, 인증, 문구(labels)
supabase/
  migrations/      스키마·RLS·판정 트리거
  tests/           DB 단위 테스트 (23항목)
render.yaml       배포 설정
```

## 3. 데이터 구조

### companies (계정당 1곳)

| 컬럼 | 형식 | 규칙 |
|---|---|---|
| id | uuid | 자동 생성 |
| owner_id | uuid | 기본값 = 로그인 사용자. **unique** → 두 번째 회사 거부 |
| name, industry | text | 앞뒤 공백 제외 1~100자 |
| created_at | timestamptz | 자동 |

### diagnoses (진단 이력, 추가만 가능)

| 컬럼 | 형식 | 규칙 |
|---|---|---|
| id, owner_id, created_at | — | 자동 |
| company_id | uuid | `(company_id, owner_id)` → `companies(id, owner_id)` 복합 FK: **본인 회사에만** 진단 가능 |
| employee_count, department_count | integer | 1 이상, 부서 수 ≤ 임직원 수 |
| growth_stage | enum | startup / growth / mature / transition |
| purposes | enum[] | motivation / compensation / promotion / development / strategy, 1개 이상 (중복은 트리거가 제거) |
| job_assignment, job_description, performance_data | enum | yes / partial / no |
| evaluator_experience | boolean | |
| verdict | enum | prerequisite_first / limited_pilot / ready — **트리거가 계산** |
| reasons | jsonb | `[{item, value, message}]` — **트리거가 계산** |
| show_caution | boolean | 목적에 보상·승진 포함 여부 — **트리거가 계산** |
| rule_version | text | `mq01-v1`. 규칙이 바뀌어도 과거 이력은 당시 결과 유지 |

### 판정 트리거 `diagnoses_apply_rules()` (BEFORE INSERT)

PRD 5장 규칙을 그대로 옮긴 것이다.
1. 업무분장 또는 성과 측정 데이터가 '없음' → 선행과제 우선 (해당 항목만 근거로)
2. '일부' 1개 이상, 직무기술서 ≠ 있음, 평가자 경험 없음 중 하나라도 → 제한적 시범운영 (걸린 조건 모두 근거로)
3. 그 외 → 도입 가능 (갖춰진 4개 조건을 근거로)

## 4. 권한 (RLS)

| 역할 | companies | diagnoses |
|---|---|---|
| 비로그인 (anon) | 권한 없음 | 권한 없음 |
| 로그인 (authenticated) | 본인 것만 조회·등록 | 본인 것만 조회·등록 |
| 수정·삭제 | **누구도 불가** (권한·정책 없음) | **누구도 불가** |

- 정책 조건: `(select auth.uid()) = owner_id`
- 판정 트리거 함수는 사용자가 직접 실행할 수 없다.
- 인덱스: `diagnoses (owner_id, created_at desc)` 이력 조회용, `diagnoses (company_id, owner_id)` 복합 FK용.

## 5. API

모든 `/api/*` 요청은 `Authorization: Bearer <Supabase 액세스 토큰>`이 필요하다. 없거나 만료되면 401.

| 메서드 | 주소 | 하는 일 | 주요 응답 |
|---|---|---|---|
| GET | `/health` | 상태 확인 (인증 없음) | 200 `{ok:true}` |
| GET | `/api/company` | 내 회사 | 200 `{company}` (없으면 null) |
| POST | `/api/company` | 회사 등록 | 201 / 400 입력 오류 / 409 이미 등록 |
| POST | `/api/diagnoses` | 진단 실행·저장 | 201 `{diagnosis}` / 400 / 409 `NO_COMPANY` |
| GET | `/api/diagnoses` | 내 진단 이력 (최신순) | 200 `{diagnoses}` |
| GET | `/api/diagnoses/:id` | 진단 상세 | 200 / 404 (남의 것이어도 404) |

**입력 검증은 두 겹이다.** API(zod)가 먼저 걸러 필드별 안내를 주고, DB 제약이 최종으로 막는다. DB 오류는 원문을 숨기고 안내 문구로 바꾼다.

| DB 오류 코드 | 의미 | API 응답 |
|---|---|---|
| 23505 | 중복 (두 번째 회사) | 409 |
| 23503 | 참조 대상 없음 (회사 없음·남의 회사) | 409 `NO_COMPANY` |
| 23514, 22P02 | 제약 위반·형식 오류 | 400 |
| 42501 | 권한 없음 | 403 |
| 그 외 | — | 500 (서버 로그에만 원문) |

## 6. 인증

- Supabase Auth 이메일·비밀번호. 이메일 확인은 MQ01에서 끔.
- 비밀번호: 8자 이상, 영문 대문자·소문자·숫자·특수문자 포함. 화면에서 먼저 검사하고, Supabase Auth 비밀번호 정책으로 서버에서도 거부한다.
- 프론트는 토큰을 supabase-js 기본 저장소(localStorage)에 둔다. API가 401을 주면 자동 로그아웃.

## 7. 환경변수

| 위치 | 키 | 값 | 비고 |
|---|---|---|---|
| 백엔드 | `SUPABASE_URL` | Supabase 프로젝트 주소 | render.yaml |
| 백엔드 | `SUPABASE_PUBLISHABLE_KEY` | 공개 키 | Render 대시보드 입력 |
| 백엔드 | `ALLOWED_ORIGINS` | 프론트 주소 (쉼표로 여러 개) | CORS 허용 목록 |
| 백엔드 | `PORT` | Render가 지정 | 로컬 기본 8787 |
| 프론트 | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | 위와 같음 | 빌드 시 번들에 포함 (공개 값) |
| 프론트 | `VITE_API_URL` | 백엔드 주소 | 로컬 기본 `http://localhost:8787` |

- **비밀 키(service_role, sb_secret_)는 어디에도 쓰지 않는다.**
- 로컬 값은 `server/.env`, `web/.env.local`에 두고 git에서 제외한다. 예시는 `.env.example`.
- Render의 `fromService.host`는 내부 이름이라 서비스 간 주소는 공개 URL을 직접 적는다.

## 8. 로컬 실행·테스트

| 할 일 | 명령 |
|---|---|
| 백엔드 실행 | `npm --prefix server run dev` (8787) |
| 프론트 실행 | `npm --prefix web run dev` (5173) |
| 타입 검사 | `npm --prefix server run typecheck`, `npm --prefix web run typecheck` |
| DB 단위 테스트 | `supabase/tests/mq01_rules_test.sql`을 SQL 편집기에서 실행 (끝나면 모두 되돌림) |
| RLS 격리 테스트 | `npm --prefix server run rls-test` (배포 대상: `$env:API_URL`에 배포 API 주소) |

## 9. 알려진 한계

- Render 무료 웹 서비스는 15분 동안 요청이 없으면 잠들고, 첫 요청에 30초~1분 걸린다.
- 프론트 JS 번들이 약 500KB (기능상 문제 없음, 코드 분할 여지).
- 운영 전 필요한 보안 항목은 `docs/4_FINAL_CHECKLIST.md`의 "미구현" 목록 참고.
