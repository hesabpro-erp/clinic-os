#!/usr/bin/env bash
cd "$(dirname "$0")/.."
B=http://localhost:3000
fail=0
chk(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$2" "$B$3"); if [ "$code" = "$1" ]; then echo "ok   $4 -> $code"; else echo "FAIL $4 -> $code (want $1)"; fail=1; fi; }
post(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$1" -X POST -d "$3" "$B$2"); if [ "$code" = "302" ]; then echo "ok   POST $2 -> $code"; else echo "FAIL POST $2 -> $code (want 302)"; fail=1; fi; }
A=/tmp/co-a.txt; S=/tmp/co-s.txt; P=/tmp/co-p.txt
curl -s -c $A -o /dev/null "$B/login/demo/admin"
curl -s -c $S -o /dev/null "$B/login/demo/staff"
curl -s -c $P -o /dev/null "$B/login/demo/patient"
chk 200 /dev/null "/" "anon landing"
chk 200 /dev/null "/login" "anon login"
chk 302 /dev/null "/app" "anon /app"
chk 302 /dev/null "/m/doctor" "anon /m/doctor"
chk 302 /dev/null "/m/patient" "anon /m/patient"
for p in /app /app/patients /app/appointments /app/reception /app/visits /app/doctors /app/invoices /app/lab /app/messages /app/reports /app/settings /app/staff; do chk 200 $A "$p" "admin $p"; done
chk 200 $A "/app/patients?q=%D9%85%D9%86%D9%89" "admin patient search"
chk 200 $A "/app/appointments?day=2026-12-29" "admin day filter"
chk 200 $S "/m/doctor" "staff /m/doctor"
chk 200 $P "/m/patient" "patient /m/patient"
chk 302 $S "/app" "staff blocked from /app"
chk 302 $P "/app" "patient blocked from /app"
chk 200 $A "/m/doctor" "admin preview /m/doctor"
chk 200 $A "/m/patient" "admin preview /m/patient"
# language switch
chk 302 /dev/null "/lang/en?next=/app" "lang switch to en"
chk 302 /dev/null "/lang/ar?next=/" "lang switch to ar"
# CRUD: patient create + delete
post $A "/app/patients/new" 'name=مريض اختبار&phone=01099998888&gender=ذكر&birth_year=1990&city=أسيوط&blood=O+'
NEWP=$(node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('data/clinic.db');console.log(d.prepare(\"SELECT id FROM patients WHERE name='مريض اختبار'\").get()?.id||0)" 2>/dev/null)
chk 200 $A "/app/patients" "admin patients after create"
post $A "/app/patients/delete" "id=$NEWP"
# CRUD: staff add + login + delete
post $A "/app/staff" 'name=مستخدم اختبار&email=test.staff@clinic.example&password=Test1234&role=staff&job_title=طبيب'
NEWU=$(node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('data/clinic.db');console.log(d.prepare(\"SELECT id FROM users WHERE email='test.staff@clinic.example'\").get()?.id||0)" 2>/dev/null)
post /dev/null "/login" 'email=test.staff@clinic.example&password=Test1234'
post $A "/app/staff/delete" 'id=1'
post $A "/app/staff/delete" "id=$NEWU"
chk 200 $A "/app?msg=x" "admin flash"
chk 404 $A "/app/nope" "admin 404"
echo "---"; [ $fail -eq 0 ] && echo "ALL GREEN" || echo "FAILURES PRESENT"
