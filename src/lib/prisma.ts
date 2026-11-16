import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import net from "node:net";

// Node's default 250ms happy-eyeballs timeout causes ETIMEDOUT to Neon on
// some networks (IPv6 unreachable); allow more time to fall back to IPv4.
net.setDefaultAutoSelectFamilyAttemptTimeout(5000);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pool: Pool | undefined;
};

const TRANSIENT_ERROR_PATTERNS = [
  "Connection terminated",
  "ConnectionReset",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "57P01", // admin_shutdown when Neon suspends compute
  "08006", // connection_failure
  "08003", // connection_does_not_exist
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "timeout",
  "Can't reach database server",
  "Timed out fetching a new connection",
  "terminating connection",
];

const TRANSIENT_PRISMA_CODES = ["P1001", "P1002", "P1008", "P1017", "P2024"];

function isTransientConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { message?: string; code?: string; cause?: unknown };
  if (e.code && TRANSIENT_PRISMA_CODES.includes(e.code)) return true;
  const text = `${e.message ?? ""} ${String(e.cause ?? "")} ${
    typeof e.cause === "object" && e.cause
      ? JSON.stringify(e.cause, Object.getOwnPropertyNames(e.cause))
      : ""
  }`;
  return TRANSIENT_ERROR_PATTERNS.some((pattern) => text.includes(pattern));
}

function createPool() {
  const p = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 30000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  });

  // Neon scales compute to zero when idle and drops open sockets; handle
  // background idle-client errors so the pool opens a fresh connection on
  // the next query instead of throwing an unhandled error.
  p.on("error", (err) => {
    console.warn(
      "[prisma/pg-pool] Idle client error (likely Neon scale-to-zero):",
      err.message
    );
  });

  return p;
}

function createPrismaClient(poolInstance: Pool): PrismaClient {
  const adapter = new PrismaPg(poolInstance);
  const baseClient = new PrismaClient({
    adapter,
    transactionOptions: { maxWait: 30000, timeout: 30000 },
  });

  return baseClient.$extends({
    query: {
      $allOperations: async ({ args, query }) => {
        const maxRetries = 3;
        for (let attempt = 0; ; attempt++) {
          try {
            return await query(args);
          } catch (err) {
            if (attempt >= maxRetries || !isTransientConnectionError(err)) {
              throw err;
            }
            console.warn(
              `[prisma] Transient DB connection error (Neon cold start/wake-up), retry ${attempt + 1}/${maxRetries}...`
            );
            await new Promise((resolve) =>
              setTimeout(resolve, 500 * (attempt + 1))
            );
          }
        }
      },
    },
  }) as unknown as PrismaClient;
}

const pool = globalForPrisma.pool ?? createPool();

export const prisma = globalForPrisma.prisma ?? createPrismaClient(pool);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.pool = pool;
}
