# Task List: 경기 날 참석자 세팅 간소화 V1

계획: `tasks/plan.md` · 명세: `SPEC.md` · 브랜치: `feat/attendee-setup-v1`

공통 완료 조건(모든 작업): `npm test`, `npm run lint`, `npm run build` 통과. 요청 범위 밖은 수정하지 않는다. 작업 단위로 커밋한다.
공통 주의: 수동 확인 중 팀 배정 **저장 버튼을 누르지 않는다**(개발 서버도 Production DB를 쓴다).

---

## Task 1: 출석 빈도 정렬 + 직전 경기 참가자 추출

**Description:** 목록 정렬과 "지난 경기 불러오기"가 쓸 순수 함수를 만든다. 테스트를 먼저 쓴다.

**Acceptance criteria:**
- [ ] `sortMembersByAttendance(members, history)`: 출석 횟수 내림차순, 동률은 이름순(`localeCompare` ko). 같은 이력 안의 중복은 1회로 센다. 이력에 없는 멤버는 0회.
- [ ] `getLastParticipantIds(history, memberIds)`: 가장 최근 경기일의 참가자 id를 반환한다. 같은 날 전·후반 기록은 합집합. 정회원(`!isMercenary`)만, 현재 명단(`memberIds`)에 있는 id만. 이력이 비면 빈 배열.
- [ ] 이력의 배열 순서에 의존하지 않는다(오름차순·내림차순 모두 같은 결과).

**Verification:**
- [ ] 먼저 실패하는 테스트를 확인한 뒤 통과시킨다: `npx vitest run src/lib/participantSelection.test.ts`
- [ ] 전체: `npm test` (기존 12개 포함 통과)
- [ ] 테스트 케이스: 이력 없음 / 동률 / 명단에서 삭제된 멤버 / 같은 날 전·후반 / 용병 포함 / 이력 순서 뒤섞임 / 비활성 멤버

**Dependencies:** None

**Files likely touched:**
- `src/lib/participantSelection.ts` (신규)
- `src/lib/participantSelection.test.ts` (신규)

**Estimated scope:** Small (2 files)

---

## Task 2: 선택 저장·복원·만료

**Description:** 선택을 동호회별로 저장하고 24시간 뒤 만료하는 순수 함수를 만든다. 저장소와 시계를 인자로 주입한다.

**Acceptance criteria:**
- [ ] `saveSelection(storage, squadId, ids, now)`와 `loadSelection(storage, squadId, validIds, now)`가 있다.
- [ ] 저장 후 24시간이 지나면 `loadSelection`이 빈 배열을 반환한다. 24시간 이내면 복원한다.
- [ ] 다른 동호회의 저장값은 읽지 않는다. 저장값이 깨진 JSON이어도 예외 없이 빈 배열을 반환한다.
- [ ] 명단에 없는 id는 복원 결과에서 제외한다.
- [ ] `storage`가 없거나 접근이 막혀도(사생활 보호 모드 등) 예외 없이 동작한다.

**Verification:**
- [ ] 먼저 실패하는 테스트를 확인한 뒤 통과시킨다: `npx vitest run src/lib/selectionStorage.test.ts`
- [ ] 전체: `npm test`
- [ ] 테스트 케이스: 정상 왕복 / 24시간 경계(직전·직후) / 다른 동호회 / 깨진 값 / 명단에 없는 id / 저장소 예외

**Dependencies:** None

**Files likely touched:**
- `src/lib/selectionStorage.ts` (신규)
- `src/lib/selectionStorage.test.ts` (신규)

**Estimated scope:** Small (2 files)

---

## Checkpoint: Tasks 1-2
- [ ] `npm test` 통과, 린트·빌드 통과 (결과를 그대로 보고)
- [ ] 사용자 확인 후 Phase 2 진행

---

## Task 3: 한 화면 목록 + 빈도 정렬

**Description:** 참석 현황 목록의 가로 페이지(6명씩)를 없애고 명단 전체를 세로 스크롤로 보여 준다. T1의 정렬을 적용한다. 이번 변경으로 쓸모없어지는 가로 페이지 코드를 함께 지운다.

**Acceptance criteria:**
- [ ] 명단 전체가 페이지 없이 세로 목록으로 보인다. 스와이프·점 인디케이터가 없다.
- [ ] 목록 순서가 출석 빈도순(동률 이름순)이고, 탭해도 순서가 바뀌지 않는다.
- [ ] 카드 탭으로 선택·해제가 기존처럼 동작한다. "전체 선택/해제"와 이름 검색이 유지된다.
- [ ] 이번 변경으로 쓰이지 않게 된 `scrollRef`, `activePage`, 드래그 핸들러, `playerChunks`, 점 인디케이터 코드만 제거한다. 팀 결과의 스크롤 코드는 그대로다.
- [ ] 390px 폭에서 카드가 잘리지 않고 탭 영역이 충분하다.

**Verification:**
- [ ] `npm run lint`, `npm run build` 통과 (미사용 변수 경고 없음)
- [ ] 수동(사용자): 폰 폭에서 목록이 한 번에 스크롤되고, 선택이 정상 동작하며, 스와이프가 남아 있지 않은지. 저장 버튼은 누르지 않는다.

**Dependencies:** Task 1

**Files likely touched:**
- `src/pages/DivisionPage.tsx`

**Estimated scope:** Small (1 file, 다만 큰 파일이라 diff를 작게 유지)

---

## Task 4: 선택 요약 칩

**Description:** 목록 위쪽에 선택된 사람을 칩으로 보여 준다. 칩을 탭하면 해제된다. 총무가 긴 목록을 스크롤하지 않고 확인·제외할 수 있다.

