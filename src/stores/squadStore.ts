import { create } from "zustand";
import { saveSelection, loadSelection, clearSelection } from "@/lib/selectionStorage";
import type { ISquad, IMember } from "@/types";

// 접근이 막힌 환경(사생활 보호 모드 등)에서도 앱이 멈추지 않게 null 로 돌려준다.
const getStorage = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

interface ISquadStore {
  squad: ISquad | null;
  selectedParticipants: string[];
  isLoading: boolean;
  error: string | null;
  setSquad: (squad: ISquad) => void;
  clearSquad: () => void;
  updateSquadName: (name: string) => void;
  updateSquadLogo: (logoUrl: string | null) => void;
  addMember: (member: IMember) => void;
  removeMember: (id: string) => void;
  updateMember: (id: string, updates: Partial<IMember>) => void;
  toggleParticipant: (id: string) => void;
  setParticipants: (ids: string[]) => void;
  selectAllParticipants: () => void;
  clearAllParticipants: () => void;
  clearAllData: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useSquadStore = create<ISquadStore>()((set, get) => ({
  squad: null,
  selectedParticipants: [],
  isLoading: false,
  error: null,

  // 다른 동호회로 바뀌었거나 선택이 비어 있으면 저장된 선택을 복원한다.
  // 같은 동호회를 다시 불러올 때(실시간 갱신 등)는 현재 선택을 그대로 둔다.
  setSquad: (squad) =>
    set((state) => {
      const shouldRestore =
        state.squad?.id !== squad.id || state.selectedParticipants.length === 0;
      return {
        squad,
        error: null,
        ...(shouldRestore && {
          selectedParticipants: loadSelection(
            getStorage(),
            squad.id,
            squad.members.map((m) => m.id),
          ),
        }),
      };
    }),

  // 로그아웃·동호회 나가기 등에서만 호출되므로 저장된 선택도 함께 지운다.
  clearSquad: () => {
    const id = get().squad?.id;
    if (id) clearSelection(getStorage(), id);
    set({ squad: null, selectedParticipants: [] });
  },

  updateSquadName: (name) =>
    set((state) => ({
      squad: state.squad ? { ...state.squad, name } : null,
    })),

  updateSquadLogo: (logoUrl) =>
    set((state) => ({
      squad: state.squad ? { ...state.squad, logoUrl } : null,
    })),

  addMember: (member) =>
    set((state) => ({
      squad: state.squad
        ? {
            ...state.squad,
            members: [...state.squad.members, member],
          }
        : null,
    })),

  removeMember: (id) =>
    set((state) => ({
      squad: state.squad
        ? {
            ...state.squad,
            members: state.squad.members.filter((m) => m.id !== id),
          }
        : null,
      selectedParticipants: state.selectedParticipants.filter(
        (pid) => pid !== id
      ),
    })),

  updateMember: (id, updates) =>
    set((state) => ({
      squad: state.squad
        ? {
            ...state.squad,
            members: state.squad.members.map((m) =>
              m.id === id ? { ...m, ...updates } : m
            ),
          }
        : null,
    })),

  toggleParticipant: (id) =>
    set((state) => ({
      selectedParticipants: state.selectedParticipants.includes(id)
        ? state.selectedParticipants.filter((pid) => pid !== id)
        : [...state.selectedParticipants, id],
    })),

  setParticipants: (ids) => set({ selectedParticipants: ids }),

  selectAllParticipants: () =>
    set((state) => ({
      selectedParticipants: state.squad?.members.map((m) => m.id) || [],
    })),

  clearAllParticipants: () => set({ selectedParticipants: [] }),

  clearAllData: () => {
    const id = get().squad?.id;
    if (id) clearSelection(getStorage(), id);
    set({
      squad: null,
      selectedParticipants: [],
    });
  },

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),
}));

// 선택이 바뀔 때마다 동호회별로 저장한다.
// 동호회가 바뀐 변경(복원 포함)은 저장하지 않는다 — 복원만으로 24시간 만료가 연장되면 안 된다.
useSquadStore.subscribe((state, prev) => {
  if (state.selectedParticipants === prev.selectedParticipants) return;
  if (!state.squad || state.squad.id !== prev.squad?.id) return;
  saveSelection(getStorage(), state.squad.id, state.selectedParticipants);
});
