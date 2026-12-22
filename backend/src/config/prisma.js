import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__deutschpathPrisma ||
  new PrismaClient({
    datasources: { db: { url: env.databaseUrl } },
    log: env.isProduction ? ['error'] : ['warn', 'error'],
  });

if (!env.isProduction) {
  globalForPrisma.__deutschpathPrisma = prisma;
}

export default prisma;
