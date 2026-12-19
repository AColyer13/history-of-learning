(function () {
  "use strict";

  var corpus = window.HOL_CORPUS;
  var app = document.getElementById("app");
  var nav = document.getElementById("site-nav");
  var navToggle = document.getElementById("nav-toggle");
  var themeToggle = document.getElementById("theme-toggle");
  var headerSearch = document.getElementById("header-search");
  var headerQ = document.getElementById("header-q");

  if (!corpus) {
    app.innerHTML = '<p class="error">The archive data failed to load.</p>';
    return;
  }

  var pagesByRoute = {};
  corpus.pages.forEach(function (page) {
    pagesByRoute[page.route] = page;
  });

  var restoreFindingsQuery = false;
  var findingsById = {};
  corpus.findings.forEach(function (row) {
    findingsById[row.id] = row;
  });

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("hol-theme", theme); } catch (e) {}
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }

  setTheme(currentTheme());
  themeToggle.addEventListener("click", function () {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
  });

  navToggle.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  headerSearch.addEventListener("submit", function (event) {
    event.preventDefault();
    var q = headerQ.value.trim();
    location.hash = q ? "#/search?q=" + encodeURIComponent(q) : "#/search";
  });

  function parseHash() {
    var raw = (location.hash || "#/").replace(/^#/, "");
    if (!raw || raw === "/") return { path: "/", query: {} };
    var qIndex = raw.indexOf("?");
    var path = qIndex === -1 ? raw : raw.slice(0, qIndex);
    var search = qIndex === -1 ? "" : raw.slice(qIndex + 1);
    var query = {};
    search.split("&").forEach(function (pair) {
      if (!pair) return;
      var parts = pair.split("=");
      query[decodeURIComponent(parts[0])] = decodeURIComponent(parts[1] || "");
    });
    if (path.charAt(0) !== "/") path = "/" + path;
    return { path: path, query: query };
  }

  function fillNav() {
    var groups = {
      techniques: document.getElementById("nav-techniques"),
      memory: document.getElementById("nav-memory"),
      schools: document.getElementById("nav-schools")
    };
    corpus.syntheses.forEach(function (item) {
      var a = document.createElement("a");
      a.href = "#/" + item.route;
      a.setAttribute("data-nav", item.route);
      a.textContent = item.navLabel;
      groups[item.group].appendChild(a);
    });
  }

  function markNav(path) {
    var links = nav.querySelectorAll("a");
    links.forEach(function (link) {
      var href = (link.getAttribute("href") || "").replace(/^#/, "");
      var active = href === path || (path.indexOf(href + "/") === 0 && href !== "/");
      if (href === "/" && path === "/") active = true;
      link.classList.toggle("is-active", active);
    });
  }

  function pageByType(type) {
    return corpus.pages.filter(function (page) { return page.type === type; });
  }

  function excerpt(text, n) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (clean.length <= n) return clean;
    return clean.slice(0, n).replace(/\s+\S*$/, "") + "…";
  }

  function renderHome() {
    var counts = corpus.counts;
    var html = "";
    html += '<section class="hero">';
    html += '<p class="kicker">Public research archive</p>';
    html += "<h1>The History and Art of Learning</h1>";
    html += '<p class="lede">Dated, citable findings on how people have been taught, how memory was measured, and which study methods have recorded effects. Popular shortcuts such as learning styles are included only where a primary review or experiment states a countable result.</p>';
    html += '<div class="stats">';
    html += stat(counts.syntheses, "Syntheses");
    html += stat(counts.findings, "Findings");
    html += stat(counts.sources, "Sources");
    html += stat(counts.entities, "Entities");
    html += stat(counts.concepts, "Concepts");
    html += "</div></section>";

    html += groupSection("Study techniques and myths", "techniques");
    html += groupSection("Memory research", "memory");
    html += groupSection("Schools and universities", "schools");

    html += '<section class="group"><h2>Open the record</h2><div class="card-grid">';
    html += card("#/findings", "Table", "Findings explorer", "Browse every verified row in findings.tsv, with status, question, locator, and source.");
    html += card("#/brief", "Brief", "Research brief", "The eight prioritized questions and the keep rule that governed the citation record.");
    html += card("#/concepts/retrieval-practice", "Concept", "Retrieval practice", "Repeated testing, delayed recall, and the contested worked-example evidence.");
    html += card("#/concepts/learning-styles", "Concept", "Learning styles", "The crossover test, the missing interaction evidence, and the 2020 fifth-grade result.");
    html += "</div></section>";
    return html;
  }

  function stat(value, label) {
    return '<div class="stat"><strong>' + escapeHtml(value) + "</strong><span>" + escapeHtml(label) + "</span></div>";
  }

  function card(href, meta, title, body) {
    return '<a class="card" href="' + href + '"><span class="meta">' + escapeHtml(meta) + "</span><h3>" +
      escapeHtml(title) + "</h3><p>" + escapeHtml(body) + "</p></a>";
  }

  function groupSection(title, group) {
    var html = '<section class="group"><h2>' + escapeHtml(title) + '</h2><div class="card-grid">';
    corpus.syntheses.filter(function (item) { return item.group === group; }).forEach(function (item) {
      html += '<a class="card" href="#/' + item.route + '"><span class="meta">Question ' +
        escapeHtml(item.question) + "</span><h3>" + escapeHtml(item.title) + "</h3><p>" +
        escapeHtml(item.excerpt) + "</p></a>";
    });
    html += "</div></section>";
    return html;
  }

  function renderCatalog(type, heading, intro) {
    var pages = pageByType(type).slice().sort(function (a, b) {
      return a.title.localeCompare(b.title);
    });
    var html = '<header class="article-header"><p class="kicker">Catalog</p><h1>' +
      escapeHtml(heading) + "</h1><p class=\"lede\">" + escapeHtml(intro) + "</p></header>";
    html += '<ul class="catalog-list">';
    pages.forEach(function (page) {
      html += '<li><a href="#/' + page.route + '"><span>' + escapeHtml(page.title) +
        '</span><span class="meta">' + escapeHtml(page.slug) + "</span></a></li>";
    });
    html += "</ul>";
    return html;
  }

  function renderArticle(page) {
    if (!page) return '<p class="error">That page is not in the archive.</p>';
    var html = '<article class="prose">';
    html += '<header class="article-header"><p class="crumbs"><a href="#/">Home</a> / ' +
      escapeHtml(page.typeLabel) + " / " + escapeHtml(page.title) + '</p><p class="kicker">' +
      escapeHtml(page.typeLabel) + "</p><h1>" + escapeHtml(page.title) + "</h1></header>";
    html += page.html;
    html += "</article>";
    return html;
  }

  function uniqueValues(rows, key) {
    var seen = {};
    var out = [];
    rows.forEach(function (row) {
      var value = String(row[key]);
      if (!seen[value]) {
        seen[value] = true;
        out.push(value);
      }
    });
    return out.sort(function (a, b) {
      var na = Number(a);
      var nb = Number(b);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }

  function renderFindings(query) {
    var q = (query.q || "").toLowerCase();
    var status = query.status || "";
    var question = query.question || "";
    var cycle = query.cycle || "";
    var rows = corpus.findings.filter(function (row) {
      if (status && row.status !== status) return false;
      if (question && String(row.question_n) !== String(question)) return false;
      if (cycle && String(row.cycle) !== String(cycle)) return false;
      if (!q) return true;
      var hay = [row.id, row.claim, row.note, row.locator, row.source_url, row.source_tier, row.status]
        .join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    var html = '<header class="article-header"><p class="kicker">Frozen citation table</p>';
    html += "<h1>Findings explorer</h1>";
    html += '<p class="lede">Every row below is taken from <code>research/findings.tsv</code>. The table currently holds ' +
      corpus.findings.length + " claims, F" + corpus.findings[0].id.slice(1) + "–" +
      corpus.findings[corpus.findings.length - 1].id + ". Later wiki pages discuss questions 9–11; those pages are in the catalog, and this explorer does not invent rows that the frozen table does not contain.</p></header>";

    html += '<form class="filter-bar" id="findings-filters">';
    html += '<input type="search" name="q" placeholder="Filter claims, notes, locators…" value="' + escapeHtml(query.q || "") + '">';
    html += select("status", "All statuses", uniqueValues(corpus.findings, "status"), status);
    html += select("question", "All questions", uniqueValues(corpus.findings, "question_n"), question);
    html += select("cycle", "All cycles", uniqueValues(corpus.findings, "cycle"), cycle);
    html += "</form>";
    html += "<p>" + rows.length + " matching row" + (rows.length === 1 ? "" : "s") + ".</p>";

    if (!rows.length) {
      html += '<p class="empty">No findings match those filters.</p>';
      return html;
    }

    html += '<div class="table-wrap"><table class="findings-table"><thead><tr>';
    html += "<th>ID</th><th>Status</th><th>Q</th><th>Claim</th><th>Locator</th>";
    html += "</tr></thead><tbody>";
    rows.forEach(function (row) {
      html += "<tr>";
      html += '<td><a href="#/findings/' + encodeURIComponent(row.id) + '">' + escapeHtml(row.id) + "</a></td>";
      html += '<td><span class="badge ' + escapeHtml(row.status) + '">' + escapeHtml(row.status) + "</span></td>";
      html += "<td>" + escapeHtml(row.question_n) + "</td>";
      html += "<td>" + escapeHtml(row.claim) + "</td>";
      html += "<td>" + escapeHtml(row.locator) + "</td>";
      html += "</tr>";
    });
    html += "</tbody></table></div>";
    return html;
  }

  function select(name, allLabel, values, current) {
    var html = '<select name="' + name + '"><option value="">' + escapeHtml(allLabel) + "</option>";
    values.forEach(function (value) {
      html += '<option value="' + escapeHtml(value) + '"' + (String(current) === String(value) ? " selected" : "") + ">" +
        escapeHtml(value) + "</option>";
    });
    html += "</select>";
    return html;
  }

  function renderFinding(id) {
    var row = findingsById[id];
    if (!row) return '<p class="error">No finding with that identifier is in findings.tsv.</p>';
    var html = '<article class="finding-detail">';
    html += '<header class="article-header"><p class="crumbs"><a href="#/findings">Findings</a> / ' +
      escapeHtml(row.id) + '</p><p class="kicker">Finding</p><h1>' + escapeHtml(row.id) +
      ' <span class="badge ' + escapeHtml(row.status) + '">' + escapeHtml(row.status) + "</span></h1></header>";
    html += "<dl>";
    html += "<dt>Claim</dt><dd>" + escapeHtml(row.claim) + "</dd>";
    html += "<dt>Cycle / question</dt><dd>Cycle " + escapeHtml(row.cycle) + ", question " + escapeHtml(row.question_n) + "</dd>";
    html += "<dt>Locator</dt><dd>" + escapeHtml(row.locator) + "</dd>";
    html += "<dt>Source tier</dt><dd>" + escapeHtml(row.source_tier) + "</dd>";
    html += '<dt>Source URL</dt><dd><a href="' + escapeHtml(row.source_url) + '" rel="noopener noreferrer">' +
      escapeHtml(row.source_url) + "</a></dd>";
    html += "<dt>Note</dt><dd>" + escapeHtml(row.note) + "</dd>";
    html += "</dl></article>";
    return html;
  }

  function searchCorpus(q) {
    var needle = q.toLowerCase();
    var results = [];
    corpus.pages.forEach(function (page) {
      var hay = (page.title + " " + page.text + " " + page.slug + " " + page.type).toLowerCase();
      if (hay.indexOf(needle) !== -1) {
        results.push({
          href: "#/" + page.route,
          type: page.typeLabel,
          title: page.title,
          snippet: snippet(page.text, needle)
        });
      }
    });
    corpus.findings.forEach(function (row) {
      var hay = [row.id, row.claim, row.note, row.locator, row.source_tier].join(" ").toLowerCase();
      if (hay.indexOf(needle) !== -1) {
        results.push({
          href: "#/findings/" + row.id,
          type: "Finding",
          title: row.id + " · " + row.status,
          snippet: snippet(row.claim, needle)
        });
      }
    });
    return results;
  }

  function snippet(text, needle) {
    var clean = String(text || "").replace(/\s+/g, " ");
    var idx = clean.toLowerCase().indexOf(needle);
    if (idx === -1) return excerpt(clean, 180);
    var start = Math.max(0, idx - 70);
    var piece = clean.slice(start, start + 200);
    return (start > 0 ? "…" : "") + piece + (start + 200 < clean.length ? "…" : "");
  }

  function renderSearch(query) {
    var q = query.q || "";
    var type = query.type || "";
    var html = '<header class="article-header"><p class="kicker">Full-text search</p><h1>Search the archive</h1>';
    html += '<p class="lede">Search syntheses, findings, sources, entities, concepts, and the research brief.</p></header>';
    html += '<form class="search-panel" id="search-form">';
    html += '<input type="search" name="q" value="' + escapeHtml(q) + '" placeholder="Search the archive" autofocus>';
    html += "</form>";
    html += '<div class="chip-row" id="search-types">';
      ["", "synthesis", "finding", "source", "entity", "concept"].forEach(function (value) {
      var label = value ? value.charAt(0).toUpperCase() + value.slice(1) + "s" : "All";
      if (value === "synthesis") label = "Syntheses";
      if (value === "entity") label = "Entities";
      html += '<button type="button" class="chip' + (type === value ? " is-active" : "") + '" data-type="' +
        value + '">' + label + "</button>";
    });
    html += "</div>";

    if (!q) {
      html += '<p class="empty">Enter a word, claim ID, name, or statute to search.</p>';
      return html;
    }

    var rank = { Synthesis: 1, Finding: 2, Concept: 3, Source: 4, Entity: 5, Brief: 6 };
    var results = searchCorpus(q).filter(function (item) {
      if (!type) return true;
      return item.type.toLowerCase() === type || (type === "synthesis" && item.type === "Synthesis") ||
        (type === "finding" && item.type === "Finding") ||
        (type === "source" && item.type === "Source") ||
        (type === "entity" && item.type === "Entity") ||
        (type === "concept" && item.type === "Concept");
    }).sort(function (a, b) {
      return (rank[a.type] || 9) - (rank[b.type] || 9);
    });

    html += "<p>" + results.length + " result" + (results.length === 1 ? "" : "s") + " for “" + escapeHtml(q) + "”.</p>";
    if (!results.length) {
      html += '<p class="empty">No pages or findings match that search.</p>';
      return html;
    }
    html += '<ul class="result-list">';
    results.forEach(function (item) {
      html += "<li><a href=\"" + item.href + "\"><span class=\"meta\">" + escapeHtml(item.type) +
        "</span><h3>" + escapeHtml(item.title) + "</h3><p>" + escapeHtml(item.snippet) + "</p></a></li>";
    });
    html += "</ul>";
    return html;
  }

  function bindFindingsFilters() {
    var form = document.getElementById("findings-filters");
    if (!form) return;
    function apply() {
      var params = [];
      ["q", "status", "question", "cycle"].forEach(function (name) {
        var value = form.elements[name].value.trim();
        if (value) params.push(encodeURIComponent(name) + "=" + encodeURIComponent(value));
      });
      location.hash = "#/findings" + (params.length ? "?" + params.join("&") : "");
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      apply();
    });
    form.addEventListener("change", apply);
    form.elements.q.addEventListener("input", function () {
      restoreFindingsQuery = true;
      apply();
    });
    if (restoreFindingsQuery) {
      form.elements.q.focus();
      var end = form.elements.q.value.length;
      form.elements.q.setSelectionRange(end, end);
      restoreFindingsQuery = false;
    }
  }

  function bindSearch(query) {
    var form = document.getElementById("search-form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var q = form.elements.q.value.trim();
        var type = query.type || "";
        var hash = "#/search";
        var params = [];
        if (q) params.push("q=" + encodeURIComponent(q));
        if (type) params.push("type=" + encodeURIComponent(type));
        location.hash = hash + (params.length ? "?" + params.join("&") : "");
      });
    }
    var chips = document.getElementById("search-types");
    if (chips) {
      chips.addEventListener("click", function (event) {
        var button = event.target.closest("button[data-type]");
        if (!button) return;
        var type = button.getAttribute("data-type") || "";
        var q = query.q || "";
        var params = [];
        if (q) params.push("q=" + encodeURIComponent(q));
        if (type) params.push("type=" + encodeURIComponent(type));
        location.hash = "#/search" + (params.length ? "?" + params.join("&") : "");
      });
    }
  }

  function render() {
    var parsed = parseHash();
    var path = parsed.path;
    var query = parsed.query;
    var html = "";
    var title = "The History and Art of Learning";

    if (path === "/" || path === "") {
      html = renderHome();
    } else if (path === "/findings") {
      html = renderFindings(query);
      title = "Findings explorer · " + title;
    } else if (path.indexOf("/findings/") === 0) {
      html = renderFinding(decodeURIComponent(path.slice("/findings/".length)));
      title = path.slice("/findings/".length) + " · " + title;
    } else if (path === "/search") {
      html = renderSearch(query);
      title = "Search · " + title;
    } else if (path === "/syntheses") {
      html = renderCatalog("synthesis", "Syntheses", "Eleven question pages covering study techniques, memory research, and the history of schools.");
      title = "Syntheses · " + title;
    } else if (path === "/sources") {
      html = renderCatalog("source", "Sources", "Opened papers, statutes, editions, and replications.");
      title = "Sources · " + title;
    } else if (path === "/entities") {
      html = renderCatalog("entity", "Entities", "People and institutions named in the record.");
      title = "Entities · " + title;
    } else if (path === "/concepts") {
      html = renderCatalog("concept", "Concepts", "Study techniques, legal rules, and measurement ideas.");
      title = "Concepts · " + title;
    } else {
      var route = path.replace(/^\//, "");
      var page = pagesByRoute[route];
      html = renderArticle(page);
      if (page) title = page.title + " · The History and Art of Learning";
    }

    app.innerHTML = html;
    document.title = title;
    headerQ.value = path === "/search" ? (query.q || "") : "";
    markNav(path);
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    bindFindingsFilters();
    bindSearch(query);
    window.scrollTo(0, 0);
  }

  document.getElementById("skip-link").addEventListener("click", function (event) {
    event.preventDefault();
    document.getElementById("main").focus();
  });

  fillNav();
  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = "#/";
  else render();
})();
