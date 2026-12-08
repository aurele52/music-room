#!/usr/bin/env python3

import os
import secrets
import subprocess
from getpass import getpass
from pathlib import Path
from urllib.parse import urlsplit, quote, unquote

os.chdir(Path(__file__).resolve().parent.parent)
os.umask(0o077)


def read_env(path):
    result = {}
    if path.exists():
        for line in path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                result[key.strip()] = value.strip().strip("\"'")
    return result


def create_env(path, content):
    if path.exists():
        print(f"CONSERVE : {path}")
        return

    with path.open("x") as file:
        file.write(content)

    print(f"CREE : {path}")


def docker(*args):
    return subprocess.check_output(
        ["docker", *args],
        text=True
    ).strip()


root = Path(".env")
api = Path("api/.env")
mobile = Path("mobile/.env")
web = Path("web/.env")

root_env = read_env(root)
api_env = read_env(api)

password = root_env.get("DB_PASSWORD")

if api_env.get("DATABASE_URL"):
    existing = urlsplit(api_env["DATABASE_URL"])
    api_password = unquote(existing.password or "")

    if password and password != api_password:
        raise SystemExit(
            "ERREUR : mots de passe PostgreSQL incoherents"
        )

    password = password or api_password

if not password:
    project = os.environ.get(
        "COMPOSE_PROJECT_NAME", "music-room"
    )

    containers = docker(
        "ps", "-aq",
        "--filter",
        f"label=com.docker.compose.project={project}",
        "--filter",
        "label=com.docker.compose.service=db"
    ).splitlines()

    if len(containers) == 1:
        variables = docker(
            "inspect", "-f",
            "{{range .Config.Env}}{{println .}}{{end}}",
            containers[0]
        )

        for line in variables.splitlines():
            if line.startswith("POSTGRES_PASSWORD="):
                password = line.split("=", 1)[1]
                break

    if not password:
        volumes = docker(
            "volume", "ls", "--format", "{{.Name}}"
        ).splitlines()

        if f"{project}_postgres_data" in volumes:
            password = getpass(
                "Mot de passe PostgreSQL existant : "
            )
            if not password:
                raise SystemExit("Mot de passe obligatoire")
        else:
            password = secrets.token_hex(24)

if any(char in password for char in "\r\n'\\"):
    raise SystemExit(
        "Mot de passe incompatible avec ce script"
    )

if os.environ.get("DB_PASSWORD", password) != password:
    raise SystemExit("DB_PASSWORD exporte est incoherent")

if root.exists() and not root_env.get("DB_PASSWORD"):
    raise SystemExit(
        "Ajoute DB_PASSWORD dans le .env racine existant"
    )

google_id = (
    api_env.get("GOOGLE_CLIENT_ID")
    or read_env(web).get("VITE_GOOGLE_CLIENT_ID")
    or read_env(mobile).get(
        "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID"
    )
    or ""
)

if google_id == "YOUR_GOOGLE_CLIENT_ID":
    google_id = ""

create_env(
    root,
    f"DB_PASSWORD='{password}'\n"
)

create_env(
    api,
    Path("api/.env.example").read_text()
    .replace("musicroom:PASSWORD@", 
             f"musicroom:{quote(password, safe='')}@")
    .replace("REPLACE_WITH_RANDOM_SECRET",
             secrets.token_hex(48))
    .replace("YOUR_GOOGLE_CLIENT_ID", google_id)
)

create_env(
    web,
    Path("web/.env.example").read_text()
    .replace("YOUR_GOOGLE_CLIENT_ID", google_id)
)

create_env(
    mobile,
    "EXPO_PUBLIC_API_URL=http://10.0.2.2:3100\n"
    f"EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID={google_id}\n"
)

print()
print("Configuration locale terminee.")
print("Adresse mobile par defaut : emulateur Android.")
if not google_id:
    print("Google OAuth reste a configurer manuellement.")
