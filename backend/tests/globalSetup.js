import dotenv from 'dotenv';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export default function globalSetup() {
  dotenv.config({ path: path.join(backendRoot, '.env.test') });
  dotenv.config({ path: path.join(backendRoot, '.env.test.example') });
  process.env.NODE_ENV = 'test';

  const env = { ...process.env, NODE_ENV: 'test' };

  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: backendRoot,
    env,
    stdio: 'pipe',
  });
}
