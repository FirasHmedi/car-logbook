#!/usr/bin/env bash
# Runs inside the Android emulator job of .github/workflows/android.yml.
# Takes the same screenshots in English, then in French, with sample data typed through the UI.
# Tap targets are found with `uiautomator dump` (scripts/ui.py), never with fixed coordinates.
set -euo pipefail

PKG=com.pomwik.carlogbook
OUT=screenshots
mkdir -p "$OUT"

UI="python3 scripts/ui.py"
export SCREEN_H=2400

shot() {
  adb exec-out screencap -p > "$OUT/$1.png"
  echo "screenshot $1"
}

find_xy() {
  local xy=""
  for _ in $(seq 1 10); do
    if xy=$($UI find "$1"); then echo "$xy"; return 0; fi
    sleep 1
  done
  echo "Not found on screen: $1" >&2
  $UI dump >&2 || true
  return 1
}

tap() {
  local xy
  xy=$(find_xy "$1")
  # shellcheck disable=SC2086
  adb shell input tap $xy
}

keyboard_shown() {
  adb shell dumpsys input_method | grep -qE "mInputShown=true"
}

hide_keyboard() {
  if keyboard_shown; then adb shell input keyevent 4; sleep 1; fi
  if keyboard_shown; then echo "Keyboard still shown" >&2; return 1; fi
}

# Taps an element, scrolling the screen down until it shows up.
tap_scroll() {
  local xy _i
  for _i in 1 2 3 4 5 6; do
    if xy=$($UI find "$1"); then
      # shellcheck disable=SC2086
      adb shell input tap $xy
      return 0
    fi
    adb shell input swipe 540 1700 540 1000 500
    sleep 1
  done
  echo "Not found after scrolling: $1" >&2
  $UI dump >&2 || true
  return 1
}

scroll_top() {
  adb shell input swipe 540 700 540 2000 300
  adb shell input swipe 540 700 540 2000 300
  sleep 1
}

# Replaces the text of a field (found by its testID) with $2. Spaces are typed as %s.
fill() {
  hide_keyboard
  tap_scroll "$1"
  sleep 1
  adb shell input keyevent KEYCODE_MOVE_END
  adb shell input keyevent 67 67 67 67 67 67 67 67 67 67 67 67
  adb shell input text "$2"
}

# Date field: N months back (long press on the arrow), then N days back (taps).
date_back() { # months days
  local xy
  xy=$(find_xy "previous-day|Previous day|Jour précédent")
  if [ "$1" -gt 0 ]; then adb shell "for i in \$(seq 1 $1); do input swipe $xy $xy 900; done"; fi
  if [ "$2" -gt 0 ]; then adb shell "for i in \$(seq 1 $2); do input tap $xy; done"; fi
}

save() {
  hide_keyboard
  tap_scroll "save|Save|Enregistrer"
  sleep 2
}

launch() {
  adb shell am force-stop "$PKG"
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
  sleep 8
  # A slow emulator can show an "isn't responding" dialog (usually the launcher's) over the app:
  # close it (the launcher restarts by itself) and bring the app back to the front.
  local _i xy
  for _i in 1 2 3; do
    xy=$($UI find "android:id/aerr_close") || break
    echo "Closing a system 'not responding' dialog"
    # shellcheck disable=SC2086
    adb shell input tap $xy
    sleep 3
    adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
    sleep 5
  done
}

check_crash() {
  if adb logcat -d | grep -q "FATAL EXCEPTION"; then
    adb logcat -d | grep -A30 "FATAL EXCEPTION"
    echo "App crashed"
    exit 1
  fi
}

add_fill() { # days_ago mileage litres cost [shot-name]
  tap "add-fuel"
  sleep 3
  date_back 0 "$1"
  fill fuel-mileage "$2"
  fill fuel-litres "$3"
  fill fuel-cost "$4"
  if [ -n "${5:-}" ]; then
    sleep 1
    shot "$5-keyboard"
    hide_keyboard
    shot "$5"
  fi
  save
}

