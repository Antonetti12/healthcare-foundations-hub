
/* NANDA / NOC / NIC searchable library. Data is lazy-loaded from nnn-library-data.js */
(function () {
  var root = document.getElementById("lib");
  if (!root) return;
  var sel = document.getElementById("lib-type");
  var input = document.getElementById("lib-q");
  var clearBtn = document.getElementById("lib-clear");
  var countEl = document.getElementById("lib-count");
  var list = document.getElementById("lib-results");
  var none = document.getElementById("lib-none");
  var DATA = null, INDEX = {}, loading = false, rendered = false, LIMIT = 40, shown = LIMIT;
  var moreBtn = document.getElementById("lib-more");

  function norm(s) {
    s = String(s || "").toLowerCase();
    if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return s.replace(/[^a-z0-9]+/g, " ").trim();
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function load(cb) {
    if (DATA) { cb(); return; }
    if (loading) { root.addEventListener("lib:ready", cb, { once: true }); return; }
    loading = true;
    root.addEventListener("lib:ready", cb, { once: true });
    var s = document.createElement("script");
    s.src = "nnn-library-data.js";
    s.onload = function () {
      DATA = window.NNN_LIBRARY || { nanda: [], noc: [], nic: [] };
      ["noc", "nic"].forEach(function (t) { DATA[t].forEach(function (e) { e.label = e.label.replace(/\s*\(check your edition\)/, ""); }); });
      ["nanda", "noc", "nic"].forEach(function (t) {
        DATA[t].forEach(function (e) {
          var parts = [e.label, e.code, e.domain, e.cls, e.kw, e.former, e.type, e.itype, e.desc, e.factors, e.cues, (e.examples || []).join(" ")];
          e._label = norm(e.label);
          e._former = norm(e.former);
          e._all = norm(parts.join(" "));
          INDEX[e.id] = e;
        });
      });
      root.dispatchEvent(new Event("lib:ready"));
    };
    s.onerror = function () { countEl.textContent = "The library could not be loaded. Please refresh the page."; };
    document.head.appendChild(s);
  }

  var TYPE_NAME = { nanda: "NANDA", noc: "NOC", nic: "NIC" };

  function score(e, q, words) {
    for (var i = 0; i < words.length; i++) if (e._all.indexOf(words[i]) < 0) return -1;
    if (!q) return 0;
    if (e._label === q || e.code === q) return 100;
    if (e._label.indexOf(q) === 0) return 80;
    if (e._label.indexOf(q) >= 0) return 60;
    if (e._former.indexOf(q) >= 0) return 50;
    return 10;
  }

  function chips(ids, label) {
    if (!ids || !ids.length) return "";
    return '<p class="lib-links"><span class="lib-links-lbl">' + label + '</span>' + ids.map(function (id) {
      var t = INDEX[id];
      if (!t) return "";
      return '<button type="button" class="lib-chip lib-chip-' + t.t + '" data-go="' + id + '">' + esc(t.label) + '</button>';
    }).join("") + "</p>";
  }

  function body(e) {
    var h = "";
    if (e.t === "nanda") {
      h += '<dl class="lib-dl">';
      h += "<dt>Type</dt><dd>" + esc(e.type) + (e.new ? ' <span class="nnn-tag">New in 2024–2026</span>' : "") + "</dd>";
      if (e.former) h += "<dt>Former / older name</dt><dd>" + esc(e.former) + "</dd>";
      h += "<dt>Domain · class</dt><dd>" + esc(e.domain) + " · " + esc(e.cls) + "</dd>";
      h += '<dt>Study description <span class="lib-own">(not the official definition)</span></dt><dd>' + esc(e.desc) + "</dd>";
      h += "<dt>" + (e.type === "Risk" ? "Common risk factors" : "Common related factors") + "</dt><dd>" + esc(e.factors) + "</dd>";
      h += "<dt>Common cues</dt><dd>" + esc(e.cues) + "</dd>";
      h += '<dt>Sample statement</dt><dd class="nnn-stmt">' + esc(e.sample) + "</dd></dl>";
      h += chips(e.noc, "Linked NOC outcomes:") + chips(e.nic, "Linked NIC interventions:");
      h += '<p class="lib-credit">Label: NANDA-I 2024–2026 (Thieme)</p>';
    } else if (e.t === "noc") {
      h += '<dl class="lib-dl">';
      h += "<dt>Domain · class</dt><dd>" + esc(e.domain) + " · " + esc(e.cls) + "</dd>";
      h += '<dt>Study description <span class="lib-own">(not the official definition)</span></dt><dd>' + esc(e.desc) + "</dd>";
      h += "<dt>Scale</dt><dd>Rated 1–5, where 5 is always the most desirable. " + esc(e.scale) + " (scale wording is a paraphrase)</dd>";
      h += '<dt>Example indicators <span class="lib-own">(in our own words, not the official list)</span></dt><dd><ul>' + e.examples.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></dd></dl>";
      h += chips(e.nanda, "Linked NANDA diagnoses:") + chips(e.nic, "Commonly paired NIC interventions:");
      h += '<p class="lib-credit">Label: NOC 7th ed. (Elsevier)' + (e.flag ? ' · English label not confirmed for the 7th edition: check your edition' : '') + '</p>';
    } else {
      h += '<dl class="lib-dl">';
      h += "<dt>Domain · class</dt><dd>" + esc(e.domain) + " · " + esc(e.cls) + "</dd>";
      h += "<dt>Intervention type</dt><dd>" + esc(e.itype) + " <span class=\"lib-own\">(typical use; check your facility's policy)</span></dd>";
      h += '<dt>Study description <span class="lib-own">(not the official definition)</span></dt><dd>' + esc(e.desc) + "</dd>";
      h += '<dt>Example activities <span class="lib-own">(in our own words, not the official list)</span></dt><dd><ul>' + e.examples.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></dd></dl>";
      h += chips(e.nanda, "Linked NANDA diagnoses:") + chips(e.noc, "Commonly paired NOC outcomes:");
      h += '<p class="lib-credit">Label: NIC 8th ed. (Elsevier)' + (e.flag ? ' · English label not confirmed for the 8th edition: check your edition' : '') + '</p>';
    }
    return h;
  }

  function item(e) {
    var meta = TYPE_NAME[e.t] + " " + e.code + " · " + e.domain;
    var former = e.former ? '<span class="lib-former">Formerly: ' + esc(e.former) + "</span>" : "";
    return '<details class="lib-item lib-' + e.t + '" id="' + e.id + '"><summary><span class="lib-badge lib-badge-' + e.t + '">' + TYPE_NAME[e.t] + '</span><span class="lib-title">' + esc(e.label) + (e.flag ? ' <span class="nnn-tag renamed">check your edition</span>' : "") + '</span><span class="lib-meta">' + esc(meta) + "</span>" + former + "</summary><div class=\"lib-body\"></div></details>";
  }

  function fill(d) {
    var b = d.querySelector(".lib-body");
    if (b && !b.innerHTML) b.innerHTML = body(INDEX[d.id]);
  }

  function current() {
    var type = sel.value;
    var q = norm(input.value);
    var words = q ? q.split(" ") : [];
    var types = type === "all" ? ["nanda", "noc", "nic"] : [type];
    var out = [];
    types.forEach(function (t) {
      DATA[t].forEach(function (e) {
        var s = score(e, q, words);
        if (s >= 0) out.push([s, e]);
      });
    });
    if (q) out.sort(function (a, b) { return (b[0] - a[0]) || a[1].label.localeCompare(b[1].label); });
    else out.sort(function (a, b) { return a[1].label.localeCompare(b[1].label); });
    return { out: out.map(function (x) { return x[1]; }), q: q, types: types };
  }

  function render() {
    if (!DATA) return;
    rendered = true;
    var c = current();
    var total = c.out.length;
    var counts = { nanda: 0, noc: 0, nic: 0 };
    c.out.forEach(function (e) { counts[e.t]++; });
    var parts = c.types.map(function (t) { return counts[t] + " " + TYPE_NAME[t]; });
    countEl.textContent = total + (total === 1 ? " result" : " results") + (c.types.length > 1 || total ? " (" + parts.join(", ") + ")" : "") + (c.q ? ' for "' + input.value.trim() + '"' : "");
    none.hidden = total !== 0;
    list.innerHTML = c.out.slice(0, shown).map(item).join("");
    moreBtn.hidden = total <= shown;
    if (!moreBtn.hidden) moreBtn.textContent = "Show more (" + (total - shown) + " more)";
    clearBtn.hidden = !input.value;
  }

  function refresh() { shown = LIMIT; load(render); }

  sel.addEventListener("change", refresh);
  input.addEventListener("input", refresh);
  input.addEventListener("focus", function () { load(function () { if (!rendered) render(); }); });
  clearBtn.addEventListener("click", function () { input.value = ""; input.focus(); refresh(); });
  moreBtn.addEventListener("click", function () { shown += LIMIT; render(); });
  list.addEventListener("toggle", function (ev) { var d = ev.target; if (d.open && d.id) fill(d); }, true);

  function openEntry(id) {
    load(function () {
      var e = INDEX[id];
      if (!e) return;
      var d = document.getElementById(id);
      if (!d || !list.contains(d)) {
        // make sure the target is listed: reset filters if it is hidden by them
        if (sel.value !== "all" && sel.value !== e.t) sel.value = "all";
        input.value = "";
        shown = Math.max(shown, LIMIT);
        render();
        d = document.getElementById(id);
        var guard = 0;
        while (!d && guard++ < 20) { shown += LIMIT; render(); d = document.getElementById(id); }
      }
      if (!d) return;
      d.open = true; fill(d);
      var top = d.getBoundingClientRect().top + window.scrollY;
      var tabs = document.querySelector(".nnn-tabs");
      var hh = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 68;
      window.scrollTo({ top: top - hh - (tabs ? tabs.offsetHeight : 0) - 12, behavior: "auto" });
      d.classList.remove("lib-flash"); void d.offsetWidth; d.classList.add("lib-flash");
      var sm = d.querySelector("summary"); if (sm) sm.focus({ preventScroll: true });
    });
  }
  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-go]");
    if (b) { ev.preventDefault(); openEntry(b.getAttribute("data-go")); }
  });

  if (location.hash && /^(nanda|noc|nic)-\d+$/.test(location.hash.slice(1))) openEntry(location.hash.slice(1));

  // lazy-load the data when the library gets close to the viewport
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load(function () { if (!rendered) render(); }); }
    }, { rootMargin: "600px 0px" });
    io.observe(root);
  } else {
    load(function () { render(); });
  }
})();
