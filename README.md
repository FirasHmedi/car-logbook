# Car Logbook (Carnet d’entretien)

A simple maintenance logbook for your vehicles, with reminders by date or by mileage.
Android app, offline, open source. French and English.

[Version française](README.fr.md)

| Vehicles | Vehicle | New service | New reminder |
| --- | --- | --- | --- |
| <img src="docs/screenshots/android/en-vehicles.png" width="200" alt="Vehicles"> | <img src="docs/screenshots/android/en-vehicle.png" width="200" alt="Vehicle"> | <img src="docs/screenshots/android/en-new-service.png" width="200" alt="New service"> | <img src="docs/screenshots/android/en-new-reminder.png" width="200" alt="New reminder"> |

| French | French, dark mode | Vehicles (French) | Notification permission |
| --- | --- | --- | --- |
| <img src="docs/screenshots/android/fr-vehicle.png" width="200" alt="Véhicule"> | <img src="docs/screenshots/android/fr-vehicle-dark.png" width="200" alt="Mode sombre"> | <img src="docs/screenshots/android/fr-vehicles.png" width="200" alt="Véhicules"> | <img src="docs/screenshots/android/en-notification-permission.png" width="200" alt="Notification permission"> |

*Screenshots from the Android emulator of the CI (API 34, 1080×2400), with sample data typed through the app.*

## Features

- Several vehicles, each with a name and its current mileage (km).
- Maintenance entries: oil change, tyres, brakes, inspection (MOT), battery or other, with date, mileage,
  optional cost and notes.
- Reminders by date and/or by mileage, e.g. an oil change every 15,000 km or 12 months, whichever comes first.
  Status: OK, due soon (within 30 days or 1,000 km) or overdue. Each new entry of the same type starts the count again.
- Optional notification on a reminder's due date (local notification). The permission is asked only when you
  turn a notification on. Mileage-based reminders are followed in the app.
- The app asks you to update the mileage when it has not changed for 30 days.
- Light and dark theme, numbers, dates and currency in the phone's format.

## Privacy

No data leaves the phone. No account, no ads, no analytics, no network access (the Android `INTERNET`
permission is removed). Data is stored in a local SQLite database. See [PRIVACY.md](PRIVACY.md).

## Build locally

Requirements: Node 22, and for an APK, JDK 17 and the Android SDK.

```sh
npm ci
npm run typecheck && npm run lint && npm test
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

The APK in `android/app/build/outputs/apk/release/` is signed with the debug key of the template:
fine for testing, not for the Play Store. The GitHub Actions workflow (`.github/workflows/android.yml`)
runs the checks, builds the APK, takes emulator screenshots in English and French (and fails if the app
crashes) and attaches the APK to a release on `v*` tags.

`npm run web` starts a web preview that uses sample data kept in memory (nothing is saved).

Stack: Expo SDK 58, React Native, TypeScript, Expo Router, expo-sqlite, expo-notifications.
The due-date logic lives in `src/lib/` and is covered by Jest tests. The icon is drawn by `scripts/make-icons.py`.

iOS is not tested.

## License

[MIT](LICENSE) © 2026 Firas Hmedi
