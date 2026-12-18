function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`환경변수 ${name} 가 없습니다.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 8787),
  supabaseUrl: required('SUPABASE_URL'),
  // 공개(publishable) 키만 쓴다. 권한은 사용자 토큰 + RLS로 결정된다.
  supabaseKey: required('SUPABASE_PUBLISHABLE_KEY'),
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};
