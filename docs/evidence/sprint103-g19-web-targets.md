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

The axe browser suite now waits for the transient boot skeleton to detach and
checks the hydrated page. Root-level offline, embedding, and profile-error
banners have named `region` landmarks. Axe waits for the app skeleton to detach,
then audits `/`, login, study, and quiz across the 360, 390, 768, and 1280 px
viewport set. All **48 Playwright cases passed with zero axe violations**.

Scope remains partial: the axe suite covers four route surfaces, not every
learner route; the 44 px target test covers visible login controls only. Native
iOS/Android touch targets and assistive-technology review remain open.
