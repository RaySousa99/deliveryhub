#!/usr/bin/env bash
set -euo pipefail
cd /opt/deliveryhub
if [[ ! -f .env.production ]]; then
    echo 'Crie .env.production usando CONFIGURAR-HOSPEDAGEM.env. Consulte Leia-me-Primeiro.html.' >&2
    exit 1
fi
if grep -E '^[A-Z_][A-Z_0-9]*=' .env.production | grep -Eq 'PREENCHER|loja\.exemplo\.com\.br'; then
    echo 'Preencha domínio e credenciais reais antes de continuar.' >&2
    exit 1
fi
set -a
source .env.production
set +a
install -d -m 755 backend/media backend/staticfiles
install -d -m 700 backend/private backend/private-documents
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements/prod.txt
backend/.venv/bin/python backend/manage.py check
backend/.venv/bin/python backend/manage.py check --deploy --tag security --fail-level WARNING
backend/.venv/bin/python backend/manage.py migrate --noinput
backend/.venv/bin/python backend/manage.py createcachetable
backend/.venv/bin/python backend/manage.py proteger_backups
backend/.venv/bin/python backend/manage.py proteger_documentos
backend/.venv/bin/python backend/manage.py configurar_cargos
backend/.venv/bin/python backend/manage.py collectstatic --noinput
backend/.venv/bin/python backend/manage.py ativar_backups
cd frontend
npm ci --include=dev
npm run build
echo 'Preparação concluída. Instale/inicie as unidades systemd e o Caddy conforme docs/PUBLICACAO.md.'
