#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
mkdir -p docs/screenshots
B=http://localhost:3000
PROF=$(mktemp -d)
shot(){ google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --virtual-time-budget=6000 --user-data-dir="$1" --window-size=$2 --screenshot="docs/screenshots/$3.png" "$B$4" 2>/dev/null; }
A=/tmp/shot-a.txt
curl -s -c $A -o /dev/null "$B/login/demo/admin"
curl -s -b $A -o /dev/null -X POST -d "name=هبة مصطفى&phone=0106 778 8899&gender=أنثى&birth_year=1993&city=أسيوط&blood=A+" "$B/app/patients/new"

PA="$PROF/admin"; PB="$PROF/staff"; PC="$PROF/patient"; PE="$PROF/en"; P3="$PROF/m390"
mkdir -p "$PA" "$PB" "$PC" "$PE" "$P3"

# warm each profile so it holds the right session
shot "$PA" 1280,900 _warm "/login/demo/admin"
shot "$PB" 1280,900 _warm "/login/demo/staff"
shot "$PC" 1280,900 _warm "/login/demo/patient"
shot "$PE" 1280,900 _warm "/login/demo/admin"
shot "$PE" 1280,900 _warm "/lang/en?next=/app"
shot "$P3" 390,900 _warm "/login/demo/admin"

shot "$PA" 1280,1100 01-landing-1280 "/"
shot "$PA" 1280,1000 02-login-1280 "/login"
shot "$PA" 1280,1000 03-dashboard-1280 "/app"
shot "$PA" 1280,1000 04-patients-1280 "/app/patients"
shot "$PA" 1280,1000 05-patient-saved-1280 "/app/patients?msg=%D8%AA%D9%85%20%D8%A5%D8%B6%D8%A7%D9%81%D8%A9%20%D9%87%D8%A8%D8%A9%20%D9%85%D8%B5%D8%B7%D9%81%D9%89%20%D9%84%D9%85%D9%84%D9%81%D8%A7%D8%AA%20%D8%A7%D9%84%D9%85%D8%B1%D8%B6%D9%89"
shot "$PA" 1280,900 06-confirm-delete-1280 "/app/confirm?kind=patient&id=31"
shot "$PA" 1280,1000 07-staff-1280 "/app/staff"
shot "$PA" 1280,1000 08-appointments-1280 "/app/appointments"
shot "$PE" 1280,1000 09-dashboard-en-1280 "/app"
shot "$PE" 1280,1100 10-landing-en-1280 "/"
shot "$P3" 390,900 11-dashboard-390 "/app"
shot "$P3" 390,900 12-patients-390 "/app/patients"
shot "$PB" 390,900 13-mobile-doctor-390 "/m/doctor"
shot "$PC" 390,900 14-mobile-patient-390 "/m/patient"
shot "$PE" 390,900 15-dashboard-en-390 "/app"
rm -rf "$PROF"
rm -f docs/screenshots/_warm.png
