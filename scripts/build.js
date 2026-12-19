#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const RESEARCH = path.join(ROOT, "research");
const SITE_SRC = path.join(__dirname, "site");
const OUT = path.join(ROOT, "_site");

const EXPECTED = {
  syntheses: 11,
  sources: 20,
  entities: 11,
  concepts: 11
};

const SYNTHESIS_GROUPS = {
  "q1-study-technique-utility": { group: "techniques", question: 1 },
  "q2-repeated-testing-recall": { group: "memory", question: 2 },
  "q3-spacing-interval": { group: "memory", question: 3 },
  "q4-ebbinghaus-savings": { group: "memory", question: 4 },
  "q5-learning-styles-assessments": { group: "techniques", question: 5 },
  "q6-deliberate-practice-hours": { group: "techniques", question: 6 },
  "q7-privilegium-scholasticum": { group: "schools", question: 7 },
  "q8-elementary-education-act-1880": { group: "schools", question: 8 },
  "q9-elementary-education-act-1870": { group: "schools", question: 9 },
  "q10-employment-certificate-1876": { group: "schools", question: 10 },
  "q11-code-of-1876": { group: "schools", question: 11 }
};

const TYPE_LABELS = {
  synthesis: "Synthesis",
  source: "Source",
  entity: "Entity",
  concept: "Concept",
  brief: "Brief",
  index: "Index",
  log: "Log",
  "findings-log": "Findings log"
};

function fail(message) {
  console.error("build failed: " + message);
  process.exit(1);
}

function read(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function rmDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
}

function listMarkdown(dirPath) {
  if (!fs.existsSync(dirPath)) fail("missing directory " + dirPath);
  return fs
    .readdirSync(dirPath)
    .filter(function (name) {
      return name.endsWith(".md") && !name.startsWith(".");
    })
    .sort();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugFromFilename(name) {
  return name.replace(/\.md$/i, "");
}

function firstHeading(markdown, fallback) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback || "Untitled";
}

