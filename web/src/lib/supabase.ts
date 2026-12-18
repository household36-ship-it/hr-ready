import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
if (!url || !key) throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY 가 없습니다. web/.env.local 을 확인하세요.');

// 브라우저는 로그인·가입에만 Supabase를 직접 쓴다. 데이터는 백엔드 API로 주고받는다.
export const supabase = createClient(url, key);
