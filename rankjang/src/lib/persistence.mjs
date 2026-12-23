// 기록 유실 방지용 저장 계층. 브라우저 없이 단위 테스트할 수 있게 순수 함수로 둔다.
// 저장 포맷 v2: { version: 2, savedAt: number, state: {...} }
// 구버전(v1)은 상태 객체에 _savedAt만 붙은 형태라 읽을 때 v2로 마이그레이션한다.
export const SAVE_VERSION = 2;
export const PRIMARY_KEY = "rankjang-v1";
export const BACKUP_KEY = "rankjang-v1-backup";
export const COMMENTS_KEY = "rankjang-comments-v1";
export const COMMENTS_BACKUP_KEY = "rankjang-comments-v1-backup";

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// 원본 문자열을 봉투로 해석한다. 실패하면 null (호출자가 백업/격리를 결정).
export function parseEnvelope(raw) {
  if (typeof raw !== "string" || !raw) return null;
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return null; }
  if (!isPlainObject(parsed)) return null;
  if (parsed.version === SAVE_VERSION && isPlainObject(parsed.state)) {
    return { version: SAVE_VERSION, savedAt: Number(parsed.savedAt) || 0, state: parsed.state, migrated: false };
  }
  // v1 레거시: 상태 자체가 루트에 있고 _savedAt만 메타데이터
  if (typeof parsed.cash === "number" || isPlainObject(parsed.holdings) || Array.isArray(parsed.roomItems)) {
    const { _savedAt, ...state } = parsed;
    return { version: SAVE_VERSION, savedAt: Number(_savedAt) || 0, state, migrated: true };
  }
  return null;
}

export function serializeEnvelope(state, savedAt = Date.now()) {
  return JSON.stringify({ version: SAVE_VERSION, savedAt, state });
}

// primary가 깨졌으면 backup으로 복원한다. 둘 다 깨지면 corrupt 원본을 돌려줘 격리하게 한다.
export function readWithFallback(storage, primaryKey = PRIMARY_KEY, backupKey = BACKUP_KEY) {
  const primaryRaw = safeGet(storage, primaryKey);
  const primary = parseEnvelope(primaryRaw);
  const backupRaw = safeGet(storage, backupKey);
  const backup = parseEnvelope(backupRaw);
  if (primary && backup) {
    // 더 최신 쪽을 쓴다. 탭 동기화 실패로 primary가 오래됐을 수 있다.
    return backup.savedAt > primary.savedAt
      ? { envelope: backup, source: "backup", corruptRaw: null }
      : { envelope: primary, source: "primary", corruptRaw: null };
  }
  if (primary) return { envelope: primary, source: "primary", corruptRaw: null };
  if (backup) return { envelope: backup, source: "backup", corruptRaw: primaryRaw || null };
  return { envelope: null, source: "none", corruptRaw: primaryRaw || backupRaw || null };
}

function safeGet(storage, key) {
  try { return storage.getItem(key); } catch { return null; }
}

// 쓰기 전에 현재 primary(유효한 경우)를 backup으로 밀어 둔다.
// primary 쓰기가 실패(용량 초과 등)하면 backup은 그대로 남아 마지막 정상 기록을 지킨다.
export function writeWithBackup(storage, state, savedAt = Date.now(), primaryKey = PRIMARY_KEY, backupKey = BACKUP_KEY) {
  const currentRaw = safeGet(storage, primaryKey);
  const current = parseEnvelope(currentRaw);
  try {
    if (current && currentRaw) {
      try { storage.setItem(backupKey, currentRaw); } catch { /* 백업 실패해도 본 저장은 시도 */ }
    }
    storage.setItem(primaryKey, serializeEnvelope(state, savedAt));
    // 읽어 되돌려 확인: 조용히 잘리거나 다른 탭이 덮었는지 검출
    const verify = parseEnvelope(safeGet(storage, primaryKey));
    if (!verify || verify.savedAt !== savedAt) return { ok: false, reason: "verify-failed", savedAt };
    return { ok: true, savedAt };
  } catch (err) {
    const quota = err && (err.name === "QuotaExceededError" || err.code === 22 || err.code === 1014);
    return { ok: false, reason: quota ? "quota" : "write-failed", savedAt };
  }
}

// 깨진 원본을 지우지 않고 격리 키로 옮겨 둔다(복구 가능성 보존). 최대 1개만 유지.
export function quarantine(storage, raw, primaryKey = PRIMARY_KEY) {
  if (!raw) return false;
  try { storage.setItem(`${primaryKey}-corrupt`, raw); return true; } catch { return false; }
}

// ---- 내보내기/가져오기 ----
export const EXPORT_FORMAT = "rankjang-export";
export function buildExport({ game, comments, exportedAt = Date.now() }) {
  return JSON.stringify({ format: EXPORT_FORMAT, version: SAVE_VERSION, exportedAt, game, comments: comments ?? null }, null, 2);
}
export function parseExport(raw) {
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return { ok: false, reason: "JSON 형식이 아니에요." }; }
  if (!isPlainObject(parsed) || parsed.format !== EXPORT_FORMAT) return { ok: false, reason: "랭크장 내보내기 파일이 아니에요." };
  if (!isPlainObject(parsed.game)) return { ok: false, reason: "게임 기록이 비어 있어요." };
  if (parsed.comments !== null && parsed.comments !== undefined && !isPlainObject(parsed.comments)) {
    return { ok: false, reason: "토론 기록 형식이 올바르지 않아요." };
  }
  return { ok: true, game: parsed.game, comments: parsed.comments ?? null, exportedAt: Number(parsed.exportedAt) || null };
}

// 탭 동기화 판단: 들어온 저장이 내 마지막 저장보다 최신일 때만 받아들인다.
export function shouldAcceptRemote(remoteRaw, lastSavedAt) {
  const env = parseEnvelope(remoteRaw);
  if (!env) return null;
  return env.savedAt > lastSavedAt ? env : null;
}
