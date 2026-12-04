#!/usr/bin/env bash
# Lance l'API sur le réseau local (le téléphone doit être sur le même Wi-Fi).
set -e
cd "$(dirname "$0")"
[ -d .venv ] || python3 -m venv .venv
source .venv/bin/activate
pip install -q -r requirements.txt
[ -f .env ] || cp .env.example .env
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
