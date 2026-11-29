import { describe, it, expect } from "vitest";
import { sortMembersByAttendance, getLastParticipantIds } from "./participantSelection";
import type { IMember, IDivision } from "@/types";

const makeMember = (id: string, name: string, opts: Partial<IMember> = {}): IMember => ({
  id,
  name,
  active: true,
  createdAt: "2026-01-01T00:00:00Z",
  ...opts,
});

// 시각을 낮 시간대로 잡아 어느 시간대에서도 같은 날로 묶이게 한다.
const makeDivision = (
  id: string,
  date: string,
  period: IDivision["period"],
  teams: IMember[][],
): IDivision => ({
  id,
  squadId: "s1",
  divisionDate: date,
  period,
  teams,
  teamCount: teams.length,
});

const kim = makeMember("kim", "김");
const lee = makeMember("lee", "이");
const park = makeMember("park", "박");
const choi = makeMember("choi", "최");

describe("sortMembersByAttendance", () => {
  it("출석 횟수가 많은 사람이 먼저 온다", () => {
    const history = [
      makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[lee, park]]),
      makeDivision("d2", "2026-06-12T03:00:00Z", "전반전", [[lee, kim]]),
      makeDivision("d3", "2026-06-19T03:00:00Z", "전반전", [[lee]]),
    ];

    const result = sortMembersByAttendance([kim, park, lee], history);

    expect(result.map((m) => m.id)).toEqual(["lee", "kim", "park"]);
  });

  it("출석 횟수가 같으면 이름순으로 정렬한다", () => {
    const history = [makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[lee, kim, park]])];

    const result = sortMembersByAttendance([park, lee, kim], history);

    expect(result.map((m) => m.name)).toEqual(["김", "박", "이"]);
  });

  it("이력이 없으면 이름순이다", () => {
    const result = sortMembersByAttendance([park, lee, kim], []);

    expect(result.map((m) => m.name)).toEqual(["김", "박", "이"]);
  });

  it("같은 날 전반전과 후반전에 모두 뛰어도 1회로 센다", () => {
    const history = [
      makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[kim]]),
      makeDivision("d2", "2026-06-05T03:30:00Z", "후반전", [[kim]]),
      makeDivision("d3", "2026-06-12T03:00:00Z", "전반전", [[lee]]),
      makeDivision("d4", "2026-06-19T03:00:00Z", "전반전", [[lee]]),
    ];

    const result = sortMembersByAttendance([kim, lee], history);

    // 김은 전·후반이어도 1회, 이는 2회 → 이가 먼저
    expect(result.map((m) => m.id)).toEqual(["lee", "kim"]);
  });

  it("이력에 없는 신규 멤버는 0회로 맨 아래에 둔다", () => {
    const history = [makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[lee]])];

    const result = sortMembersByAttendance([kim, lee], history);

    expect(result.map((m) => m.id)).toEqual(["lee", "kim"]);
  });

  it("넘겨받은 배열을 바꾸지 않는다", () => {
    const members = [park, lee, kim];
    const history = [makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[lee]])];

    sortMembersByAttendance(members, history);

    expect(members.map((m) => m.id)).toEqual(["park", "lee", "kim"]);
  });
});

describe("getLastParticipantIds", () => {
  const memberIds = ["kim", "lee", "park", "choi"];

  it("이력이 없으면 빈 배열", () => {
    expect(getLastParticipantIds([], memberIds)).toEqual([]);
  });

  it("가장 최근 경기일의 참가자만 돌려준다", () => {
    const history = [
      makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[kim, lee]]),
      makeDivision("d2", "2026-06-12T03:00:00Z", "전반전", [[park, choi]]),
    ];

    expect(getLastParticipantIds(history, memberIds)).toEqual(["park", "choi"]);
  });

  it("같은 날 전반전과 후반전 참가자는 합집합으로 돌려준다", () => {
    const history = [
      makeDivision("d1", "2026-06-12T03:00:00Z", "전반전", [[kim, lee]]),
      makeDivision("d2", "2026-06-12T03:30:00Z", "후반전", [[lee, park]]),
    ];

    expect(getLastParticipantIds(history, memberIds)).toEqual(["kim", "lee", "park"]);
  });

  it("용병은 제외한다", () => {
    const merc = makeMember("m1", "용병", { isMercenary: true });
    const history = [makeDivision("d1", "2026-06-12T03:00:00Z", "전반전", [[kim, merc]])];

    expect(getLastParticipantIds(history, [...memberIds, "m1"])).toEqual(["kim"]);
  });

  it("현재 명단에 없는 사람은 제외한다", () => {
    const history = [makeDivision("d1", "2026-06-12T03:00:00Z", "전반전", [[kim, lee]])];

    // 이는 명단에서 삭제된 상황
    expect(getLastParticipantIds(history, ["kim", "park"])).toEqual(["kim"]);
  });

  it("이력의 배열 순서가 달라도 같은 결과를 돌려준다", () => {
    const newest = makeDivision("d2", "2026-06-12T03:00:00Z", "전반전", [[park, choi]]);
    const oldest = makeDivision("d1", "2026-06-05T03:00:00Z", "전반전", [[kim, lee]]);

    expect(getLastParticipantIds([oldest, newest], memberIds)).toEqual(
      getLastParticipantIds([newest, oldest], memberIds),
    );
  });
});
