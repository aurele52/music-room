PROVIDER ?= "podman"
MANAGER ?= "pnpm"
PYTHON_CMD ?= "python3"
PNPM_TEMPORARY_HOME ?= "/var/tmp/pnpm"

.PHONY: install  install_pnpm db db-down api web mobile build check migrate status test clean dev 

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL https://get.pnpm.io/install.sh | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	$(PROVIDER) compose down --volumes --remove-orphans
	bash scripts/portable-tailscale.sh clean
	@p=$(PNPM_TEMPORARY_HOME); if [ -d "$$p" ] && [ -O "$$p" ]; then rm -rf -- "$$p"; fi
	rm -rf -- "/tmp/pnpm-$$(id -u)"
	@echo "Nettoyage Music Room termine."

install: install_pnpm
	$(MANAGER) install --frozen-lockfile
	$(MANAGER) db:generate
	$(PYTHON_CMD) scripts/generate-audio.py

db:
	$(PROVIDER) compose up -d db

db-down:
	$(PROVIDER) compose down

api:
	$(MANAGER) dev:api

web:
	$(MANAGER) dev:web

mobile:
	$(MANAGER) dev:mobile

migrate: db-ready
	$(MANAGER) db:migrate

status:
	$(MANAGER) db:status

build:
	$(MANAGER) build

check:
	$(MANAGER) check

test:
	PROVIDER="$(PROVIDER)" bash scripts/validate-all.sh

dev:
	$(MANAGER) dev

.PHONY: mail mail-down lint

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

<<<<<<< HEAD
.PHONY: seed
seed: migrate
	cd api && node scripts/seed-users.mjs

.PHONY: env
env:
	PROVIDER="$(PROVIDER)" $(PYTHON_CMD) scripts/setup-env.py

.PHONY: db-ready

db-ready: db
	@echo "Attente de PostgreSQL..."
	@for i in $$(seq 1 60); do \
		if $(PROVIDER) compose exec -T db pg_isready -h 127.0.0.1 >/dev/null 2>&1; then \
			echo "PostgreSQL disponible"; \
			exit 0; \
		fi; \
		sleep 1; \
	done; \
	echo "ERREUR : PostgreSQL indisponible"; \
	exit 1

.PHONY: install_tailscale clean

TAILSCALE_VERSION ?= 1.106.4

install_tailscale:
	bash scripts/portable-tailscale.sh install "$(TAILSCALE_VERSION)"
=======

rule_new:
	cd mobile && npx expo prebuild --platform android

gradle_it: 
	cd mobile/android &&  ./gradlew assembleDebug
	# ouputs there mobile/android/app/build/outputs/apk/debug/app-debug.apk
>>>>>>> frat
