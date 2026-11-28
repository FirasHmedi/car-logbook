# Carnet d’entretien (Car Logbook)

Un carnet d’entretien simple pour vos véhicules, avec des rappels par date ou par kilométrage.
App Android, hors ligne, open source. En français et en anglais.

[English version](README.md)

| Véhicules | Véhicule | Nouvel entretien | Nouveau rappel |
| --- | --- | --- | --- |
| <img src="docs/screenshots/android/fr-vehicles.png" width="200" alt="Véhicules"> | <img src="docs/screenshots/android/fr-vehicle.png" width="200" alt="Véhicule"> | <img src="docs/screenshots/android/fr-new-service.png" width="200" alt="Nouvel entretien"> | <img src="docs/screenshots/android/fr-new-reminder.png" width="200" alt="Nouveau rappel"> |

| Mode sombre | Kilométrage | Autorisation de notification | Anglais |
| --- | --- | --- | --- |
| <img src="docs/screenshots/android/fr-vehicle-dark.png" width="200" alt="Mode sombre"> | <img src="docs/screenshots/android/fr-mileage.png" width="200" alt="Kilométrage"> | <img src="docs/screenshots/android/fr-notification-permission.png" width="200" alt="Autorisation de notification"> | <img src="docs/screenshots/android/en-vehicle.png" width="200" alt="Vehicle"> |

*Captures de l’émulateur Android de la CI (API 34, 1080×2400), avec des données d’exemple saisies dans l’app.*

## Fonctionnalités

- Plusieurs véhicules, chacun avec un nom et son kilométrage actuel.
- Entretiens : vidange, pneus, freins, contrôle technique, batterie ou autre, avec date, kilométrage,
  coût et notes facultatifs.
- Rappels par date et/ou par kilométrage, par exemple une vidange tous les 15 000 km ou tous les 12 mois, au premier
  des deux atteint. État : OK, bientôt (dans les 30 jours ou les 1 000 km) ou en retard. Chaque nouvel entretien
  du même type relance le décompte.
- Notification facultative à la date d’échéance d’un rappel (notification locale). L’autorisation n’est demandée
  qu’à l’activation d’une notification. Les rappels au kilométrage se suivent dans l’app.
- L’app propose de mettre à jour le kilométrage quand il n’a pas changé depuis 30 jours.
- Thème clair et sombre, nombres, dates et devise au format du téléphone.

## Confidentialité

Aucune donnée ne quitte le téléphone. Pas de compte, pas de publicité, pas de statistiques, pas d’accès réseau
(la permission Android `INTERNET` est retirée). Les données sont stockées dans une base SQLite locale.
Voir [PRIVACY.md](PRIVACY.md).

## Compiler l’app

Prérequis : Node 22 et, pour un APK, le JDK 17 et le SDK Android.

```sh
npm ci
npm run typecheck && npm run lint && npm test
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

L’APK de `android/app/build/outputs/apk/release/` est signé avec la clé de debug du modèle : bien pour tester,
pas pour le Play Store. Le workflow GitHub Actions (`.github/workflows/android.yml`) lance les vérifications,
compile l’APK, prend des captures sur l’émulateur en anglais et en français (et échoue si l’app plante)
et joint l’APK à une release sur les tags `v*`.

`npm run web` lance un aperçu web avec des données d’exemple gardées en mémoire (rien n’est enregistré).

Pile : Expo SDK 58, React Native, TypeScript, Expo Router, expo-sqlite, expo-notifications.
La logique des échéances est dans `src/lib/` et couverte par des tests Jest. L’icône est dessinée par `scripts/make-icons.py`.

iOS n’est pas testé.

## Licence

[MIT](LICENSE) © 2026 Firas Hmedi
