#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT_DIR = __dirname;
const SRC_DIR = path.join(ROOT_DIR, "src");
const DATA_DIR = path.join(ROOT_DIR, "dados");
const OUT_DIR = path.join(ROOT_DIR, "docs");
const ASSETS_OUT_DIR = path.join(OUT_DIR, "assets");
const LOCAL_PANEL_PATH = path.join(ROOT_DIR, "painel-links.html");

const VALID_THEMES = {
  classico: { label: "Clássico", themeColor: "#11100E" },
  urbano: { label: "Urbano", themeColor: "#0E1116" },
  editorial: { label: "Editorial", themeColor: "#F4F1EA" }
};

const ICON_WHATSAPP =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>' +
  "</svg>";

const ICON_INSTAGRAM =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>' +
  '<path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>' +
  '<line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>' +
  "</svg>";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanHandle(ig) {
  return String(ig || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/\/+$/, "");
}

function cleanDigits(wa) {
  return String(wa || "").replace(/\D/g, "");
}

function buildWaUrl(digits, message) {
  if (!digits) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function buildIgUrl(handle) {
  if (!handle) return "";
  return `https://instagram.com/${encodeURIComponent(handle)}`;
}

function buildMapsUrl(data) {
  const query = `${data.nome}, ${data.endereco}, ${data.bairro}, ${data.cidade} - ${data.uf}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function renderTemplate(template, vars) {
  let output = template;
  for (const [key, val] of Object.entries(vars)) {
    const token = `{{${key}}}`;
    output = output.split(token).join(String(val));
  }
  return output;
}

function renderClientPage(template, data) {
  const tema = Object.prototype.hasOwnProperty.call(VALID_THEMES, data.tema)
    ? data.tema
    : "classico";
  const themeColor = VALID_THEMES[tema].themeColor;

  const waDigits = cleanDigits(data.whatsapp);
  const igHandle = cleanHandle(data.instagram);
  const hasWa = waDigits.length >= 10;
  const hasIg = igHandle.length > 0;

  if (!hasWa && !hasIg) {
    throw new Error(`Lead "${data.slug}" precisa ter pelo menos whatsapp ou instagram preenchido.`);
  }

  const msgBase = `Olá! Vim pelo site da ${data.nome} e gostaria de agendar um horário.`;
  const ctaPrimaryUrl = hasWa ? buildWaUrl(waDigits, msgBase) : buildIgUrl(igHandle);
  const ctaPrimaryLabel = hasWa ? "Agendar pelo WhatsApp" : "Agendar pelo Instagram";
  const ctaShortLabel = hasWa ? "WhatsApp" : "Instagram";
  const ctaPrimaryIcon = hasWa ? ICON_WHATSAPP : ICON_INSTAGRAM;
  const canalPrincipalLabel = hasWa ? "WhatsApp" : "Instagram";
  const contatoResumo = hasWa
    ? data.telefoneExibicao || waDigits
    : `@${igHandle}`;

  let ctaSecondaryHtml = "";
  if (hasWa && hasIg) {
    ctaSecondaryHtml =
      `<a class="btn btn-secondary btn-block" href="${escapeHtml(buildIgUrl(igHandle))}" target="_blank" rel="noopener noreferrer">` +
      ICON_INSTAGRAM +
      `<span>Ver Instagram (@${escapeHtml(igHandle)})</span>` +
      `</a>`;
  }

  const bookingCopy = hasWa
    ? "Envie uma mensagem direta no WhatsApp para consultar horários disponíveis hoje ou agendar para a semana."
    : `Envie um Direct no Instagram @${igHandle} para consultar horários disponíveis hoje ou agendar para a semana.`;

  const servicosHtml = (Array.isArray(data.servicos) ? data.servicos : [])
    .map((s) => {
      const svcMsg = `Olá! Vim pelo site da ${data.nome} e gostaria de agendar: ${s.nome}.`;
      const svcUrl = hasWa ? buildWaUrl(waDigits, svcMsg) : buildIgUrl(igHandle);
      return (
        `<li class="service-row">` +
        `<div class="service-main">` +
        `<p class="service-name">${escapeHtml(s.nome)}</p>` +
        `<p class="service-desc">${escapeHtml(s.descricao)}</p>` +
        `</div>` +
        `<span class="service-duration tabular">${escapeHtml(s.duracao)}</span>` +
        `<span class="service-price tabular">${escapeHtml(s.preco)}</span>` +
        `<a class="service-action" href="${escapeHtml(svcUrl)}" target="_blank" rel="noopener noreferrer">Agendar</a>` +
        `</li>`
      );
    })
    .join("\n          ");

  const diferenciaisHtml = (Array.isArray(data.diferenciais) ? data.diferenciais : [])
    .map(
      (d) =>
        `<article class="feature-item">` +
        `<span class="feature-marker" aria-hidden="true"></span>` +
        `<h3>${escapeHtml(d.titulo)}</h3>` +
        `<p>${escapeHtml(d.texto)}</p>` +
        `</article>`
    )
    .join("\n          ");

  const horarios = Array.isArray(data.horarios) ? data.horarios : [];
  const horariosHtml = horarios
    .map(
      (h) =>
        `<tr><td>${escapeHtml(h.dia)}</td><td class="tabular">${escapeHtml(h.hora)}</td></tr>`
    )
    .join("\n                ");

  const horarioResumo = horarios.length > 0
    ? `${horarios[0].dia}: ${horarios[0].hora}`
    : "Consulte disponibilidade";

  const enderecoCompleto = `${data.endereco}, ${data.bairro}, ${data.cidade} - ${data.uf}`;
  const metaDescription = `${data.nome} em ${data.bairro}, ${data.cidade} - ${data.uf}. Confira serviços, endereço, horários e agende seu horário direto.`;

  return renderTemplate(template, {
    tema,
    themeColor,
    nome: escapeHtml(data.nome),
    monograma: escapeHtml(data.monograma || data.nome.slice(0, 2).toUpperCase()),
    headline: escapeHtml(data.headline),
    subtitulo: escapeHtml(data.subtitulo),
    cidade: escapeHtml(data.cidade),
    uf: escapeHtml(data.uf),
    bairro: escapeHtml(data.bairro),
    endereco: escapeHtml(data.endereco),
    enderecoCompleto: escapeHtml(enderecoCompleto),
    metaDescription: escapeHtml(metaDescription),
    ctaPrimaryUrl: escapeHtml(ctaPrimaryUrl),
    ctaPrimaryLabel: escapeHtml(ctaPrimaryLabel),
    ctaShortLabel: escapeHtml(ctaShortLabel),
    ctaPrimaryIcon,
    ctaSecondaryHtml,
    canalPrincipalLabel: escapeHtml(canalPrincipalLabel),
    contatoResumo: escapeHtml(contatoResumo),
    bookingCopy: escapeHtml(bookingCopy),
    mapsUrl: escapeHtml(buildMapsUrl(data)),
    horarioResumo: escapeHtml(horarioResumo),
    servicosHtml,
    diferenciaisHtml,
    horariosHtml
  });
}

function renderPublicRootPage() {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Prévia de Projeto</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #f4f1ea;
      color: #171614;
      font-family: "Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      line-height: 1.6;
    }
    main {
      width: 100%;
      max-width: 480px;
      background: #ffffff;
      border: 1px solid #dfd9cd;
      border-radius: 10px;
      padding: 36px 32px;
    }
    h1 {
      margin: 0 0 12px;
      font-family: "Barlow Condensed", sans-serif;
      font-size: 2.2rem;
      font-weight: 800;
      text-transform: uppercase;
      line-height: 1.02;
      letter-spacing: -0.01em;
    }
    p {
      margin: 0;
      color: #5a554e;
      font-size: 0.98rem;
    }
  </style>
</head>
<body>
  <main>
    <h1>Prévia de Projeto</h1>
    <p>Acesse a prévia pelo link exclusivo enviado no WhatsApp ou Instagram.</p>
  </main>
</body>
</html>
`;
}

function renderLocalPanelPage(sites) {
  const rowsHtml = sites
    .map((site) => {
      const temaInfo = VALID_THEMES[site.tema] || VALID_THEMES.classico;
      const canal = cleanDigits(site.whatsapp).length >= 10 ? "WhatsApp" : "Instagram";
      const contato = canal === "WhatsApp"
        ? site.telefoneExibicao || site.whatsapp
        : `@${cleanHandle(site.instagram)}`;
      return `
        <tr>
          <td>
            <strong class="row-name">${escapeHtml(site.nome)}</strong>
            <span class="row-sub">${escapeHtml(site.bairro)} · ${escapeHtml(site.cidade)} - ${escapeHtml(site.uf)}</span>
          </td>
          <td>
            <span class="tag tag-${escapeHtml(canal.toLowerCase())}">${escapeHtml(canal)}</span>
            <span class="row-sub tabular">${escapeHtml(contato)}</span>
          </td>
          <td><span class="tag tag-tema">${escapeHtml(temaInfo.label)}</span></td>
          <td class="cell-actions">
            <div class="action-buttons">
              <a class="btn-link" href="./docs/${escapeHtml(site.slug)}/index.html">Abrir local</a>
              <button type="button" class="btn-copy" data-slug="${escapeHtml(site.slug)}">Copiar link</button>
            </div>
            <div class="theme-links">
              <a href="./docs/${escapeHtml(site.slug)}/index.html?tema=classico">Clássico</a>
              <a href="./docs/${escapeHtml(site.slug)}/index.html?tema=urbano">Urbano</a>
              <a href="./docs/${escapeHtml(site.slug)}/index.html?tema=editorial">Editorial</a>
            </div>
          </td>
        </tr>`;
    })
    .join("\n");

  const citiesCount = new Set(sites.map((s) => `${s.cidade}-${s.uf}`)).size;
  const waCount = sites.filter((s) => cleanDigits(s.whatsapp).length >= 10).length;
  const igCount = sites.length - waCount;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Painel Local de Links — Prévias de Barbearias</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #f4f1ea;
      color: #171614;
      line-height: 1.5;
    }
    .wrap {
      max-width: 1080px;
      margin: 0 auto;
      padding: 40px 24px 64px;
    }
    header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      padding-bottom: 22px;
      border-bottom: 1px solid #d5cec0;
      margin-bottom: 22px;
    }
    h1 {
      margin: 0;
      font-family: "Barlow Condensed", sans-serif;
      font-size: clamp(2.1rem, 4vw, 3rem);
      font-weight: 800;
      text-transform: uppercase;
      line-height: 1;
    }
    .meta {
      color: #5a554e;
      font-size: 0.92rem;
      font-variant-numeric: tabular-nums;
    }
    .base-url-bar {
      background: #ffffff;
      border: 1px solid #dfd9cd;
      border-radius: 10px;
      padding: 16px 18px;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .base-url-bar label {
      font-size: 0.86rem;
      font-weight: 700;
      color: #171614;
      white-space: nowrap;
    }
    .base-url-bar input {
      flex: 1 1 280px;
      padding: 9px 12px;
      border: 1px solid #c8c0b1;
      border-radius: 6px;
      font-family: inherit;
      font-size: 0.9rem;
      color: #171614;
      background: #faf8f4;
    }
    .base-url-bar input:focus {
      outline: 2px solid #14532d;
      outline-offset: 1px;
      background: #ffffff;
    }
    .base-url-hint {
      width: 100%;
      font-size: 0.78rem;
      color: #5a554e;
    }
    .table-box {
      background: #ffffff;
      border: 1px solid #dfd9cd;
      border-radius: 10px;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.92rem;
    }
    th {
      padding: 12px 16px;
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #5a554e;
      background: #faf8f4;
      border-bottom: 1px solid #dfd9cd;
    }
    td {
      padding: 16px;
      border-bottom: 1px solid #eeeae0;
      vertical-align: middle;
    }
    tr:last-child td { border-bottom: none; }
    .row-name { display: block; font-size: 1rem; color: #171614; }
    .row-sub { display: block; font-size: 0.82rem; color: #5a554e; margin-top: 2px; }
    .tag {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
    }
    .tag-whatsapp { background: #dcfce7; color: #166534; }
    .tag-instagram { background: #fce7f3; color: #9d174d; }
    .tag-tema { background: #edeae2; color: #3f3a34; }
    .cell-actions { white-space: nowrap; }
    .action-buttons {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn-link,
    .btn-copy {
      display: inline-flex;
      align-items: center;
      padding: 7px 14px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 0.83rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
    }
    .btn-link {
      background: #14532d;
      color: #ffffff;
      border: 1px solid #14532d;
    }
    .btn-link:hover { background: #1b6939; border-color: #1b6939; }
    .btn-copy {
      background: #ffffff;
      color: #171614;
      border: 1px solid #c8c0b1;
    }
    .btn-copy:hover { background: #faf8f4; border-color: #171614; }
    .btn-copy.copied {
      background: #dcfce7;
      border-color: #86efac;
      color: #166534;
    }
    .theme-links {
      display: flex;
      gap: 10px;
      margin-top: 6px;
      font-size: 0.78rem;
    }
    .theme-links a {
      color: #5a554e;
      text-decoration: none;
      font-weight: 600;
    }
    .theme-links a:hover { color: #171614; text-decoration: underline; }
    .tabular { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>Painel Local — Prévias</h1>
      </div>
      <div class="meta">${sites.length} sites · ${citiesCount} cidade(s) · ${waCount} WhatsApp · ${igCount} Instagram</div>
    </header>

    <div class="base-url-bar">
      <label for="baseUrlInput">URL base da Vercel</label>
      <input type="url" id="baseUrlInput" placeholder="https://previas.vercel.app" />
      <span class="base-url-hint">Este arquivo fica apenas no seu computador (fora do Git). Cole o link do projeto na Vercel para copiar os endereços prontos.</span>
    </div>

    <div class="table-box">
      <table>
        <thead>
          <tr>
            <th>Barbearia</th>
            <th>Canal</th>
            <th>Tema padrão</th>
            <th>Links da prévia</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
  </div>

  <script>
    (function () {
      var STORAGE_KEY = "previas_barbearia_base_url";
      var input = document.getElementById("baseUrlInput");
      try {
        input.value = localStorage.getItem(STORAGE_KEY) || "https://previas.vercel.app";
      } catch (e) {
        input.value = "https://previas.vercel.app";
      }

      input.addEventListener("input", function () {
        try {
          localStorage.setItem(STORAGE_KEY, input.value.trim());
        } catch (e) {}
      });

      function copyText(text, done) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {
            fallbackCopy(text, done);
          });
        } else {
          fallbackCopy(text, done);
        }
      }

      function fallbackCopy(text, done) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }

      document.querySelectorAll(".btn-copy").forEach(function (btn) {
        var defaultLabel = btn.textContent;
        var timer = null;
        btn.addEventListener("click", function () {
          var base = (input.value || "https://previas.vercel.app").trim().replace(/\\/+$/, "");
          var slug = btn.getAttribute("data-slug");
          var fullUrl = base + "/" + slug;
          copyText(fullUrl, function () {
            btn.textContent = "Copiado!";
            btn.classList.add("copied");
            if (timer) clearTimeout(timer);
            timer = setTimeout(function () {
              btn.textContent = defaultLabel;
              btn.classList.remove("copied");
            }, 1800);
          });
        });
      });
    })();
  </script>
</body>
</html>
`;
}

function build() {
  const templatePath = path.join(SRC_DIR, "template.html");
  const stylesPath = path.join(SRC_DIR, "styles.css");
  const appJsPath = path.join(SRC_DIR, "app.js");

  const template = fs.readFileSync(templatePath, "utf8");

  if (!fs.existsSync(DATA_DIR)) {
    throw new Error(`Pasta dados/ nao encontrada em: ${DATA_DIR}`);
  }

  const jsonFiles = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.toLowerCase().endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  if (jsonFiles.length === 0) {
    throw new Error("Nenhum arquivo .json encontrado em dados/.");
  }

  // Limpa apenas docs/ para garantir que arquivos antigos nao fiquem sobrando
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(ASSETS_OUT_DIR, { recursive: true });

  fs.copyFileSync(stylesPath, path.join(ASSETS_OUT_DIR, "styles.css"));
  fs.copyFileSync(appJsPath, path.join(ASSETS_OUT_DIR, "app.js"));
  fs.writeFileSync(path.join(OUT_DIR, ".nojekyll"), "", "utf8");

  const sites = [];
  const seenSlugs = new Set();

  for (const file of jsonFiles) {
    const raw = fs.readFileSync(path.join(DATA_DIR, file), "utf8");
    const data = JSON.parse(raw);

    if (!data.slug || !/^[a-z0-9-]+$/.test(data.slug)) {
      throw new Error(`Slug invalido em ${file}: "${data.slug}" (use apenas letras minusculas, numeros e hifen).`);
    }
    if (seenSlugs.has(data.slug)) {
      throw new Error(`Slug duplicado detectado: "${data.slug}"`);
    }
    seenSlugs.add(data.slug);

    const html = renderClientPage(template, data);
    const unresolved = html.match(/\{\{[^}]+\}\}/g);
    if (unresolved) {
      throw new Error(`Placeholders nao resolvidos em ${file}: ${unresolved.join(", ")}`);
    }

    const clientDir = path.join(OUT_DIR, data.slug);
    fs.mkdirSync(clientDir, { recursive: true });
    fs.writeFileSync(path.join(clientDir, "index.html"), html, "utf8");
    sites.push(data);
  }

  fs.writeFileSync(path.join(OUT_DIR, "index.html"), renderPublicRootPage(), "utf8");
  fs.writeFileSync(LOCAL_PANEL_PATH, renderLocalPanelPage(sites), "utf8");

  console.log(`Build concluido: ${sites.length} site(s) gerado(s) em ${OUT_DIR}`);
  console.log(`Painel local atualizado em ${LOCAL_PANEL_PATH}`);
  for (const s of sites) {
    console.log(`  - docs/${s.slug}/index.html (tema: ${s.tema})`);
  }
}

build();
