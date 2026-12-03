#!/bin/sh
sleep 60
while true; do
  ARCHIVO="/respaldos/bic-$(date +%Y-%m-%d).archive"
  mongodump --uri "$MONGO_URI" --archive="$ARCHIVO" --gzip && echo "Respaldo guardado: $ARCHIVO"
  find /respaldos -name "bic-*.archive" -mtime +7 -delete
  sleep 86400
done
