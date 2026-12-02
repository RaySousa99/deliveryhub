#!/usr/bin/env bash
# VPS nova Ubuntu 24.04. Exemplo: sudo bash instalar.sh loja.suaempresa.com.br
set -euo pipefail
if [[ ${EUID} -ne 0 ]]; then
    echo 'Execute com sudo: sudo bash instalar.sh SEU_DOMINIO' >&2
    exit 1
fi
if [[ $# -ne 1 ]]; then
    echo 'Informe o dominio: sudo bash instalar.sh loja.suaempresa.com.br' >&2
    exit 1
fi
DOMAIN=${1,,}
if [[ ! "$DOMAIN" =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$ || "$DOMAIN" == 'loja.exemplo.com.br' ]]; then
    echo 'Use seu dominio real, sem https://, porta ou caminhos.' >&2
    exit 1
fi
source /etc/os-release
if [[ "$ID" != ubuntu || "$VERSION_ID" != 24.04 ]]; then
    echo 'Este instalador exige uma VPS nova com Ubuntu 24.04 LTS.' >&2
    exit 1
fi
SOURCE_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
if [[ ! -f "$SOURCE_DIR/backend/manage.py" || ! -f "$SOURCE_DIR/deploy/installer/server.py" ]]; then
    echo 'Mantenha instalar.sh junto das pastas backend, frontend e deploy do pacote completo.' >&2
    exit 1
fi
if [[ -e /var/lib/deliveryhub-installer/installed.json || -e /opt/deliveryhub/.env.production || -e /var/lib/deliveryhub-installer/bootstrap.json ]]; then
    echo 'Ja existe uma instalacao ou preparacao nesta VPS. Nenhum dado foi substituido.' >&2
    echo 'Se a pagina ja foi preparada, use o endereco e o codigo mostrados na primeira execucao.' >&2
    exit 1
fi
if ss -H -ltn | awk '{print $4}' | grep -Eq ':(80|443|3000|8000|8765)$'; then
    echo 'Existem servicos nas portas usadas pelo sistema. Use uma VPS nova ou consulte um tecnico.' >&2
    exit 1
fi
echo 'Preparando os programas necessarios. Isto pode levar alguns minutos.'
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3 python3-venv python3-pip postgresql postgresql-contrib curl ca-certificates gnupg xz-utils acl tar debian-keyring debian-archive-keyring apt-transport-https
systemctl enable --now postgresql
if ! id deliveryhub >/dev/null 2>&1; then
    adduser --system --group --home /opt/deliveryhub deliveryhub
fi
if [[ "$SOURCE_DIR" != /opt/deliveryhub ]]; then
    if [[ -d /opt/deliveryhub/backend || -d /opt/deliveryhub/frontend ]]; then
        echo 'A pasta /opt/deliveryhub ja contem outro projeto. Nenhum arquivo foi substituido.' >&2
        exit 1
    fi
    install -d -o deliveryhub -g deliveryhub -m 755 /opt/deliveryhub
    tar -C "$SOURCE_DIR" --exclude='./.local' --exclude='./.git' --exclude='./.env' --exclude='./.env.local' --exclude='./.env.production' --exclude='./frontend/.env*local' --exclude='./frontend/node_modules' --exclude='./frontend/.next' --exclude='./frontend/test-results' --exclude='./backend/.venv' --exclude='./backend/media' --exclude='./backend/private' --exclude='./backend/private-documents' --exclude='./backend/staticfiles' -cf - . | tar -C /opt/deliveryhub -xf -
fi
# O executor privilegiado usa uma copia protegida; o site nao pode alterar seus comandos.
install -d -o root -g root -m 755 /usr/local/lib/deliveryhub-installer
find "$SOURCE_DIR/deploy/installer" -maxdepth 1 -type f -exec install -m 644 {} /usr/local/lib/deliveryhub-installer/ \;
install -d -o root -g root -m 755 /usr/local/lib/deliveryhub-installer/templates
cp "$SOURCE_DIR"/deploy/deliveryhub-*.service "$SOURCE_DIR"/deploy/deliveryhub-monitor.timer "$SOURCE_DIR"/deploy/Caddyfile /usr/local/lib/deliveryhub-installer/templates/
chown -R root:root /usr/local/lib/deliveryhub-installer
chmod -R go-w /usr/local/lib/deliveryhub-installer
case "$(dpkg --print-architecture)" in
    amd64) NODE_ARCH=x64 ;;
    arm64) NODE_ARCH=arm64 ;;
    *) echo 'Arquitetura nao prevista. Use amd64 ou arm64.' >&2; exit 1 ;;
esac
NODE_DIR=$(mktemp -d)
(
    cd "$NODE_DIR"
    curl -fsSLO https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt
    NODE_FILE=$(awk -v arch="$NODE_ARCH" '$2 ~ ("^node-v24[.].*-linux-" arch "[.]tar[.]xz$") {print $2}' SHASUMS256.txt)
    test -n "$NODE_FILE"
    curl -fsSLO "https://nodejs.org/dist/latest-v24.x/$NODE_FILE"
    awk -v file="$NODE_FILE" '$2 == file' SHASUMS256.txt | sha256sum --check --status
    tar -xJf "$NODE_FILE" -C /usr/local --strip-components=1
)
if ! command -v caddy >/dev/null 2>&1; then
    curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
    chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
    apt-get update
    apt-get install -y caddy
fi
/usr/bin/python3 /usr/local/lib/deliveryhub-installer/bootstrap.py "$DOMAIN"
