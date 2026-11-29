import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import type { IMember } from "@/types";

interface IAddParticipantSheetProps {
  isOpen: boolean;
  onClose: () => void;
  // 시트를 연 순간의 미선택자 목록 (자주 참석한 순). 탭해도 행이 움직이지 않도록 고정된 목록이다.
  candidates: IMember[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}

// 아래에서 올라오는 시트. 탭하면 체크가 표시될 뿐 행은 제자리에 남고, 다시 탭하면 취소된다.
export function AddParticipantSheet({ isOpen, onClose, candidates, selectedIds, onToggle }: IAddParticipantSheetProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  useFocusTrap(dialogRef, isOpen);

  const close = () => {
    setQuery("");
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuery("");
        onClose();
      }
    };
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [isOpen, onClose]);

  const q = query.trim();
  const filtered = useMemo(
    () => (q ? candidates.filter((m) => m.name.includes(q)) : candidates),
    [candidates, q],
  );
  const addedCount = candidates.filter((m) => selectedIds.includes(m.id)).length;

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-lg flex items-end justify-center animate-fade-in"
      style={{ zIndex: 9999 }}
      onClick={close}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-participant-title"
        className="w-full max-w-md rounded-t-[2rem] flex flex-col"
        style={{
          background: "rgba(22,38,27,0.98)",
          border: "1px solid rgba(13,242,62,0.3)",
          maxHeight: "80vh",
          paddingBottom: "max(16px, env(safe-area-inset-bottom))",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h3 id="add-participant-title" className="text-base font-black text-white">
            사람 추가
            {addedCount > 0 && (
              <span className="ml-2 text-xs font-black text-primary">{addedCount}명 추가됨</span>
            )}
          </h3>
          {/* 첫 포커스가 이 버튼에 가서 폰에서 열자마자 키보드가 올라오지 않는다 */}
          <button
            type="button"
            onClick={close}
            className="min-h-[40px] px-4 rounded-xl text-sm font-black text-primary bg-primary/10 border border-primary/20 active:scale-95 transition-all"
          >
            완료
          </button>
        </div>

        <div className="px-6 pb-3 relative">
          <span className="material-icons absolute left-9 top-1/2 -translate-y-1/2 -mt-1.5 text-white/20 text-lg pointer-events-none">search</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름으로 검색"
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50 transition-all"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-2">
          {candidates.length === 0 ? (
            <p className="text-center text-white/40 py-8 text-sm">모든 사람이 이미 선택되어 있어요</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-white/40 py-8 text-sm">'{q}' 검색 결과가 없습니다</p>
          ) : (
            filtered.map((m) => {
              const isAdded = selectedIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onToggle(m.id)}
                  aria-pressed={isAdded}
                  className="w-full min-h-[52px] px-3 flex items-center gap-3 rounded-xl text-left transition-all"
                  style={isAdded ? { background: "rgba(13,242,62,0.1)" } : undefined}
                >
                  {m.avatarUrl ? (
                    <img alt={m.name} className="w-8 h-8 rounded-full object-cover border border-white/10" src={m.avatarUrl} />
                  ) : (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center border border-white/10" style={{ background: "rgba(13,242,62,0.2)" }}>
                      <span className="text-xs font-bold">{m.name.slice(1)}</span>
                    </div>
                  )}
                  <span className="flex-1 min-w-0 text-sm font-bold text-white truncate">{m.name}</span>
                  {m.positionKey && (
                    <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">{m.positionKey}</span>
                  )}
                  <span className={`material-icons text-xl ${isAdded ? "text-primary" : "text-white/30"}`}>
                    {isAdded ? "check_circle" : "radio_button_unchecked"}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