**Acceptance criteria:**
- [ ] 선택된 정회원이 이름 칩으로 보이고, 개수가 함께 표시된다.
- [ ] 칩을 탭하면 선택이 해제되고 목록 카드도 같이 해제 표시된다.
- [ ] 선택이 없으면 칩 영역은 비어 있음을 알리는 짧은 문구만 보인다.
- [ ] 칩 영역이 길어져도 화면을 과하게 차지하지 않는다(최대 높이 후 내부 스크롤).
- [ ] 새 컴포넌트는 `DivisionPage.tsx`에 로직을 더 쌓지 않는다.

**Verification:**
- [ ] `npm run lint`, `npm run build` 통과
- [ ] 수동(사용자): 15명 선택 시 칩이 화면에 맞게 보이는지, 칩 탭으로 해제되는지, 목록과 동기화되는지.

**Dependencies:** Task 3

**Files likely touched:**
- `src/components/division/SelectedParticipantsBar.tsx` (신규)
- `src/pages/DivisionPage.tsx`

**Estimated scope:** Small (2 files)

---

## Task 5: 지난 경기 참가자 불러오기

**Description:** 버튼 한 번으로 직전 팀 배정의 참가자(정회원)를 선택 상태로 채운다. 기존 선택이 있으면 확인창을 띄운다. 겹침이 클 때 쓰는 보조 기능이다.

**Acceptance criteria:**
- [ ] "지난 경기 불러오기" 버튼이 선택 영역 근처에 있고, 이력이 없으면 비활성이다.
- [ ] 누르면 `getLastParticipantIds`의 결과로 선택이 바뀐다. 명단에 없는 사람은 제외된다.
- [ ] 기존 선택이 있으면 "현재 선택을 지난 경기 참가자로 바꿀까요?" 확인창이 뜬다. 선택이 비어 있으면 바로 채운다.
- [ ] 용병은 복원하지 않는다. 불러온 인원 수를 사용자에게 보여 준다(예: "15명을 불러왔어요").
- [ ] 불러온 뒤 개별 추가·제외가 정상 동작한다.

**Verification:**
- [ ] `npm run lint`, `npm run build` 통과
- [ ] 수동(사용자): 이력이 있는 동호회에서 불러오기 → 인원 수·칩 확인 → 몇 명 고치기. 기존 선택이 있을 때 확인창이 뜨는지. 저장 버튼은 누르지 않는다.

**Dependencies:** Task 1, Task 4

**Files likely touched:**
- `src/pages/DivisionPage.tsx`

**Estimated scope:** Small (1 file)

---

## Checkpoint: Tasks 3-5
- [ ] `npm test`, `npm run lint`, `npm run build` 통과
- [ ] 사용자가 폰 폭(390px)에서 목록·칩·불러오기를 확인
- [ ] 사용자 확인 후 Phase 3 진행

---

## Task 6: 선택 유지를 squadStore에 연결

**Description:** 선택 변경 시 저장하고, 동호회가 로드될 때 복원한다. 24시간이 지났거나 다른 동호회면 복원하지 않는다.

**Acceptance criteria:**
- [ ] 선택·해제·전체 선택·전체 해제·멤버 삭제 시 변경된 선택이 저장된다.
- [ ] 동호회 로드(`setSquad`) 시 `loadSelection`으로 복원한다. 명단에 없는 id는 복원하지 않는다.
- [ ] `clearSquad`/`clearAllData`로 선택을 비울 때 저장값도 지워진다.
- [ ] 새로고침하거나 앱을 닫았다 열어도 24시간 이내면 선택이 유지된다.
- [ ] 저장소 접근이 막혀도 앱이 정상 동작한다.

**Verification:**
- [ ] `npm test` (저장·복원 연동을 확인하는 스토어 테스트 포함)
- [ ] `npm run lint`, `npm run build`
- [ ] 수동(사용자): 선택 후 새로고침 → 복원. 다른 동호회 계정이나 24시간 경과(저장값 시각을 조작해서 확인)는 복원 안 됨.

**Dependencies:** Task 2

**Files likely touched:**
- `src/stores/squadStore.ts`
- `src/stores/squadStore.test.ts` (신규)

**Estimated scope:** Small (2 files)

---

## Task 7: 문서 갱신과 PR

**Description:** 변경 내용을 문서에 반영하고 PR을 연다. PR은 승인 후에만 병합한다.

**Acceptance criteria:**
- [ ] `README.md`의 "사용 방법"에 참석 선택 흐름(한 화면 목록, 불러오기, 선택 유지)이 반영된다.
- [ ] `SPEC.md` Status를 `implemented`로 바꾸고, 실제 결과와 달라진 점을 적는다.
- [ ] 알려진 한계를 기록한다: 저장된 선택이 오늘 경기 RSVP 자동 로드를 막을 수 있음, 용병은 불러오기에서 복원되지 않음.
- [ ] 명세 `Out of Scope`의 "조사 중 발견한 부수 문제"가 후속 이슈 후보로 남아 있다.
- [ ] 브랜치를 push하고 PR을 연다. 본문에 `SPEC.md` 성공 기준 충족 여부를 적는다.

**Verification:**
- [ ] `npm test`, `npm run lint`, `npm run build` 최종 통과
- [ ] Vercel 미리보기 배포가 성공했는지 확인
- [ ] 사용자(또는 총무)가 미리보기에서 한 번 써 본다

**Dependencies:** Task 5, Task 6

**Files likely touched:**
- `README.md`
- `SPEC.md`
- `tasks/todo.md`

**Estimated scope:** Small (3 files)

---

## Checkpoint: 완료
- [ ] SPEC.md 성공 기준 6개 충족 (6번은 총무 의견)
- [ ] 사용자 승인 후 `main` 병합, Production 배포 확인
