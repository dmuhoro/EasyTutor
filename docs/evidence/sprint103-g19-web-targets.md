# Sprint 103 — G-19 web target sizing evidence

Date: 2026-12-02

The shared web stylesheet now applies `min-width` and `min-height` of 44 CSS px
to links, buttons, and form controls. The CSS uses an enforced minimum so
NativeWind utility classes cannot reduce the target. The native React Native
surface is not covered by this CSS policy.

The Playwright desktop interaction check loads the actual exported `/login`
route at 1280×800, collects every visible link, button, and form control, and
asserts both dimensions are at least 44 px. It also checks hover, keyboard
focus, and horizontal overflow. Result: 1/1 passed.

Scope remains partial: this proof does not measure other learner routes or
native iOS/Android touch targets. The one moderate axe landmark finding is not
closed by the sizing rule and remains open pending a fresh route-level scan and
safe DOM landmark remediation.
