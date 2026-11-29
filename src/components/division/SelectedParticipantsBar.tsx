import type { IMember } from "@/types";

interface ISelectedParticipantsBarProps {
  members: IMember[];
  onRemove: (id: string) => void;
}

// 선택된 정회원을 칩으로 보여 주고, 탭하면 선택을 해제한다.
export function SelectedParticipantsBar({ members, onRemove }: ISelectedParticipantsBarProps) {
  return (
    <div
      className="mx-6 mb-4 rounded-2xl p-3"
      style={{ background: "rgba(13,242,62,0.05)", border: "1px solid rgba(13,242,62,0.15)" }}
    >
      {members.length === 0 ? (
        <p className="text-xs text-white/40 text-center py-1">아래 목록에서 오늘 참석할 사람을 골라주세요</p>
      ) : (
        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onRemove(m.id)}
              aria-label={`${m.name} 선택 해제`}
              className="flex items-center gap-1 min-h-[36px] pl-3 pr-2 rounded-full text-sm font-bold text-white active:scale-95 transition-all"
              style={{ background: "rgba(13,242,62,0.12)", border: "1px solid rgba(13,242,62,0.4)" }}
            >
              <span>{m.name}</span>
              <span className="material-icons text-[16px] text-white/50">close</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
