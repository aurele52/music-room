#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
umask 077

USERS="${1:-10}"
DURATION="${2:-60}"
RAMP="${3:-5}"
DELAY="${4:-300}"

for value in "$USERS" "$DURATION" "$RAMP" "$DELAY"; do
    [[ "$value" =~ ^[0-9]+$ ]] || exit 1
done

if (( USERS < 1 || USERS > 2000 ||
      DURATION <= RAMP || DURATION > 3600 ||
      RAMP < 1 )); then
    echo "Parametres benchmark invalides"
    exit 1
fi

exec 9>/tmp/music-room-benchmark.lock
flock -n 9 || {
    echo "Un benchmark est deja en cours"
    exit 1
}

for cmd in jmeter node pnpm python3 docker pidstat vmstat; do
    command -v "$cmd" >/dev/null
done

export BENCH_USERS="$USERS"
export BENCH_RUN="$(python3 -c 'import secrets; print(secrets.token_hex(8))')"
export BENCH_DIR="$(mktemp -d)"

RESULT="$PWD/benchmarks/results/$(date +%Y%m%d-%H%M%S)-${USERS}users"
mkdir -p "$RESULT"

API_PID=""
MONITORS=()
PREPARED=0

stop_monitors() {
    for pid in "${MONITORS[@]}"; do
        kill "$pid" 2>/dev/null || true
        wait "$pid" 2>/dev/null || true
    done
    MONITORS=()
}

cleanup() {
    stop_monitors

    if [ -n "$API_PID" ]; then
        kill "$API_PID" 2>/dev/null || true
        wait "$API_PID" 2>/dev/null || true
    fi

    if [ "$PREPARED" = 1 ]; then
        (
            cd api
            node scripts/benchmark-data.mjs cleanup
        ) || echo "Nettoyage incomplet : $BENCH_RUN"
    fi

    rm -rf -- "$BENCH_DIR"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "===== CONFIGURATION ====="

export DATABASE_URL="$(
    cd api
    node --input-type=module <<'JS'
import { readFileSync } from 'node:fs'
import dotenv from 'dotenv'

const config = dotenv.parse(readFileSync('.env'))
const url = new URL(config.DATABASE_URL)

if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    url.port !== '5433' ||
    url.pathname !== '/musicroom'
) {
    throw new Error('Base source non autorisee')
}

url.pathname = '/musicroom_benchmark'
console.log(url.href)
JS
)"

# Secret distinct de celui du serveur principal.
export JWT_SECRET="$(
    python3 -c 'import secrets; print(secrets.token_hex(48))'
)"

export PORT=3102
export NODE_ENV=production

echo "Base : musicroom_benchmark"
echo "API : 127.0.0.1:3102"
echo "Utilisateurs : $USERS"
echo "Duree totale : ${DURATION}s"

python3 - <<'PY'
import socket

with socket.socket() as s:
    try:
        s.bind(("127.0.0.1", 3102))
    except OSError:
        raise SystemExit("Port 3102 deja utilise")
PY

echo "===== POSTGRESQL ====="

docker compose up -d db

READY=0

for i in $(seq 1 60); do
    if docker compose exec -T db \
        pg_isready -U musicroom -d postgres \
        >/dev/null 2>&1; then
        READY=1
        break
    fi
    sleep 1
done

test "$READY" = 1

EXISTS="$(docker compose exec -T db \
    psql -U musicroom -d postgres -tAc \
    "SELECT 1 FROM pg_database WHERE datname = 'musicroom_benchmark'")"

if [ "$EXISTS" != 1 ]; then
    docker compose exec -T db \
        createdb -U musicroom musicroom_benchmark
fi

pnpm --filter music-room-api exec prisma migrate deploy

echo "===== COMPILATION ====="

pnpm --filter music-room-api build

echo "===== DEMARRAGE API BENCHMARK ====="

(
    cd api
    exec node dist/index.js
) > "$BENCH_DIR/api.log" 2>&1 &

API_PID=$!
READY=0

for i in $(seq 1 30); do
    if curl -fsS --max-time 2 \
        http://127.0.0.1:3102/api/health \
        >/dev/null 2>&1; then
        READY=1
        break
    fi

    kill -0 "$API_PID"
    sleep 1
done

if [ "$READY" != 1 ]; then
    echo "API benchmark indisponible"
    exit 1
