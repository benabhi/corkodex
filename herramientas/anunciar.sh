#!/usr/bin/env bash
# Firma el instalador ya publicado de una versión y la anuncia a las apps instaladas.
# Uso: herramientas/anunciar.sh 0.1.2     (CLAVE=ruta de la clave privada, que nunca va al repo)
set -euo pipefail
V="$1"; CLAVE="${CLAVE:-/mnt/project-files/corkodex-firma/corkodex.key}"
cd "$(dirname "$0")/.."
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
URL="https://github.com/benabhi/corkodex/releases/download/v$V/Corkodex_${V}_x64-setup.exe"
curl -fsSL -o "$T/instalador.exe" "$URL"
# tiene que ser el mismo archivo que GitHub registró al publicarlo
D=$(gh api "repos/benabhi/corkodex/releases/tags/v$V" --jq ".assets[]|select(.name==\"Corkodex_${V}_x64-setup.exe\")|.digest")
[ "sha256:$(sha256sum "$T/instalador.exe" | cut -d' ' -f1)" = "$D" ] || { echo "El instalador no coincide con el publicado"; exit 1; }
(cd "$T" && npx -y @tauri-apps/cli@2 signer sign -f "$CLAVE" -p "" "$T/instalador.exe" >/dev/null)
python3 - "$V" "$URL" "$T/instalador.exe.sig" <<'P'
import json, sys, datetime
v, url, sig = sys.argv[1:]
json.dump({'version': v, 'notes': open(f'docs/notas/{v}.md').read(), 'pub_date': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'platforms': {'windows-x86_64': {'signature': open(sig).read().strip(), 'url': url}}}, open('docs/windows.json', 'w'), ensure_ascii=False, indent=2)
P
echo "docs/windows.json anuncia la $V. Falta subirlo a main."
