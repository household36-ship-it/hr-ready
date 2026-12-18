import { supabase } from './supabase';
import type { Company, Diagnosis, DiagnosisInput } from './types';

// Render는 호스트명만 넘겨줄 수 있어서, 스킴이 없으면 https:// 를 붙인다
const rawApiUrl = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8787').replace(/\/+$/, '');
const API_URL = /^https?:\/\//.test(rawApiUrl) ? rawApiUrl : `https://${rawApiUrl}`;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
    public code?: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, '서버에 연결할 수 없어요. 잠시 후 다시 시도하세요.');
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) await supabase.auth.signOut();
    throw new ApiError(res.status, body.error ?? '잠시 후 다시 시도하세요.', body.fields, body.code);
  }
  return body as T;
}

export const api = {
  getCompany: () => request<{ company: Company | null }>('/api/company'),
  createCompany: (input: { name: string; industry: string }) =>
    request<{ company: Company }>('/api/company', { method: 'POST', body: JSON.stringify(input) }),
  listDiagnoses: () => request<{ diagnoses: Diagnosis[] }>('/api/diagnoses'),
  getDiagnosis: (id: string) => request<{ diagnosis: Diagnosis }>(`/api/diagnoses/${encodeURIComponent(id)}`),
  createDiagnosis: (input: DiagnosisInput) =>
    request<{ diagnosis: Diagnosis }>('/api/diagnoses', { method: 'POST', body: JSON.stringify(input) }),
};
