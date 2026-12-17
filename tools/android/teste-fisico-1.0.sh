#!/usr/bin/env bash
# Teste físico da versão 1.0 num aparelho Android real (preparação do lançamento).
#
# Coleta medições REAIS do aparelho (nada aqui é estimado):
#   1. instalação do APK/AAB-APKs;  2. partida a frio (3 vezes);
#   3. memória (PSS) na Central, depois de ir ao mapa e voltar 5 vezes;
#   4. quadros desenhados (gfxinfo) na Central;  5. pausa e retomada;
#   6. encerramento forçado e reabertura (o progresso precisa continuar);
#   7. modo avião;  8. log de erros, ANR e travamentos (logcat).
#
# Requisitos: adb no PATH, depuração USB ativa, um aparelho conectado.
# Uso: tools/android/teste-fisico-1.0.sh <arquivo.apk> <pasta-de-saída>
# As etapas que pedem toque na tela avisam e esperam ENTER.
set -uo pipefail
APK="${1:?informe o APK}"
SAIDA="${2:-teste-fisico-1.0}"
PKG=com.kzanntech.biblequest
ACT="$PKG/.MainActivity"
mkdir -p "$SAIDA"
log() { echo "[$(date +%H:%M:%S)] $*" | tee -a "$SAIDA/resumo.txt"; }
espera() { read -r -p ">>> $* (ENTER para seguir) " _; }

log "aparelho: $(adb shell getprop ro.product.manufacturer) $(adb shell getprop ro.product.model)"
log "Android: $(adb shell getprop ro.build.version.release) (API $(adb shell getprop ro.build.version.sdk)); RAM: $(adb shell cat /proc/meminfo | head -1)"
log "WebView: $(adb shell dumpsys package com.google.android.webview | grep -m1 versionName)"

# 1. instalação limpa
adb uninstall "$PKG" > /dev/null 2>&1 || true
adb install "$APK" | tee -a "$SAIDA/resumo.txt"
adb logcat -c

# 2. partida a frio
for i in 1 2 3; do
  adb shell am force-stop "$PKG"; sleep 2
  adb shell am start -W -n "$ACT" | grep -E "TotalTime|WaitTime" | sed "s/^/partida a frio $i: /" | tee -a "$SAIDA/resumo.txt"
  sleep 8
done

espera "Crie um perfil, escolha um personagem e entre na Central"
adb shell dumpsys meminfo "$PKG" > "$SAIDA/memoria-central-1.txt"
log "PSS total na Central (1ª visita): $(grep -m1 'TOTAL PSS' "$SAIDA/memoria-central-1.txt" || grep -m1 'TOTAL' "$SAIDA/memoria-central-1.txt")"

# 3 e 4. ida e volta ao mapa
adb shell dumpsys gfxinfo "$PKG" reset > /dev/null
espera "Vá ao mapa da História e volte à Central 5 vezes; depois deixe na Central por 20 s"
adb shell dumpsys gfxinfo "$PKG" > "$SAIDA/quadros-central.txt"
adb shell dumpsys meminfo "$PKG" > "$SAIDA/memoria-central-6.txt"
log "PSS total na Central (6ª visita): $(grep -m1 'TOTAL PSS' "$SAIDA/memoria-central-6.txt" || grep -m1 'TOTAL' "$SAIDA/memoria-central-6.txt")"
log "quadros: $(grep -E 'Total frames rendered|Janky frames' "$SAIDA/quadros-central.txt" | tr '\n' ' ')"

# 5. pausa e retomada
adb shell input keyevent KEYCODE_HOME; sleep 30
adb shell am start -n "$ACT" > /dev/null; sleep 5
espera "Confira: a Central voltou sem recarregar e sem tela preta?"

# 6. encerramento forçado (o progresso precisa ficar)
espera "Jogue uma fase até o fim (estrelas e XP) e anote o XP do topo da Central"
adb shell am force-stop "$PKG"; sleep 3
adb shell am start -n "$ACT" > /dev/null; sleep 8
espera "Confira: o XP e a fase concluída continuam iguais?"

# 7. modo avião
espera "Ative o modo avião, feche e abra o jogo, jogue uma fase e volte à Central"

# 8. log
adb logcat -d -v time > "$SAIDA/logcat.txt"
grep -E "ANR in $PKG|FATAL EXCEPTION|Process $PKG.*has died|lowmemorykiller|chromium.*(Error|crash)|WebGL" "$SAIDA/logcat.txt" > "$SAIDA/problemas.txt" || true
log "linhas de problema no logcat: $(wc -l < "$SAIDA/problemas.txt") (ver problemas.txt)"
log "fim. Envie a pasta $SAIDA inteira."
