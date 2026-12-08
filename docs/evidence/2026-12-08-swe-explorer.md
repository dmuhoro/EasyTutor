# Evidence — 2026-12-08 — SWE explorer cross-link (Sprint 123)

Spec: `sprints/sprint_122_swe_explorer_crosslink.md` (backlog D1: SWE stays
`UNI-SWE-*` under `university`; cross-link into the `knowledge_explorer`
free-form rail; no new portal; governed reads only).
Impl: `sprints/sprint_123_swe_explorer_impl.md`.

## Production diff

`screens/explore.tsx` `renderSubject.onPress` — single conditional added:

```tsx
if (item.id.startsWith('UNI-SWE-')) {
  router.push({ pathname: '/swe/drill', params: { subjectId: item.id } });
  return;
}
router.push({ pathname: '/study', params: { subjectId: item.id } });
```

Recorded choice: `/swe/drill` (spec-preferred; drill owns pack + governed
reviews). No other production file changed.

## Observed gate output (this session, unpushed working tree)

- `npm run typecheck` → `tsc --noEmit`, no output (0 errors).
- `node scripts/architecture/validate_boundaries.js` →
  `[AUDIT PASSED] No architecture violations found.`
- `npm run lint` → `0 errors, 152 warnings` (pre-existing; isolated run on
  `screens/explore.tsx` + new test: clean).
- `npx vitest run tests/screens/explore-swe-crosslink.test.tsx
  tests/screens/swe-drill.test.tsx tests/screens/universitySweQuiz.test.tsx`
  → `Test Files 3 passed (3)`, `Tests 7 passed (7)`:
  `explore-swe-crosslink` 3/3, `swe-drill` 3/3, `universitySweQuiz` 1/1.

## Negative controls observed

- Pre-change routing (SWE → `/study`) fails the new drill-route assertion
  (red→green by the single-conditional edit).
- Source scan in-test: no `supabase`/`createClient`,
  no `governedQueries|governedWrites|taxonomyGuards`, no
  `knowledge_explorer` string in `screens/explore.tsx`.
- `lib/sweReview.ts` still pins `const SWE_PORTAL: PortalType =
  'university'` with all review reads/writes via `portalType: SWE_PORTAL`.

No hosted writes, no device, no secrets. Commit holds impl + tests + docs;
push is owner-gated.
