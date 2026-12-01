# Recursos visuais da Google Play (ferramentas)

Ferramentas usadas para gerar `docs/lancamento/google-play/`. Não fazem parte do jogo.

| Arquivo | Gera | Como rodar |
|---|---|---|
| `icone.cjs` | `icone/bible-quest-icone-512.png` (512 × 512, RGBA) a partir de `tools/android/icone-frente.svg`, com a mesma composição do ícone do lançador (`tools/android/gerar-recursos.cjs`) | `node tools/google-play/icone.cjs tools/android/icone-frente.svg saida.png` e converter para RGBA (Pillow) |
| `personagem.cjs` | Personagem com fundo transparente, pelo renderizador do próprio jogo (`snapshot` de `src/character3d/runtime.ts`) | Servir o projeto com `npx vite --port 5179` e uma página temporária `_harness_destaque.html` (ver comentário no arquivo); depois `node tools/google-play/personagem.cjs saida.png feminino idle 0.35` |
| `destaque.cjs` | `destaque/bible-quest-destaque-1024x500.png`: mapa do Éden (`public/mapas/genesis/eden.webp`, faixa y 800–1327), personagem feminina, ícone oficial e título em Cinzel | `node tools/google-play/destaque.cjs <pasta-com-fundo.png-e-fem-recorte.png> <raiz-do-projeto> saida.png` |
| `capturas-emulador.cjs` | `capturas/*.png` no APK real | Fluxo `.github/workflows/capturas-google-play.yml` (emulador Android 16, perfil pixel_2, 1080 × 1920) |
