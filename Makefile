.DEFAULT_GOAL := install

.PHONY: install reset clean
.PHONY: db db-down db-ready mail mail-down
.PHONY: api dev web mobile
.PHONY: migrate status seed
.PHONY: build check lint test

install:
	@echo "===== Verification des outils ====="
	@command -v node >/dev/null
	@command -v pnpm >/dev/null
	@command -v python3 >/dev/null
	@docker compose version
	@test "$$(pnpm --version)" = "$$(node -p 'require("./package.json").packageManager.split("@").pop()')" || { echo "Version pnpm incorrecte"; exit 1; }
	@echo "===== Configuration ====="
	$(MAKE) env
	@echo "===== Dependances ====="
	pnpm install --frozen-lockfile
	@echo "===== Prisma ====="
	pnpm db:generate
	@echo "===== Generation des audios ====="
	python3 scripts/generate-audio.py
	@echo "===== Services Docker ====="
	docker compose up -d
	$(MAKE) migrate
	@echo "===== INSTALLATION TERMINEE ====="

reset:
	@echo "ATTENTION : suppression des donnees Music Room"
	$(MAKE) env
	docker compose down --volumes --remove-orphans
	rm -rf api/dist mobile/dist mobile/.expo .turbo
	rm -f .dev-mails.jsonl api/.dev-mails.jsonl
	$(MAKE) install
	@echo "===== RESET TERMINE ====="

clean:
	@flock -n /tmp/music-room-benchmark.lock bash -ec '\
		$(MAKE) db-ready; \
		docker compose exec -T db psql \
			-v ON_ERROR_STOP=1 \
			-U musicroom -d postgres \
			-c "DROP DATABASE IF EXISTS musicroom_benchmark WITH (FORCE);"; \
		docker compose down --remove-orphans'
	rm -rf api/dist mobile/dist mobile/.expo .turbo
	@echo "===== NETTOYAGE TERMINE ====="

db:
	docker compose up -d db

db-down:
	docker compose down

db-ready: db
	@echo "Attente de PostgreSQL..."
	@for i in $$(seq 1 60); do \
		if docker compose exec -T db pg_isready -h 127.0.0.1 -U musicroom -d musicroom >/dev/null 2>&1; then \
			echo "PostgreSQL disponible"; \
			exit 0; \
		fi; \
		sleep 1; \
	done; \
	echo "ERREUR : PostgreSQL indisponible"; \
	exit 1

mail:
	docker compose up -d mailpit

mail-down:
	docker compose stop mailpit

migrate: db-ready
	pnpm --filter music-room-api exec prisma migrate deploy

status:
	pnpm db:status

seed: migrate
	cd api && node scripts/seed-users.mjs && node scripts/seed-beacon.mjs

api:
	pnpm dev:api

dev: api

web:
	pnpm dev:web

mobile:
	pnpm dev:mobile

build:
	pnpm build
	cd mobile && pnpm exec expo prebuild --platform android
	cd mobile/android && ./gradlew assembleDebug
	@echo "APK : mobile/android/app/build/outputs/apk/debug/app-debug.apk"

check:
	pnpm check

lint:
	pnpm --filter music-room-mobile lint

test:
	bash scripts/validate-all.sh

.PHONY: env

.PHONY: env

env:
	cp ~/env-music/envroot ./.env
	cp ~/env-music/envapi ./api/.env
	cp ~/env-music/envmobile ./mobile/.env
	chmod 600 .env api/.env mobile/.env


USERS ?= 10
DURATION ?= 60
RAMP ?= 5
DELAY ?= 300

.PHONY: benchmark

benchmark:
	bash benchmarks/run.sh "$(USERS)" "$(DURATION)" "$(RAMP)" "$(DELAY)"
