// 로컬 개발: server/.env 를 읽는다. Render에서는 대시보드 환경변수를 쓴다.
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
