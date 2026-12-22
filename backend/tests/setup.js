import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load .env.test first; fall back to .env.test.example for fresh clones.
dotenv.config({ path: path.join(backendRoot, '.env.test') });
dotenv.config({ path: path.join(backendRoot, '.env.test.example') });

process.env.NODE_ENV = 'test';
