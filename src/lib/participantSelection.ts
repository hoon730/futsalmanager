import type { IMember, IDivision } from "@/types";

// 같은 날 전반전/후반전 기록을 한 경기로 묶기 위한 로컬 날짜 키
const dayKey = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

// 경기일(day)별로 참가자 id 집합을 만든다. 용병은 제외.
const participantsByDay = (history: IDivision[]): Map<string, Set<string>> => {
  const byDay = new Map<string, Set<string>>();
  history.forEach((division) => {
    const key = dayKey(division.divisionDate);
    const ids = byDay.get(key) ?? new Set<string>();
    division.teams.flat().forEach((p) => {
      if (!p.isMercenary) ids.add(p.id);
    });
    byDay.set(key, ids);
  });
  return byDay;
};

// 출석 횟수 내림차순, 동률은 이름순. 같은 날 전·후반은 1회로 센다.
export const sortMembersByAttendance = (
  members: IMember[],
  history: IDivision[],
): IMember[] => {
  const counts = new Map<string, number>();
  participantsByDay(history).forEach((ids) => {
    ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  });

  return [...members].sort((a, b) => {
    const diff = (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0);
    return diff !== 0 ? diff : a.name.localeCompare(b.name, ["ko", "en"]);
  });
};

// 가장 최근 경기일의 정회원 참가자 id (현재 명단에 있는 사람만, 명단 순서대로).
export const getLastParticipantIds = (
  history: IDivision[],
  memberIds: string[],
): string[] => {
  if (history.length === 0) return [];

  // 이력 배열 순서에 의존하지 않고 divisionDate로 가장 최근 기록을 찾는다.
  const latest = history.reduce((a, b) =>
    new Date(b.divisionDate).getTime() >= new Date(a.divisionDate).getTime() ? b : a,
  );
  const ids = participantsByDay(history).get(dayKey(latest.divisionDate));
  if (!ids) return [];

  return memberIds.filter((id) => ids.has(id));
};
