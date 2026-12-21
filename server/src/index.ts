import './env.js';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './config.js';
import { api } from './routes.js';

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: config.allowedOrigins }));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', api);

app.use((_req, res) => {
  res.status(404).json({ error: '없는 주소예요.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: '요청 형식이 올바르지 않아요.' });
    return;
  }
  // express.json 의 크기 제한(10kb)을 넘은 요청
  if (typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({ error: '요청이 너무 커요.' });
    return;
  }
  console.error('[server]', err);
  res.status(500).json({ error: '잠시 후 다시 시도하세요.' });
});

app.listen(config.port, () => {
  console.log(`HR Ready API: http://localhost:${config.port}`);
});
