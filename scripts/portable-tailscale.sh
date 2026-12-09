#!/usr/bin/env bash
set -euo pipefail

TS_DIR="/tmp/tailscale-$(id -u)"
SOCKET="$TS_DIR/tailscaled.sock"
VERSION="${2:-1.106.4}"

# Identifier uniquement notre daemon Tailscale.
daemon_pids() {
    python3 - "$SOCKET" <<'PY'
import os
import sys
from pathlib import Path

socket = os.fsencode(sys.argv[1])

for p in Path("/proc").iterdir():
    if not p.name.isdigit():
        continue
    try:
        if p.stat().st_uid != os.getuid():
            continue
        args = (p / "cmdline").read_bytes().split(b"\0")
        if not args or os.path.basename(args[0]) != b"tailscaled":
            continue
        if b"--socket=" + socket in args:
            print(p.name)
    except OSError:
        pass
PY
}

case "${1:-}" in
    install)
        mkdir -p "$TS_DIR"
        chmod 700 "$TS_DIR"
        export TMPDIR="$TS_DIR"

        case "$(uname -m)" in
            x86_64) ARCH=amd64 ;;
            aarch64) ARCH=arm64 ;;
            *) echo "Architecture non supportee"; exit 1 ;;
        esac

        if [ ! -x "$TS_DIR/tailscale" ] ||
           [ ! -x "$TS_DIR/tailscaled" ]; then

            URL="https://pkgs.tailscale.com/stable/tailscale_${VERSION}_${ARCH}.tgz"

            curl -fsSL "$URL" \
                -o "$TS_DIR/tailscale.tgz"

            tar -xzf "$TS_DIR/tailscale.tgz" \
                --strip-components=1 \
                -C "$TS_DIR"

            rm -f "$TS_DIR/tailscale.tgz"
        fi

        if [ -z "$(daemon_pids)" ]; then
            rm -f "$SOCKET"

            nohup "$TS_DIR/tailscaled" \
                --tun=userspace-networking \
                --statedir="$TS_DIR" \
                --state="$TS_DIR/tailscaled.state" \
                --socket="$SOCKET" \
                > "$TS_DIR/tailscaled.log" 2>&1 \
                < /dev/null &
        fi

        for i in $(seq 1 30); do
            [ -S "$SOCKET" ] && break
            sleep 1
        done

        if [ ! -S "$SOCKET" ]; then
            cat "$TS_DIR/tailscaled.log"
            exit 1
        fi

        ts() {
            "$TS_DIR/tailscale" --socket="$SOCKET" "$@"
        }

        ts up \
            --hostname=music-room-42 \
            --accept-dns=false \
            --accept-routes=false

        ts serve --bg --tcp=3100 tcp://127.0.0.1:3100
        ts serve --bg --tcp=8081 tcp://127.0.0.1:8081

        echo "===== TAILSCALE IP ====="
        ts ip -4

        echo "===== TAILSCALE SERVE ====="
        ts serve status
        ;;

    clean)
        echo "===== ARRET TAILSCALE ====="

        for pid in $(daemon_pids); do
            kill "$pid" 2>/dev/null || true
        done

        for i in $(seq 1 20); do
            [ -z "$(daemon_pids)" ] && break
            sleep 0.5
        done

        if [ -n "$(daemon_pids)" ]; then
            echo "ERREUR : tailscaled fonctionne encore."
            exit 1
        fi

        echo "===== SUPPRESSION TAILSCALE ====="
        rm -rf -- "$TS_DIR"
        ;;

    *)
        echo "Usage: $0 install|clean"
        exit 1
        ;;
esac
