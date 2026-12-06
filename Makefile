PROVIDER="podman"
MANAGER="pnpm"
PYTHON_CMD="python3"
MANAGER_VERSION="--global"

.PHONY: install db db-down api web mobile build check migrate status test

#  https://gist.github.com/LiamPerson/e9450ca0c7a2793fbd48c4b575fa79bc


install_pnpm:
	curl -fsSL https://get.pnpm.io/install.sh | ENV="$HOME/.shrc" SHELL="$(which sh)" sh -
	$(MANAGER) env use $(MANAGER_VERSION) latest

	# rebadge that part below for generic var tmp without using user space 
	# export PNPM_HOME='/home/$HOME/.local/share/pnpm'
	# export PATH="$PNPM_HOME/bin:$PATH"
	#rebuilds the package 
	$(MANAGER) approve-builds


install:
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

migrate:
	$(MANAGER) db:migrate

status:
	$(MANAGER) db:status

build:
	$(MANAGER) build

check:
	$(MANAGER) check

test:
	bash scripts/validate-all.sh

.PHONY: dev mail mail-down lint

dev:
	$(MANAGER) dev

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint
