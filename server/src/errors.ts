import type { Response } from 'express';

/** DB(Postgres) 오류 코드를 사용자 안내 문구로 바꾼다. 원본 메시지는 노출하지 않는다. */
export function sendDbError(res: Response, error: { code?: string; message: string }) {
  switch (error.code) {
    case '23505':
      res.status(409).json({ error: '이미 회사를 등록했어요. 계정당 1곳만 등록할 수 있어요.' });
      return;
    case '23503':
      res.status(409).json({ error: '회사를 먼저 등록하세요.', code: 'NO_COMPANY' });
      return;
    case '23514':
    case '22P02':
      res.status(400).json({ error: '입력값을 다시 확인하세요.' });
      return;
    case '42501':
      res.status(403).json({ error: '이 작업을 할 권한이 없어요.' });
      return;
    default:
      console.error('[db]', error.code, error.message);
      res.status(500).json({ error: '잠시 후 다시 시도하세요.' });
  }
}
