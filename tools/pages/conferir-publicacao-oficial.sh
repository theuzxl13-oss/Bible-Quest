#!/usr/bin/env bash
# Confere que o site oficial no ar veio do commit esperado do main:
# a última execução do deploy.yml no main terminou com sucesso, nesse commit, e não há outra
# em andamento ou na fila. Junto com conferir-oficial.cjs (byte a byte), garante que a raiz do
# pacote da prévia é exatamente o site oficial atual, sem arquivos a mais nem a menos.
# Uso: GH_TOKEN=... GITHUB_REPOSITORY=dono/repo conferir-publicacao-oficial.sh <sha-do-main>
set -euo pipefail
esperado="$1"
api="repos/${GITHUB_REPOSITORY}/actions/workflows/deploy.yml/runs?branch=main"
for st in in_progress queued waiting pending requested; do
  n=$(gh api "${api}&status=${st}" --jq '.total_count')
  if [ "$n" != "0" ]; then echo "::error::há publicação oficial (deploy.yml no main) com status ${st}; nada será publicado"; exit 1; fi
done
ultima=$(gh api "${api}&per_page=1" --jq '.workflow_runs[0] | "\(.head_sha) \(.status) \(.conclusion) \(.id)"')
read -r sha status conclusao id <<< "$ultima"
if [ "$status" != "completed" ] || [ "$conclusao" != "success" ] || [ "$sha" != "$esperado" ]; then
  echo "::error::a última publicação oficial (execução ${id}: ${sha:0:7}, ${status}/${conclusao}) não corresponde ao main ${esperado:0:7}; nada será publicado"
  exit 1
fi
echo "Site oficial publicado a partir do main ${esperado:0:7} (execução ${id}), sem outra publicação em andamento."
