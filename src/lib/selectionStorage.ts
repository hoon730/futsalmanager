// 오늘 참가자 선택을 동호회별로 저장하고 24시간 뒤 만료한다.
// 저장소와 시각을 인자로 받아 테스트할 수 있게 한다.

export interface IStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

const KEY_PREFIX = "futsal:selected-participants:";
const TTL_MS = 24 * 60 * 60 * 1000;

const keyOf = (squadId: string) => `${KEY_PREFIX}${squadId}`;

// 저장소 접근이 막혀도(사생활 보호 모드 등) 앱이 멈추지 않게 모든 호출을 감싼다.
export const saveSelection = (
  storage: IStorageLike | null | undefined,
  squadId: string,
  ids: string[],
  now: number = Date.now(),
): void => {
  try {
    storage?.setItem(keyOf(squadId), JSON.stringify({ ids, savedAt: now }));
  } catch {
    // 저장 실패는 무시: 선택 유지는 편의 기능이다.
  }
};

export const loadSelection = (
  storage: IStorageLike | null | undefined,
  squadId: string,
  validIds: string[],
  now: number = Date.now(),
): string[] => {
  try {
    const raw = storage?.getItem(keyOf(squadId));
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return [];
    const { ids, savedAt } = parsed as { ids?: unknown; savedAt?: unknown };
    if (!Array.isArray(ids) || typeof savedAt !== "number") return [];
    if (now - savedAt >= TTL_MS) return [];

    const valid = new Set(validIds);
    return ids.filter((id): id is string => typeof id === "string" && valid.has(id));
  } catch {
    return [];
  }
};

export const clearSelection = (
  storage: IStorageLike | null | undefined,
  squadId: string,
): void => {
  try {
    storage?.removeItem(keyOf(squadId));
  } catch {
    // 삭제 실패는 무시
  }
};
