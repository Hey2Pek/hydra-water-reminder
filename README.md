<div align="center">

<img src="assets/branding/hydra-icon.png" width="96" alt="Hydra icon" />

# Hydra: Water Reminder

A bilingual (English / Turkish) water-intake tracker with smart reminders, built with React Native and Expo.

[![App Store](https://img.shields.io/badge/App_Store-Download-0D96F6?logo=apple&logoColor=white)](https://apps.apple.com/tr/app/hydra/id6776209975)
![Expo](https://img.shields.io/badge/Expo_SDK_57-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native_0.86-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)

</div>

## Features

- **Personal daily goal:** onboarding builds an editable starting goal from body weight, daily activity and sleep schedule.
- **Quick logging:** one-tap 100 / 250 / 500 ml presets plus custom amounts.
- **Smart reminders:** local notifications planned around the day's intake and goal; they stop once the goal is reached and never pile missed amounts into the last hours.
- **Exercise logging:** optional, user-confirmed goal increase after workouts.
- **Weather awareness:** optional location for current weather and hot-weather tips (Open-Meteo); no background tracking.
- **Streaks and badges:** weekly progress, streak tracking and collectible water badges.
- **Units and schedules:** metric or imperial units, and separate weekend reminder schedules.
- **Widgets:** iOS home-screen widgets kept in sync with the app.
- **Privacy first:** no account and no backend; all data stays on the device.
- **Native look:** Liquid Glass surfaces on supported iOS devices, with readable fallbacks elsewhere.

## Tech stack

| Area | Tools |
| --- | --- |
| App | Expo SDK 57, React Native 0.86, React 19, Expo Router |
| State and storage | Zustand, AsyncStorage (versioned migrations) |
| Platform | Expo Notifications, Expo Location, Expo UI, home-screen widgets |
| Data | Open-Meteo weather API |
| Quality | TypeScript, ESLint, Jest |

## Project structure

```
src/
  app/            Expo Router screens (onboarding, tabs, modals)
  components/     Reusable UI components
  core/           Notifications, weather, location and privacy logic
  store/          Zustand store and storage migrations
  i18n/           English and Turkish translations
  design-system/  Theme tokens
__tests__/        Unit and UI tests
```

## Running locally

```sh
npm ci
npm start          # Expo dev server
npm run typecheck
npm run lint
npm test
```

Native module or permission changes require a new native build.

## Documentation

- [Exercise water plan](docs/EXERCISE_WATER_PLAN.md)
- [Release guide](docs/RELEASING.md)
- [Detailed behaviour notes (Turkish)](docs/README.tr.md)

## Disclaimer

Hydra's goals are habit targets, not medical advice. Follow a healthcare professional's guidance, especially with fluid restrictions.

## License

Copyright (c) 2026 Emirhan Güler. All rights reserved. The source is shared for portfolio and review purposes; see [LICENSE](LICENSE).
