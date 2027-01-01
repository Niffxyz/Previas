# Template Multi-Site — Barbearias (1 Repo → 10+ URLs na Vercel)

Um único repositório estático que gera **1 landing page personalizada por arquivo JSON**, mantendo a raiz pública neutra (sem expor concorrentes) e um painel local com botão de copiar links em `painel-links.html`.

## Estrutura

```text
templates/barbearia/
├── README.md
├── vercel.json           # Config de build/output para Vercel
├── .gitignore            # Mantém painel-links.html fora do Git
├── build.js              # Gerador Node.js (0 dependências)
├── painel-links.html     # Gerado localmente (fora do Git) com links + copiar URL
├── src/
│   ├── template.html     # HTML mestre com SEO e OpenGraph por cliente
│   ├── styles.css        # 3 temas reais: classico, urbano, editorial
│   └── app.js            # Menu mobile, copiar endereço e troca ?tema=
├── dados/
│   └── <slug>.json       # 1 JSON enxuto por barbearia
└── docs/                 # Saída gerada automaticamente (deploy na Vercel)
    ├── .nojekyll
    ├── index.html        # Página neutra (não expõe lista de clientes)
    ├── assets/
    │   ├── styles.css
    │   └── app.js
    └── <slug>/index.html # Página estática pronta da barbearia
```

## Como usar no dia a dia

1. **Adicionar nova barbearia:** crie `dados/nome-da-barbearia.json` copiando qualquer arquivo existente em `dados/`.
2. **Gerar os sites e atualizar o painel local:**
   ```powershell
   node build.js
   ```
3. **Subir no GitHub:** faça `git add .`, `git commit` e `git push`. A Vercel detecta automaticamente e publica as novas URLs.
4. **Copiar links para envio:** abra `painel-links.html` no navegador, informe a URL base da Vercel uma única vez e clique em **Copiar link**.
5. **Testar variações de tema na URL:** qualquer prévia aceita:
   - `?tema=classico` (preto quente + latão fosco)
   - `?tema=urbano` (grafite azulado + terracota)
   - `?tema=editorial` (papel claro + verde-floresta)

## Deploy na Vercel (1 repositório para todas as prévias)

1. Acesse [vercel.com](https://vercel.com) → **Add New… → Project**.
2. Importe o repositório **`Niffxyz/Previas`**.
3. Clique em **Deploy** direto — o arquivo `vercel.json` já define `buildCommand: "node build.js"`, `outputDirectory: "docs"` e `cleanUrls: true`.
4. Cada barbearia ficará publicada em:
   - `https://<seu-projeto>.vercel.app/<slug>`
5. **Dica de privacidade:** usando a Vercel, você pode mudar o repositório `Niffxyz/Previas` para **Private** no GitHub sem pagar nada — a Vercel continua fazendo deploy normalmente.

## Por que `build.js` → `docs/<slug>/index.html` é melhor que `?c=slug`

- Ao colar o link no WhatsApp ou Direct, o **card de prévia (OpenGraph)** já exibe o nome e a cidade reais da barbearia.
- Se alguém apagar o `/<slug>` da URL, cai numa página neutra (`Prévia de Projeto`) sem ver os concorrentes.
- Funciona localmente abrindo `docs/<slug>/index.html` direto no navegador (`file://`) sem erro de CORS.
