# Hydra localization

Turkish and English translations with a persisted language preference.

- The default `system` preference uses Turkish only when the primary device
  language is Turkish; all other languages fall back to English.
- `tr` and `en` explicitly override the device language. The setting is stored
  separately under `hydra-language`, independently of profile and hydration data.
- Startup waits for preference hydration to avoid briefly showing the wrong language.
- Screens use `useTranslation()`; notifications use `t()` outside React and are
  rescheduled when the language changes. Android device-language changes are
  refreshed when the app returns to the foreground.
- Translation keys are Turkish source strings. Keep dynamic values in `{0}`
  placeholders and never translate user-entered names or city names.
- Native permission translations live in `locales/`. Native app icons and the
  new localization module require a new build; no build was run for this change.

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npx expo-doctor`.
