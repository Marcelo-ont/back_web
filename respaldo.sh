#!/bin/sh
cd "$(dirname "$0")"
FECHA=$(date +%Y-%m-%d)
mkdir -p respaldos
docker compose exec -T mongo mongodump --db bic --archive > "respaldos/bic-$FECHA.archive"
echo "Respaldo guardado en respaldos/bic-$FECHA.archive"
