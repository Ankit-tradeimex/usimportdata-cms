import { PrismaClient } from '@/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

// builds a client from a connection string (mysql://user:password@host:port/database)
export function createClient(connectionUrl: string = process.env.DATABASE_URL!) {
  const url = new URL(connectionUrl);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password), // so a password with @ : / # still works
    database: url.pathname.slice(1),
    connectionLimit: 5, 
  });
  return new PrismaClient({ adapter });
}

// one client for the whole app (stops dev reloads from opening new connections each time)
const globalForDb = globalThis as unknown as { db?: PrismaClient };
export const db = globalForDb.db ?? createClient();
if (process.env.NODE_ENV !== 'production') globalForDb.db = db;
