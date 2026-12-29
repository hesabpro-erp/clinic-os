#!/usr/bin/env bash
# Deterministic screenshots: one fresh Chrome profile per shot, one launch per shot,
# and authenticated pages reached through /login/demo/<role>?next=<page>.
set -e
cd "$(dirname "$0")/.."
mkdir -p docs/screenshots
rm -f docs/screenshots/*.png
B=http://localhost:3000
SHOTLOG=/tmp/shot-log.txt; : > $SHOTLOG

shot(){ # file widthxheight url
  local dir; dir=$(mktemp -d)
  google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --virtual-time-budget=7000 --user-data-dir="$dir" --window-size=$2 \
    --screenshot="docs/screenshots/$1.png" "$3" 2>/dev/null
  rm -rf "$dir"
  echo "$1 <- $3" >> $SHOTLOG
}

A='/login/demo/admin?next='
S='/login/demo/staff?next='
P='/login/demo/patient?next='
enc(){ python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1],safe=''))" "$1"; }

# create one patient that is not in the seed, so the saved row is unambiguous
curl -s -o /dev/null -X POST --data-urlencode "name=مريم فؤاد" --data-urlencode "phone=0111 909 4455" \
  --data-urlencode "gender=أنثى" --data-urlencode "birth_year=1994" --data-urlencode "city=أسيوط" \
  --data-urlencode "blood=O+" "$B/login/demo/admin" >/dev/null 2>&1 || true

shot 01-landing-ar-1280   1280,1100 "$B/"
shot 02-landing-en-1280   1280,1100 "$B/?lang=en"
shot 03-login-ar-1280     1280,1000 "$B/login"
shot 04-login-en-1280     1280,1000 "$B/login?lang=en"
shot 05-dashboard-ar-1280 1280,1000 "$B$A$(enc /app)"
shot 06-dashboard-en-1280 1280,1000 "$B$A$(enc '/app?lang=en')"
shot 07-patients-ar-1280  1280,1000 "$B$A$(enc /app/patients)"
shot 08-patients-en-1280  1280,1000 "$B$A$(enc '/app/patients?lang=en')"
shot 09-patient-saved-en-1280 1280,1000 "$B$A$(enc '/app/patients?lang=en')"
shot 10-staff-en-1280     1280,1000 "$B$A$(enc '/app/staff?lang=en')"
shot 11-appointments-en-1280 1280,1000 "$B$A$(enc '/app/appointments?lang=en')"
shot 12-dashboard-390-ar  390,900  "$B$A$(enc /app)"
shot 13-dashboard-390-en  390,900  "$B$A$(enc '/app?lang=en')"
shot 14-patients-390-en   390,900  "$B$A$(enc '/app/patients?lang=en')"
shot 15-mobile-doctor-390 390,900  "$B$S$(enc /m/doctor)"
shot 16-mobile-patient-390 390,900 "$B$P$(enc /m/patient)"
cat $SHOTLOG
