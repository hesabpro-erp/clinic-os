#!/usr/bin/env bash
# Capture the docs screenshots with headless Chrome.
# Usage: ./scripts/screenshot.sh [base-url]
set -euo pipefail

BASE="${1:-http://localhost:3000}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
PROFILE="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"

shot() { # name width height url
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=8000 \
    --user-data-dir="$PROFILE" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $OUT/$1.png"
}

shot 01-landing 1440 1120 "$BASE/"
shot 02-login 1440 950 "$BASE/login"
shot 03-dashboard 1440 1000 "$BASE/login/demo/admin"
shot 04-patients 1440 1120 "$BASE/app/patients"
shot 05-appointments 1440 1120 "$BASE/app/appointments"
shot 06-reception 1440 1000 "$BASE/app/reception"
shot 07-visits 1440 1000 "$BASE/app/visits"
shot 08-doctors 1440 1120 "$BASE/app/doctors"
shot 09-invoices 1440 1120 "$BASE/app/invoices"
shot 10-lab 1440 1000 "$BASE/app/lab"
shot 11-messages 1440 1000 "$BASE/app/messages"
shot 12-reports 1440 1120 "$BASE/app/reports"
shot 13-settings 1440 1000 "$BASE/app/settings"
shot 14-mobile-doctor 900 900 "$BASE/login/demo/staff"
shot 15-mobile-patient 900 900 "$BASE/login/demo/patient"

rm -rf "$PROFILE"
