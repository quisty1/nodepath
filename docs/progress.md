# Nodepath execution ledger

Plan: docs/superpowers/plans/2026-10-25-nodepath.md
User explicitly requested implementation of the approved plan. Execute inline; no additional plan approval needed.
Task 1: in progress. Site ID persisted. Vinext portable scaffold prepared.
Installer initially rejected stale starter package-lock after adding required dependencies; regenerated lock without scripts, then reran supported installer.

Task 1: runtime gate passed at hosted URL in native Chrome. Node v22.22.3, NestJS compilation, PGlite commit+rollback and HTTP Supertest all passed (NODEPATH_SMOKE_OK).
Ruling: set isolation headers at Worker response boundary in addition to next.config — deployed Vinext did not apply the config headers; direct Worker headers verified on hosted HTTP response.
Task 2: 32 lessons, 96 exercises, eight real coding tasks authored. XP dedupe, review scheduling, day/streak, backup validation unit tests pass.
Task 3: four cumulative missions implemented; local real compiler/test harness confirms each starter fails and each reference passes. Eight mini coding solutions pass actual compiler/tests. API readiness now awaits server-ready output.
Task 4: UI implemented; responsive/theming and user-flow QA in progress.

Final review: independent read-only review by fresh reviewer. No Critical findings; four Important findings fixed.
Final: fixed stale setup/process continuations — cancelled preparation/process acquisition tests RED→GREEN.
Final: fixed repeated review advancement and wrong→correct scheduling — one review attempt settles once; tomorrow reset retained, tests RED→GREEN.
Final: fixed import/editor overlap — app-level import gate unmounts editor views, blocks navigation/editing, serializes IndexedDB writes; write ordering test RED→GREEN and actual backup round-trip verified in browser.
Final: fixed code edits receiving old passing results — editor read-only during run plus source revision check; browser typing during test did not change source, aria-readonly=true.
Ruling: portable noble scrypt in student runtime — WebContainers crypto.scrypt throws unsupported runtime error; pure-JS scrypt output equals native Node scrypt. No change to algorithm taught or password verification behavior.
Ruling: execute HTTP client helper as a .cjs file — WebContainers inline module evaluation rejected request source; real file-based helper preserves JSON and passes HTTP echo test plus browser login/create/repeat verification.
GUI QA: all four references passed real WebContainer tests; final mission 19/19 checks. HTTP login returned token, create returned 201, repeated Idempotency-Key returned same task id. Draft reload and own predecessor snapshot carry-over passed. ZIP project and JSON backup downloads passed. Import restored all four stages; review wrong→correct remained due 2026-10-26, stage 0. Mini coding real test passed; repeated lesson completion kept XP unchanged at 210.
Responsive: DOM overflow checked at 320/390/768/1024/1440/1920 in both themes; scrollWidth equals viewport throughout. Visual checks included 320px light, 390px dark, 1440px both, profile 320px. Browser automation does not expose actual zoom; keyboard zoom shortcuts in IAB had no effect, so native 200% zoom is not claimed verified. Physical phone, Safari/Firefox and Edge-specific runs unavailable; primary hosted bootstrap was verified in native Chrome.