run() { # lang
  local lang=$1 name garage add_label sep
  if [ "$lang" = fr ]; then
    name="Citadine"; garage="Garage%sdu%scentre"; add_label="Ajouter un véhicule"; sep=","
  else
    name="Family%scar"; garage="Town%sgarage"; add_label="Add a vehicle"; sep="."
  fi

  adb shell pm clear "$PKG" >/dev/null
  adb shell cmd uimode night no
  adb logcat -c
  launch
  # The UI must really be in the expected language.
  find_xy "$add_label" >/dev/null
  shot "$lang-01-empty"

  tap "add-vehicle"
  sleep 3
  adb shell input text "$name"
  fill vehicle-plate "AB-123-CD"
  fill vehicle-mileage 46000
  hide_keyboard
  shot "$lang-02-new-vehicle"
  save
  sleep 1
  find_xy "update-mileage" >/dev/null
  shot "$lang-03-vehicle-empty"

  # An oil change 11 months ago.
  tap "add-service"
  sleep 3
  date_back 11 0
  fill service-mileage 34100
  fill service-cost "89${sep}90"
  fill service-garage "$garage"
  hide_keyboard
  shot "$lang-04-new-service"
  save

  # Tyres 5 months ago.
  tap "add-service"
  sleep 3
  tap "type-tyres"
  date_back 5 0
  fill service-mileage 41800
  fill service-cost "420"
  save

  # Three full fill-ups: consumption between them.
  add_fill 40 46500 42 "75${sep}60"
  add_fill 20 47300 "46${sep}4" "83${sep}50"
  add_fill 3 48200 "55${sep}8" "99${sep}30" "$lang-05-new-fuel"

  # Mileage typed today.
  scroll_top
  tap "update-mileage"
  sleep 3
  adb shell input text 48350
  shot "$lang-06-mileage"
  save

  # Oil change every 12 months or 15,000 km, with a notification (the permission is asked now).
  tap_scroll "add-reminder"
  sleep 3
  fill reminder-months 12
  fill reminder-distance 15000
  hide_keyboard
  shot "$lang-07-new-reminder"
  tap_scroll "reminder-notify"
  sleep 3
  shot "$lang-08-notification-permission"
  tap "permission_allow_button|Allow|Autoriser" || echo "No permission prompt"
  sleep 2
  shot "$lang-09-new-reminder-notify"
  save
  # Before any force-stop (which cancels the app's alarms): the notification must be scheduled.
  echo "Alarms of the app after saving a reminder with a notification: $(adb shell dumpsys alarm | grep -c "$PKG" || true)"

  # Brakes every 20,000 km, last done at 28,000 km: overdue.
  scroll_top
  tap_scroll "add-reminder"
  sleep 3
  tap "type-brakes"
  fill reminder-distance 20000
  fill reminder-last-mileage 28000
  save

  scroll_top
  shot "$lang-10-vehicle"
  adb shell input swipe 540 1800 540 700 600
  sleep 2
  shot "$lang-11-vehicle-due"
  adb shell input swipe 540 1800 540 700 600
  sleep 2
  shot "$lang-12-vehicle-costs"
  adb shell input swipe 540 1800 540 500 600
  sleep 2
  shot "$lang-13-vehicle-history"

  launch
  find_xy "vehicle-1" >/dev/null
  shot "$lang-14-vehicles"
  tap "settings|Settings|Réglages"
  sleep 2
  shot "$lang-15-settings"

  adb shell cmd uimode night yes
  launch
  tap "vehicle-1"
  sleep 3
  shot "$lang-16-vehicle-dark"
  adb shell input swipe 540 1800 540 700 600
  sleep 2
  shot "$lang-17-vehicle-dark-due"
  adb shell cmd uimode night no

  check_crash
}

# Home-screen widget: the provider must be registered; the deep link of a widget row must open the vehicle.
check_widget() { # lang
  local lang=$1
  # Listed as ComponentInfo{com.pomwik.carlogbook/com.pomwik.carlogbook.widget.NextService}
  if ! adb shell dumpsys appwidget | grep -E "$PKG/($PKG)?\.widget\.NextService"; then
    adb shell dumpsys appwidget | head -40
    echo "Widget provider not registered"
    exit 1
  fi

  adb shell am force-stop "$PKG"
  adb shell am start -W -a android.intent.action.VIEW -d "carlogbook://vehicle/1" "$PKG" >/dev/null
  sleep 6
  find_xy "update-mileage" >/dev/null
  shot "$lang-18-deep-link-vehicle"

  # Optional: ask the launcher to pin the widget, accept its prompt, then show the home screen.
  launch
  tap "settings|Settings|Réglages"
  sleep 2
  tap "add-widget"
  sleep 3
  shot "$lang-19-pin-prompt"
  if tap "add_button|Add to home screen|Add automatically|Ajouter à l’écran d’accueil|Ajouter à l'écran d'accueil|Ajouter automatiquement" 2>/dev/null; then
    sleep 3
    adb shell input keyevent 3
    sleep 4
    shot "$lang-20-widget-home"
  else
    echo "Launcher pin prompt not found: widget not placed on the home screen"
  fi
  adb shell dumpsys appwidget | grep -A3 "$PKG" || true
  check_crash
}

set_locale() { # e.g. fr-FR
  adb root >/dev/null 2>&1 || true
  adb wait-for-device
  adb shell setprop persist.sys.locale "$1"
  adb shell setprop ctl.restart zygote
  sleep 10
  adb wait-for-device
  until adb shell pm path android >/dev/null 2>&1; do sleep 2; done
  until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 2; done
  sleep 25
  echo "Locale: $(adb shell getprop persist.sys.locale)"
}

adb shell wm size
adb shell wm density
adb install -r apk/*.apk

run en
check_widget en
set_locale fr-FR
run fr
check_widget fr

ls -l "$OUT"
