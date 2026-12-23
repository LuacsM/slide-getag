# slide-getag

Apresentação da GETAG (DETIN · SEDUC-AM) à alta gestão: o que entregamos, o que estamos fazendo e o que vamos fazer.
Feita com Reveal.js, GSAP e Three.js, em 16:9.

## Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:5173/. Navegação: ← → · F tela cheia · S notas do apresentador.

## Estrutura

- `index.html` — conteúdo dos 18 slides
- `src/main.js` — coreografia das animações (GSAP) e gráficos
- `src/scene.js` — fundo de partículas (Three.js)
- `src/style.css` — estilo da versão clara
- `src/data.json` — números usados nos slides (gerado por `npm run data`)
- `assets/` — logos DETIN-GETAG, Governo do Amazonas e SEDUC
- `assets/equipe/` e `src/equipe.json` — fotos padronizadas e funções da equipe (gerados por `npm run equipe` a partir de `IMG DA EQUIPE/`)
- `scripts/shoot.mjs` — verificação visual com Playwright

## Relatório GETAG (PDF)

```bash
npm run relatorio
```

Gera `relatorio/Relatorio-GETAG.pdf` (versão padrão) e `relatorio/Relatorio-GETAG-timbrado.pdf` (papel timbrado da SEDUC), com sumário e numeração de páginas. Requer Google Chrome (ou Edge) e Python com PyMuPDF.

- `scripts/relatorio.mjs` — conteúdo do relatório e geração dos PDFs
- `scripts/relatorio.css` e `scripts/relatorio-timbrado.css` — diagramação das duas versões
- `scripts/timbrado.css`, `scripts/aplica-timbrado.py` e `assets/timbrado/` — papel timbrado aplicado em todas as páginas
- `scripts/preenchimento.py` — mede o preenchimento das páginas para evitar páginas quase vazias
