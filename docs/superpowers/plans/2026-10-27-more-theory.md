# Nodepath: more theory implementation plan

Approved spec: user plan dated 2026-10-27. Expand 32 lessons to five authored theory blocks (60–100 Russian prose words, concrete example, two fast questions each). Exactly 320 theory exercises plus eight existing code exercises; keep all existing exercise and lesson IDs. Backend starts from fundamentals for an experienced frontend developer. Preserve XP, completed lessons, reviews, drafts and backup compatibility. Existing completed lessons get an additions badge and resume action. Dynamic lesson progression, all-material reading mode, save each correct answer, keyboard and responsive light/dark UI. Publish to existing owner-private Site.

## Tasks
1. Content contract and progression: tests RED→GREEN; typed TheoryBlock, append authored content with stable legacy IDs, progression by ID, 320 theory/8 code validation.
2. Authored curriculum: official-source research and content for eight modules, five blocks per lesson, distinct practical questions with explanations; validate structure and original IDs.
3. Lesson UI and compatibility: interleaved blocks, full reading mode, correct resume, dynamic counts, completed additions badges, no XP duplication; backup regressions.
4. Verification: tests/typecheck/build, browser flows and responsive themes/keyboard/200% zoom, fresh final review, same private Sites deployment.

## Decisions
- Use the existing dedicated Sites checkout on a feature branch; no new checkout or dependencies needed.
- Content researchers supply isolated JSON drafts only. Main agent owns production integration and UI. Existing code exercises retain original IDs and stay after all theory questions.
- Record completion remains authoritative for historic XP. Missing answers on completed lessons represent optional additions; new incomplete lessons require all questions.
