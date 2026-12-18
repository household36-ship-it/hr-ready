import type { NextFunction, Request, Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from './config.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      db: SupabaseClient;
      userId: string;
    }
  }
}

/**
 * 로그인 토큰을 확인하고, 그 사용자 권한으로만 DB에 접근하는 클라이언트를 붙인다.
 * 서버에 버그가 있어도 RLS 때문에 남의 데이터에는 닿지 않는다.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    res.status(401).json({ error: '로그인이 필요해요.' });
    return;
  }

  const db = createClient(config.supabaseUrl, config.supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({ error: '로그인이 만료됐어요. 다시 로그인하세요.' });
    return;
  }

  req.db = db;
  req.userId = data.user.id;
  next();
}
