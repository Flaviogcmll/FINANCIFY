# FINANCIFY

O caderninho do dinheiro: o mês, o ano, as metas e para onde foi cada real. Irmão do GAMIFY, com o mesmo visual.
HTML + CSS + JavaScript puro, sem build e sem servidor. Funciona sem internet.
Os dados ficam só no aparelho (e numa cópia no Google Drive do dono), nunca no repositório.

Estado: versão 1.3, **no ar** em https://flaviogcmll.github.io/FINANCIFY/ (MÊS, ANO, METAS, AJUSTES, busca, consultor e Google Drive). As regras de trabalho estão no `CLAUDE.md`.

## Rodar no computador

```bash
python3 -m http.server 8080
```

Depois abrir `http://localhost:8080`.

## Publicar (GitHub Pages)

1. GitHub → este repositório → **Settings** → **General** → lá embaixo, **Danger Zone** → **Change visibility** → **Public**.
2. **Settings** → **Pages** → em *Build and deployment*, **Source: Deploy from a branch** → **Branch: main** e pasta **/ (root)** → **Save**.
3. Em 1 ou 2 minutos o app abre em `https://flaviogcmll.github.io/FINANCIFY/`. No celular: menu do navegador → **Adicionar à tela inicial**.

## Google Drive

O app usa o mesmo ID de acesso do Google do GAMIFY (os dois moram em `flaviogcmll.github.io`, então o Google Cloud não precisa de mudança).
Em AJUSTES → GOOGLE DRIVE, se o ID não aparecer sozinho, cole o mesmo do GAMIFY e toque em **ENTRAR E SINCRONIZAR**.
