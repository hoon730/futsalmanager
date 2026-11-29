import { describe, it, expect } from "vitest";
import { saveSelection, loadSelection, clearSelection } from "./selectionStorage";

// 실제 localStorage 대신 쓰는 메모리 저장소
const makeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    raw: data,
  };
};

const HOUR = 60 * 60 * 1000;
const T0 = new Date("2026-06-12T03:00:00Z").getTime();

describe("saveSelection / loadSelection", () => {
  it("저장한 선택을 그대로 복원한다", () => {
    const storage = makeStorage();

    saveSelection(storage, "s1", ["a", "b", "c"], T0);
    const result = loadSelection(storage, "s1", ["a", "b", "c", "d"], T0 + HOUR);

    expect(result).toEqual(["a", "b", "c"]);
  });

  it("저장 후 24시간이 지나기 직전까지는 복원한다", () => {
    const storage = makeStorage();
    saveSelection(storage, "s1", ["a"], T0);

    expect(loadSelection(storage, "s1", ["a"], T0 + 24 * HOUR - 1)).toEqual(["a"]);
  });

  it("저장 후 24시간이 지나면 빈 배열이다", () => {
    const storage = makeStorage();
    saveSelection(storage, "s1", ["a"], T0);

    expect(loadSelection(storage, "s1", ["a"], T0 + 24 * HOUR)).toEqual([]);
  });

  it("다른 동호회의 선택은 읽지 않는다", () => {
    const storage = makeStorage();
    saveSelection(storage, "s1", ["a"], T0);

    expect(loadSelection(storage, "s2", ["a"], T0)).toEqual([]);
  });

  it("현재 명단에 없는 id는 복원하지 않는다", () => {
    const storage = makeStorage();
    saveSelection(storage, "s1", ["a", "b", "c"], T0);

    // b는 명단에서 삭제된 상황
    expect(loadSelection(storage, "s1", ["a", "c"], T0)).toEqual(["a", "c"]);
  });

  it("저장된 값이 깨진 JSON이어도 빈 배열을 돌려준다", () => {
    const storage = makeStorage();
    storage.setItem("futsal:selected-participants:s1", "{깨진 값");

    expect(loadSelection(storage, "s1", ["a"], T0)).toEqual([]);
  });

  it("저장된 값의 모양이 예상과 달라도 빈 배열을 돌려준다", () => {
    const storage = makeStorage();
    storage.setItem(
      "futsal:selected-participants:s1",
      JSON.stringify({ ids: "문자열", savedAt: "어제" }),
    );

    expect(loadSelection(storage, "s1", ["a"], T0)).toEqual([]);
  });

  it("빈 선택도 저장하면 이전 선택이 남지 않는다", () => {
    const storage = makeStorage();
    saveSelection(storage, "s1", ["a"], T0);

    saveSelection(storage, "s1", [], T0 + HOUR);

    expect(loadSelection(storage, "s1", ["a"], T0 + HOUR)).toEqual([]);
  });
});

describe("clearSelection", () => {
  it("해당 동호회의 저장값만 지운다", () => {
    const storage = makeStorage();
    saveSelection(storage, "s1", ["a"], T0);
    saveSelection(storage, "s2", ["b"], T0);

    clearSelection(storage, "s1");

    expect(loadSelection(storage, "s1", ["a"], T0)).toEqual([]);
    expect(loadSelection(storage, "s2", ["b"], T0)).toEqual(["b"]);
  });
});

describe("저장소를 쓸 수 없을 때", () => {
  const brokenStorage = {
    getItem: () => {
      throw new Error("접근 불가");
    },
    setItem: () => {
      throw new Error("접근 불가");
    },
    removeItem: () => {
      throw new Error("접근 불가");
    },
  };

  it("저장·복원·삭제가 예외 없이 동작한다", () => {
    expect(() => saveSelection(brokenStorage, "s1", ["a"], T0)).not.toThrow();
    expect(loadSelection(brokenStorage, "s1", ["a"], T0)).toEqual([]);
    expect(() => clearSelection(brokenStorage, "s1")).not.toThrow();
  });

  it("저장소가 없어도(null) 예외 없이 동작한다", () => {
    expect(() => saveSelection(null, "s1", ["a"], T0)).not.toThrow();
    expect(loadSelection(null, "s1", ["a"], T0)).toEqual([]);
    expect(() => clearSelection(null, "s1")).not.toThrow();
  });
});
