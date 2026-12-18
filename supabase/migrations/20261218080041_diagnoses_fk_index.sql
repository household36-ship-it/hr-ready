-- 복합 외래키 (company_id, owner_id)에 맞는 인덱스로 교체 (Supabase advisor: unindexed_foreign_keys)
drop index if exists public.diagnoses_company_idx;
create index diagnoses_company_owner_idx on public.diagnoses (company_id, owner_id);
