import { neon } from "@neondatabase/serverless";

// DATABASE_URL(Neon Postgres)이 있을 때만 서버 저장이 켜진다. 없으면 게스트 모드.
export const databaseEnabled = Boolean(process.env.DATABASE_URL);
export const sql = databaseEnabled ? neon(process.env.DATABASE_URL!) : null;