fi

echo "===== DONNEES TEMPORAIRES ====="

PREPARED=1

(
    cd api
    node scripts/benchmark-data.mjs
)

read -r EVENT_ID TRACK_ID PLAYLIST_ID < "$BENCH_DIR/ids.txt"

echo "===== MESURES MATERIELLES ====="

{
    date -Is
    lscpu
    free -h
    uname -sr
    jmeter --version
} > "$RESULT/hardware.txt" 2>&1

pidstat -h -u -r -p "$API_PID" 1 \
    > "$RESULT/api-resources.txt" &
MONITORS+=("$!")

vmstat -w 1 > "$RESULT/system-resources.txt" &
MONITORS+=("$!")

DB_CONTAINER="$(docker compose ps -q db)"

(
    while true; do
        date -Is
        docker stats --no-stream "$DB_CONTAINER"
        sleep 2
    done
) > "$RESULT/postgres-resources.txt" 2>&1 &
MONITORS+=("$!")

echo "===== JMETER ====="

# Limiter la consommation de RAM sur le VPS.
export HEAP="-Xms128m -Xmx512m -XX:MaxMetaspaceSize=256m"

jmeter -n \
    -t benchmarks/music-room.jmx \
    -Jusers="$USERS" \
    -Jduration="$DURATION" \
    -Jramp="$RAMP" \
    -Jdelay="$DELAY" \
    -JtokenFile="$BENCH_DIR/tokens.txt" \
    -JeventId="$EVENT_ID" \
    -JtrackId="$TRACK_ID" \
    -JplaylistId="$PLAYLIST_ID" \
    -Jjmeter.save.saveservice.output_format=csv \
    -Jjmeter.save.saveservice.print_field_names=true \
    -Jjmeter.save.saveservice.response_data=false \
    -Jjmeter.save.saveservice.samplerData=false \
    -Jjmeter.save.saveservice.requestHeaders=false \
    -Jjmeter.save.saveservice.responseHeaders=false \
    -l "$RESULT/results.jtl" \
    -j "$RESULT/jmeter.log"

stop_monitors

echo "===== GENERATION DU RAPPORT HTML ====="

jmeter -g "$RESULT/results.jtl" \
    -o "$RESULT/report" \
    -j "$RESULT/report.log"

echo "===== BILAN ====="

python3 - "$RESULT/results.jtl" <<'PY' | tee "$RESULT/summary.txt"
import csv
import math
import sys
from collections import defaultdict, Counter

groups = defaultdict(list)

with open(sys.argv[1]) as f:
    rows = list(csv.DictReader(f))

if not rows:
    raise SystemExit("Aucun resultat JMeter")

for row in rows:
    groups[row["label"]].append(row)

def percentile(values, p):
    values = sorted(values)
    return values[math.ceil(len(values) * p) - 1]

errors = 0

for label, samples in sorted(groups.items()):
    elapsed = [int(x["elapsed"]) for x in samples]
    failures = [
        x for x in samples
        if x["success"].lower() != "true"
    ]
    conflicts = sum(
        x["responseCode"] == "409" and
        x["success"].lower() == "true"
        for x in samples
    )

    errors += len(failures)

    print(
        f"{label:30s} "
        f"req={len(samples):6d} "
        f"err={len(failures):4d} "
        f"409={conflicts:4d} "
        f"p95={percentile(elapsed, .95):5d}ms "
        f"p99={percentile(elapsed, .99):5d}ms"
    )

    if failures:
        print("  Erreurs:", dict(Counter(
            x["responseCode"] for x in failures
        )))

times = [int(x["timeStamp"]) for x in rows]
end = max(int(x["timeStamp"]) + int(x["elapsed"]) for x in rows)
seconds = max((end - min(times)) / 1000, 0.001)

print()
print("Requetes :", len(rows))
print("Erreurs inattendues :", errors)
print("Taux erreur : %.2f%%" % (errors / len(rows) * 100))
print("Debit moyen : %.1f req/s" % (len(rows) / seconds))
print("P95 global :", percentile(
    [int(x["elapsed"]) for x in rows], .95
), "ms")

sys.exit(1 if errors else 0)
PY

echo
echo "Rapport : $RESULT/report/index.html"
echo "Resultats : $RESULT"
echo "===== BENCHMARK TERMINE ====="