function stripMarkdown(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/[#>*_\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function excerptFrom(markdown) {
  const live = markdown.split(/^## (?:Live conclusion|Answer)\s*$/m)[1];
  const source = live || markdown.replace(/^#.*$/m, "");
  const text = stripMarkdown(source);
  if (text.length <= 180) return text;
  return text.slice(0, 180).replace(/\s+\S*$/, "") + "…";
}

function wikiHref(slug, slugIndex) {
  const target = slugIndex[slug];
  if (!target) return null;
  return "#/" + target.route;
}

function renderInline(text, slugIndex, findingIds) {
  const tokens = [];
  let remaining = text;

  function stash(html) {
    const key = "\u0000TOK" + tokens.length + "\u0000";
    tokens.push(html);
    return key;
  }

  remaining = remaining.replace(/`([^`]+)`/g, function (_, code) {
    return stash("<code>" + escapeHtml(code) + "</code>");
  });

  remaining = remaining.replace(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g, function (_, slug, label) {
    const clean = slug.trim();
    const href = wikiHref(clean, slugIndex);
    const fallback = slugIndex[clean] && slugIndex[clean].title ? slugIndex[clean].title : clean;
    const textLabel = escapeHtml((label || fallback).trim());
    if (!href) return stash(textLabel);
    return stash('<a href="' + href + '">' + textLabel + "</a>");
  });

  remaining = remaining.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
    const safeHref = href.trim();
    const external = /^https?:\/\//i.test(safeHref);
    const attrs = external ? ' rel="noopener noreferrer"' : "";
    return stash('<a href="' + escapeHtml(safeHref) + '"' + attrs + ">" + escapeHtml(label) + "</a>");
  });

  remaining = remaining.replace(/https?:\/\/[^\s<]+/g, function (url) {
    const trimmed = url.replace(/[),.;]+$/, "");
    const trailing = url.slice(trimmed.length);
    return stash(
      '<a href="' + escapeHtml(trimmed) + '" rel="noopener noreferrer">' + escapeHtml(trimmed) + "</a>"
    ) + trailing;
  });

  remaining = escapeHtml(remaining);
  remaining = remaining.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  remaining = remaining.replace(/(^|[^\*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  remaining = remaining.replace(/\bF\d{3}\b/g, function (id) {
    if (!findingIds[id]) return id;
    return '<a href="#/findings/' + id + '">' + id + "</a>";
  });

  remaining = remaining.replace(/\u0000TOK(\d+)\u0000/g, function (_, index) {
    return tokens[Number(index)];
  });
  return remaining;
}

function isTableDivider(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map(function (cell) {
    return cell.trim();
  });
}

function renderMarkdown(markdown, slugIndex, findingIds) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let i = 0;

  function inline(text) {
    return renderInline(text, slugIndex, findingIds);
  }

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const fence = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        fence.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      html.push("<pre><code>" + escapeHtml(fence.join("\n")) + "</code></pre>");
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      html.push("<h" + level + ">" + inline(heading[2].trim()) + "</h" + level + ">");
      i += 1;
      continue;
    }

    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      html.push("<hr>");
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      html.push("<blockquote>" + renderMarkdown(quote.join("\n"), slugIndex, findingIds) + "</blockquote>");
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      let table = "<table><thead><tr>";
      headers.forEach(function (cell) {
        table += "<th>" + inline(cell) + "</th>";
      });
      table += "</tr></thead><tbody>";
      rows.forEach(function (row) {
        table += "<tr>";
        headers.forEach(function (_, index) {
          table += "<td>" + inline(row[index] || "") + "</td>";
        });
        table += "</tr>";
      });
      table += "</tbody></table>";
      html.push(table);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const tag = ordered ? "ol" : "ul";
      const itemPattern = ordered ? /^\s*\d+\.\s+/ : /^\s*[-*+]\s+/;
      const items = [];
      while (i < lines.length) {
        if (!lines[i].trim()) {
          let look = i + 1;
          while (look < lines.length && !lines[look].trim()) look += 1;
          if (look < lines.length && itemPattern.test(lines[look])) {
            i = look;
            continue;
          }
          break;
        }
        if (!itemPattern.test(lines[i])) break;
        items.push(lines[i].replace(/^\s*(?:[-*+]|\d+\.)\s+/, ""));
        i += 1;
      }
      html.push(
        "<" + tag + ">" +
          items.map(function (item) {
            return "<li>" + inline(item) + "</li>";
          }).join("") +
          "</" + tag + ">"
      );
      continue;
    }

    const para = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1]))
    ) {
      para.push(lines[i]);
      i += 1;
    }
    html.push("<p>" + para.map(inline).join("<br>\n") + "</p>");
  }

  return html.join("\n");
}

function parseTsv(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n").filter(function (line) {
    return line.length > 0;
  });
  if (!lines.length) fail("findings.tsv is empty");
  const header = lines[0].split("\t");
  const required = ["id", "cycle", "question_n", "status", "claim", "source_url", "locator", "source_tier", "note"];
  required.forEach(function (column) {
    if (header.indexOf(column) === -1) fail("findings.tsv missing column " + column);
  });
  return lines.slice(1).map(function (line, index) {
    const cells = line.split("\t");
    if (cells.length !== header.length) {
      fail("findings.tsv row " + (index + 2) + " has " + cells.length + " columns");
    }
    const row = {};
    header.forEach(function (column, cellIndex) {
      row[column] = cells[cellIndex];
    });
    if (!/^F\d{3}$/.test(row.id)) fail("unexpected finding id " + row.id);
    return row;
  });
}

function collectAllowlist() {
  const files = [];

  function addFile(absPath, meta) {
    if (!fs.existsSync(absPath)) fail("allowlisted file missing: " + path.relative(ROOT, absPath));
    files.push(Object.assign({ absPath: absPath }, meta));
  }

  addFile(path.join(RESEARCH, "research-brief.md"), {
    type: "brief",
    slug: "brief",
    route: "brief"
  });
  addFile(path.join(RESEARCH, "findings-log.md"), {
    type: "findings-log",
    slug: "findings-log",
    route: "findings-log"
  });
  addFile(path.join(RESEARCH, "wiki", "index.md"), {
    type: "index",
    slug: "index",
    route: "index"
  });
  addFile(path.join(RESEARCH, "wiki", "log.md"), {
    type: "log",
    slug: "log",
    route: "log"
  });

  [
    ["syntheses", "synthesis"],
    ["sources", "source"],
    ["entities", "entity"],
    ["concepts", "concept"]
  ].forEach(function (pair) {
    const folder = pair[0];
    const type = pair[1];
    const dir = path.join(RESEARCH, "wiki", folder);
    const names = listMarkdown(dir);
    if (names.length !== EXPECTED[folder]) {
      fail(folder + " count is " + names.length + ", expected " + EXPECTED[folder]);
    }
    names.forEach(function (name) {
      const slug = slugFromFilename(name);
      addFile(path.join(dir, name), {
        type: type,
        slug: slug,
        route: folder + "/" + slug
      });
    });
  });

  const synthesisSlugs = files
    .filter(function (file) { return file.type === "synthesis"; })
    .map(function (file) { return file.slug; });
  Object.keys(SYNTHESIS_GROUPS).forEach(function (slug) {
    if (synthesisSlugs.indexOf(slug) === -1) fail("missing synthesis " + slug);
  });

  addFile(path.join(RESEARCH, "findings.tsv"), { type: "findings-table" });
  return files;
}

function copyFile(from, to) {
  ensureDir(path.dirname(to));
  fs.copyFileSync(from, to);
}

function build() {
  const allowlist = collectAllowlist();
  const findingsFile = allowlist.find(function (file) { return file.type === "findings-table"; });
  const findings = parseTsv(read(findingsFile.absPath));
  if (!findings.length) fail("findings.tsv has no data rows");

  const findingIds = {};
  findings.forEach(function (row) {
    findingIds[row.id] = true;
  });

  const markdownFiles = allowlist.filter(function (file) { return file.type !== "findings-table"; });
  const slugIndex = {};
  markdownFiles.forEach(function (file) {
    const markdown = read(file.absPath);
    file.markdown = markdown;
    file.title = firstHeading(markdown, TYPE_LABELS[file.type] || file.slug);
    slugIndex[file.slug] = file;
  });

  const pages = markdownFiles.map(function (file) {
    const markdown = file.markdown;
    const title = file.title;
    const body = markdown.replace(/^#\s+.+\n+/, "");
    return {
      type: file.type,
      typeLabel: TYPE_LABELS[file.type] || file.type,
      slug: file.slug,
      route: file.route,
      title: title,
      html: renderMarkdown(body, slugIndex, findingIds),
      text: stripMarkdown(markdown),
      excerpt: excerptFrom(markdown)
    };
  });

  const syntheses = pages
    .filter(function (page) { return page.type === "synthesis"; })
    .map(function (page) {
      const meta = SYNTHESIS_GROUPS[page.slug];
      return {
        slug: page.slug,
        route: page.route,
        title: page.title,
        excerpt: page.excerpt,
        group: meta.group,
        question: meta.question,
        navLabel: "Q" + meta.question + " · " + page.title.replace(/^Question\s+\d+\.\s*/, "")
      };
    })
    .sort(function (a, b) { return a.question - b.question; });

  const corpus = {
    title: "The History and Art of Learning",
    generatedFrom: [
      "research/research-brief.md",
      "research/findings.tsv",
      "research/findings-log.md",
      "research/wiki/"
    ],
    counts: {
      syntheses: pages.filter(function (page) { return page.type === "synthesis"; }).length,
      sources: pages.filter(function (page) { return page.type === "source"; }).length,
      entities: pages.filter(function (page) { return page.type === "entity"; }).length,
      concepts: pages.filter(function (page) { return page.type === "concept"; }).length,
      findings: findings.length,
      pages: pages.length
    },
    syntheses: syntheses,
    pages: pages,
    findings: findings
  };

  rmDir(OUT);
  ensureDir(OUT);
  ensureDir(path.join(OUT, "assets"));
  ensureDir(path.join(OUT, "data"));

  copyFile(path.join(SITE_SRC, "index.html"), path.join(OUT, "index.html"));
  copyFile(path.join(SITE_SRC, "assets", "site.css"), path.join(OUT, "assets", "site.css"));
  copyFile(path.join(SITE_SRC, "assets", "site.js"), path.join(OUT, "assets", "site.js"));
  copyFile(path.join(SITE_SRC, "assets", "favicon.svg"), path.join(OUT, "assets", "favicon.svg"));

  const corpusJs = "window.HOL_CORPUS = " + JSON.stringify(corpus) + ";\n";
  fs.writeFileSync(path.join(OUT, "data", "corpus.js"), corpusJs);
  fs.writeFileSync(path.join(OUT, "data", "corpus.json"), JSON.stringify(corpus, null, 2));
  fs.writeFileSync(path.join(OUT, ".nojekyll"), "");

  const indexHtml = read(path.join(OUT, "index.html"));
  if (indexHtml.indexOf('href="./assets/site.css"') === -1) fail("index.html is missing relative CSS path");
  if (indexHtml.indexOf('src="./assets/site.js"') === -1) fail("index.html is missing relative JS path");
  if (indexHtml.indexOf('src="./data/corpus.js"') === -1) fail("index.html is missing relative corpus path");
  if (!fs.existsSync(path.join(OUT, ".nojekyll"))) fail(".nojekyll was not written");

  const conceptText = pages
    .filter(function (page) { return page.type === "concept"; })
    .map(function (page) { return page.slug; })
    .join(" ");
  ["retrieval-practice", "distributed-practice", "deliberate-practice", "learning-styles", "savings-q"].forEach(
    function (slug) {
      if (conceptText.indexOf(slug) === -1) fail("missing concept " + slug);
    }
  );

  console.log(
    "built _site: " +
      corpus.counts.pages +
      " pages, " +
      corpus.counts.findings +
      " findings, " +
      corpus.counts.syntheses +
      " syntheses"
  );
}

build();
