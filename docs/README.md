# 문서 목록과 작업 인덱스

이 폴더의 문서 안내판이다. 작업을 시작하기 전에 아래 "작업별로 읽을 문서"에서 해당 작업을 찾아 읽는다.
(저장소 첫 화면의 서비스 소개는 루트 `README.md`)

## 문서 목록

| 문서 | 내용 | 언제 고치나 |
|---|---|---|
| [`0_DESIGN.md`](0_DESIGN.md) | 설계 원칙, 6개월 로드맵, MQ별 계획, 결정 기록 | 방향·범위 결정이 바뀔 때 (6장 결정 기록에 행 추가) |
| [`1_PRD.md`](1_PRD.md) | 이번 MQ의 범위, 입력, 판정 규칙, Must, 안 할 것, 완성 기준, 검증 기록 | 범위가 바뀔 때, 검증할 때 (11장) |
| [`2_TECH_SPEC.md`](2_TECH_SPEC.md) | 구성, 폴더, 데이터 구조, 권한, API, 인증, 환경변수, 실행 명령 | 구조·API·설정이 바뀔 때 |
| [`3_WORK_UNITS.md`](3_WORK_UNITS.md) | 단위 작업 순서, 단위별 완료 확인과 넘길 요약 | 새 MQ 시작 전, 단위 작업이 끝날 때 |
| [`4_FINAL_CHECKLIST.md`](4_FINAL_CHECKLIST.md) | 최종 점검(완성 기준·Must·서비스 규칙·보안), 운영 전 미구현 목록 | MQ 마무리 때 |
| [`5_VERIFICATION.md`](5_VERIFICATION.md) | 테스트 방법과 날짜별 결과 | 테스트를 돌릴 때마다 |

## 작업별로 읽을 문서

| 작업 | 읽을 문서 |
|---|---|
| 새 MQ 시작 | `0_DESIGN.md` 4장(로드맵·MQ 계획) → `1_PRD.md` → `3_WORK_UNITS.md` |
| 단위 작업 이어서 하기 | `3_WORK_UNITS.md`에서 해당 단위와 **앞 단위의 넘길 요약** |
| DB (테이블·판정 규칙·RLS) | `1_PRD.md` 4·5·8장, `2_TECH_SPEC.md` 3·4절, `supabase/` |
| 백엔드 API | `2_TECH_SPEC.md` 5·7절, `server/` |
| 화면 | `1_PRD.md` 3·5장(흐름·문구), `2_TECH_SPEC.md` 5·6절, `web/` |
| 배포·환경변수 | `2_TECH_SPEC.md` 1·7절, `render.yaml` |
| 테스트·검증 | `5_VERIFICATION.md`(방법), `1_PRD.md` 6·9장(기준), `4_FINAL_CHECKLIST.md` |
| 보안 점검 | `4_FINAL_CHECKLIST.md` 4·5절, `1_PRD.md` 10장 |

## 문서 갱신 규칙

- 테스트를 돌리면 결과를 `5_VERIFICATION.md`에 적고, 항목별 결과를 `1_PRD.md` 11장에 한 줄로 남긴다.
- 방향·범위 결정이 바뀌면 `0_DESIGN.md` 6장 결정 기록에 날짜·근거와 함께 행을 추가한다. 지난 행은 고치지 않는다.
- 단위 작업이 끝나면 `3_WORK_UNITS.md`의 완료 확인을 체크하고 넘길 요약을 채운다.
- 문서에는 실제 이메일·비밀번호·비밀 키를 적지 않는다. 계정은 계정 A/B, 회사는 가상회사 A/B로 적는다.
