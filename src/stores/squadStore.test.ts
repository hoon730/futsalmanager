import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useSquadStore } from "./squadStore";
import { loadSelection } from "@/lib/selectionStorage";
import type { ISquad, IMember } from "@/types";

const HOUR = 60 * 60 * 1000;

const makeMember = (id: string): IMember => ({
  id,
  name: id,
  active: true,
  createdAt: "2026-01-01T00:00:00Z",
});

const makeSquad = (id: string, memberIds: string[]): ISquad =>
  ({
    id,
    name: id,
    members: memberIds.map(makeMember),
    createdAt: "2026-01-01T00:00:00Z",
  }) as ISquad;

// 실제 localStorage 대신 쓰는 메모리 저장소
const makeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

let storage: ReturnType<typeof makeStorage>;

// 새로고침을 흉내낸다: 메모리 상태만 비우고 저장소는 그대로 둔다.
const simulateReload = () => useSquadStore.setState({ squad: null, selectedParticipants: [] });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-12T03:00:00Z"));
  storage = makeStorage();
  vi.stubGlobal("localStorage", storage);
  simulateReload();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("선택 유지", () => {
  it("선택하면 저장되고, 새로고침 뒤 동호회를 불러오면 복원된다", () => {
    const { setSquad, toggleParticipant } = useSquadStore.getState();
    setSquad(makeSquad("s1", ["a", "b", "c"]));
    toggleParticipant("a");
    toggleParticipant("c");

    simulateReload();
    useSquadStore.getState().setSquad(makeSquad("s1", ["a", "b", "c"]));

    expect(useSquadStore.getState().selectedParticipants).toEqual(["a", "c"]);
  });

  it("불러오기(setParticipants)와 전체 해제도 저장된다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a", "b"]));
    store.setParticipants(["a", "b"]);
    expect(loadSelection(storage, "s1", ["a", "b"])).toEqual(["a", "b"]);

    store.clearAllParticipants();
    expect(loadSelection(storage, "s1", ["a", "b"])).toEqual([]);
  });

  it("24시간이 지나면 복원되지 않는다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a"]));
    store.toggleParticipant("a");

    vi.setSystemTime(new Date(Date.now() + 24 * HOUR));
    simulateReload();
    useSquadStore.getState().setSquad(makeSquad("s1", ["a"]));

    expect(useSquadStore.getState().selectedParticipants).toEqual([]);
  });

  it("복원만으로는 만료 시각이 연장되지 않는다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a"]));
    store.toggleParticipant("a");

    // 20시간 뒤 앱을 열어 복원 (선택은 건드리지 않음)
    vi.setSystemTime(new Date(Date.now() + 20 * HOUR));
    simulateReload();
    useSquadStore.getState().setSquad(makeSquad("s1", ["a"]));
    expect(useSquadStore.getState().selectedParticipants).toEqual(["a"]);

    // 처음 저장한 시각 기준 25시간 뒤에는 사라져야 한다
    vi.setSystemTime(new Date(Date.now() + 5 * HOUR));
    simulateReload();
    useSquadStore.getState().setSquad(makeSquad("s1", ["a"]));
    expect(useSquadStore.getState().selectedParticipants).toEqual([]);
  });

  it("다른 동호회의 선택은 복원되지 않는다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a"]));
    store.toggleParticipant("a");

    simulateReload();
    useSquadStore.getState().setSquad(makeSquad("s2", ["a"]));

    expect(useSquadStore.getState().selectedParticipants).toEqual([]);
  });

  it("명단에서 삭제된 멤버는 복원되지 않는다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a", "b"]));
    store.setParticipants(["a", "b"]);

    simulateReload();
    useSquadStore.getState().setSquad(makeSquad("s1", ["a"]));

    expect(useSquadStore.getState().selectedParticipants).toEqual(["a"]);
  });

  it("같은 동호회를 다시 불러와도(실시간 갱신) 현재 선택이 유지된다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a", "b", "c"]));
    store.setParticipants(["a", "b"]);

    useSquadStore.getState().setSquad(makeSquad("s1", ["a", "b", "c"]));

    expect(useSquadStore.getState().selectedParticipants).toEqual(["a", "b"]);
  });

  it("멤버를 삭제하면 선택에서도 빠지고 저장값도 갱신된다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a", "b"]));
    store.setParticipants(["a", "b"]);

    useSquadStore.getState().removeMember("b");

    expect(loadSelection(storage, "s1", ["a", "b"])).toEqual(["a"]);
  });

  it("clearSquad(로그아웃·나가기)를 하면 저장값도 지워진다", () => {
    const store = useSquadStore.getState();
    store.setSquad(makeSquad("s1", ["a"]));
    store.toggleParticipant("a");

    useSquadStore.getState().clearSquad();
    useSquadStore.getState().setSquad(makeSquad("s1", ["a"]));

    expect(useSquadStore.getState().selectedParticipants).toEqual([]);
  });

  it("저장소를 쓸 수 없어도 선택 동작은 정상이다", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("접근 불가");
      },
      setItem: () => {
        throw new Error("접근 불가");
      },
      removeItem: () => {
        throw new Error("접근 불가");
      },
    });

    const store = useSquadStore.getState();
    expect(() => store.setSquad(makeSquad("s1", ["a"]))).not.toThrow();
    expect(() => useSquadStore.getState().toggleParticipant("a")).not.toThrow();
    expect(useSquadStore.getState().selectedParticipants).toEqual(["a"]);
  });
});
