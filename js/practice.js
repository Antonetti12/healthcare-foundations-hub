/* Practice test runner: static, no network. Data comes from #pt-data (generated from the review-guide sources). */
(function () {
  var app = document.getElementById("pt-app");
  var dataEl = document.getElementById("pt-data");
  if (!app || !dataEl) return;
  var data = JSON.parse(dataEl.textContent);
  var Q = data.questions;
  var state, submitted, results;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function optText(q, k) {
    for (var i = 0; i < q.options.length; i++) if (q.options[i].k === k) return q.options[i].t;
    return "";
  }
  function fmt(q, letters) {
    if (!letters.length) return "No answer";
    if (q.type === "order") return letters.map(function (k, i) { return (i + 1) + ". " + k + ") " + optText(q, k); }).join("  →  ");
    return letters.map(function (k) { return k + ") " + optText(q, k); }).join("; ");
  }
  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    var s = a.slice().sort(), t = b.slice().sort();
    return s.every(function (x, i) { return x === t[i]; });
  }

  function reset() {
    submitted = false;
    results = null;
    state = Q.map(function (q) {
      return q.type === "order"
        ? { order: q.options.map(function (o) { return o.k; }), touched: false }
        : { picks: [] };
    });
    render();
    window.scrollTo(0, 0);
  }

  function answered(i) {
    var q = Q[i], s = state[i];
    return q.type === "order" ? s.touched : s.picks.length > 0;
  }
  function userAnswer(i) {
    var q = Q[i], s = state[i];
    if (q.type === "order") return s.touched ? s.order.slice() : [];
    return s.picks.slice();
  }
  function grade(i) {
    var q = Q[i], u = userAnswer(i);
    if (!u.length) return false;
    if (q.type === "order") return u.join(",") === q.answer.join(",");
    return sameSet(u, q.answer);
  }

  function updateBar() {
    var n = state.filter(function (_, i) { return answered(i); }).length;
    var p = document.getElementById("pt-progress");
    if (p) p.textContent = n + " of " + Q.length + " answered";
  }

  function render() {
    app.innerHTML = "";
    var summary = el("section", { class: "pt-summary", id: "pt-summary", hidden: "" });
    app.appendChild(summary);
    var list = el("ol", { class: "pt-list" });
    Q.forEach(function (q, i) { list.appendChild(renderQ(q, i)); });
    app.appendChild(list);
    var bar = el("div", { class: "pt-bar" }, [
      el("span", { id: "pt-progress", class: "pt-progress" }),
      el("button", { type: "button", class: "btn", id: "pt-submit", text: "Submit test" })
    ]);
    bar.querySelector("#pt-submit").addEventListener("click", onSubmit);
    app.appendChild(bar);
    updateBar();
  }

  function renderQ(q, i) {
    var li = el("li", { class: "pt-q", id: "q" + i, "data-i": i });
    var head = el("div", { class: "pt-qhead" });
    head.appendChild(el("span", { class: "pt-num", text: "Question " + q.n }));
    if (q.type === "sata") head.appendChild(el("span", { class: "pt-tag", text: "Select all that apply" }));
    if (q.type === "order") head.appendChild(el("span", { class: "pt-tag", text: "Ordering" }));
    if (q.src === "textbook") head.appendChild(el("span", { class: "pt-tag tb", text: "Textbook NCLEX" }));
    if (data.id === "exam1" && q.ch) head.appendChild(el("span", { class: "pt-tag ch", text: "Ch " + q.ch }));
    li.appendChild(head);
    li.appendChild(el("p", { class: "pt-stem", text: q.stem }));
    if (q.subs && q.subs.length) {
      var ol = el("ol", { class: "pt-subs" });
      q.subs.forEach(function (t, k) { ol.appendChild(el("li", { text: (k + 1) + ". " + t })); });
      li.appendChild(ol);
    }
    var body = el("div", { class: "pt-body" });
    if (q.type === "order") body.appendChild(renderOrder(q, i));
    else q.options.forEach(function (o) { body.appendChild(renderOpt(q, i, o)); });
    li.appendChild(body);
    li.appendChild(el("div", { class: "pt-feedback", hidden: "" }));
    return li;
  }

  function renderOpt(q, i, o) {
    var type = q.type === "sata" ? "checkbox" : "radio";
    var id = "q" + i + "_" + o.k;
    var input = el("input", { type: type, name: "q" + i, id: id, value: o.k });
    input.checked = state[i].picks.indexOf(o.k) !== -1;
    input.addEventListener("change", function () {
      if (submitted) return;
      var s = state[i];
      if (type === "radio") s.picks = [o.k];
      else s.picks = input.checked ? s.picks.concat(o.k) : s.picks.filter(function (x) { return x !== o.k; });
      updateBar();
    });
    var label = el("label", { class: "pt-opt", for: id, "data-k": o.k }, [
      input, el("span", { class: "pt-letter", text: o.k + ")" }), el("span", { class: "pt-text", text: o.t }),
      el("span", { class: "pt-mark" })
    ]);
    return label;
  }

  function renderOrder(q, i) {
    var wrap = el("div", { class: "pt-order" });
    wrap.appendChild(el("p", { class: "pt-hint", text: "Use ▲ ▼ to put the items in order, first step at the top." }));
    var ul = el("ol", { class: "pt-ordlist" });
    wrap.appendChild(ul);
    function draw() {
      ul.innerHTML = "";
      state[i].order.forEach(function (k, pos) {
        var up = el("button", { type: "button", class: "pt-move", "aria-label": "Move up", text: "▲" });
        var dn = el("button", { type: "button", class: "pt-move", "aria-label": "Move down", text: "▼" });
        up.disabled = submitted || pos === 0;
        dn.disabled = submitted || pos === state[i].order.length - 1;
        up.addEventListener("click", function () { move(pos, -1); });
        dn.addEventListener("click", function () { move(pos, 1); });
        ul.appendChild(el("li", { class: "pt-ordrow", "data-k": k }, [
          el("span", { class: "pt-pos", text: String(pos + 1) }),
          el("span", { class: "pt-text", text: k + ") " + optText(q, k) }),
          el("span", { class: "pt-moves" }, [up, dn])
        ]));
      });
    }
    function move(pos, d) {
      var o = state[i].order, j = pos + d;
      if (submitted || j < 0 || j >= o.length) return;
      var t = o[pos]; o[pos] = o[j]; o[j] = t;
      state[i].touched = true;
      draw(); updateBar();
    }
    wrap._draw = draw;
    draw();
    return wrap;
  }

  function onSubmit() {
    var un = state.filter(function (_, i) { return !answered(i); }).length;
    if (un && !window.confirm(un + " question" + (un === 1 ? " is" : "s are") + " unanswered and will be marked wrong. Submit anyway?")) return;
    submitted = true;
    results = Q.map(function (_, i) { return grade(i); });
    var right = results.filter(Boolean).length;
    Q.forEach(function (q, i) { showFeedback(q, i, results[i]); });
    var pct = Math.round(right * 1000 / Q.length) / 10;
    var sum = document.getElementById("pt-summary");
    sum.hidden = false;
    sum.className = "pt-summary " + (pct >= 80 ? "good" : pct >= 60 ? "ok" : "low");
    sum.innerHTML = "";
    sum.appendChild(el("div", { class: "pt-score" }, [
      el("strong", { text: right + " / " + Q.length }),
      el("span", { text: pct + "%" })
    ]));
    var missed = Q.length - right;
    sum.appendChild(el("p", { text: right + " correct, " + missed + " missed" + (un ? " (" + un + " unanswered)" : "") + ". Scroll down to review each question and its rationale." }));
    var actions = el("div", { class: "pt-actions" });
    var only = el("label", { class: "pt-toggle" }, [el("input", { type: "checkbox", id: "pt-only" }), el("span", { text: " Show only missed" })]);
    only.querySelector("input").addEventListener("change", function (e) {
      document.getElementById("pt-app").classList.toggle("only-missed", e.target.checked);
    });
    var retake = el("button", { type: "button", class: "btn secondary", text: "Retake / reset" });
    retake.addEventListener("click", function () {
      document.getElementById("pt-app").classList.remove("only-missed");
      reset();
    });
    actions.appendChild(only); actions.appendChild(retake);
    sum.appendChild(actions);
    var bar = document.querySelector(".pt-bar");
    bar.innerHTML = "";
    var again = el("button", { type: "button", class: "btn secondary", text: "Retake / reset" });
    again.addEventListener("click", function () { app.classList.remove("only-missed"); reset(); });
    bar.appendChild(el("span", { class: "pt-progress", text: "Score: " + right + " / " + Q.length + " (" + pct + "%)" }));
    bar.appendChild(again);
    window.scrollTo(0, 0);
    sum.setAttribute("tabindex", "-1"); sum.focus({ preventScroll: true });
  }

  function showFeedback(q, i, ok) {
    var li = document.getElementById("q" + i);
    li.classList.add(ok ? "is-right" : "is-wrong");
    li.setAttribute("data-result", ok ? "correct" : "incorrect");
    var u = userAnswer(i);
    // per-option marks for MC / SATA
    if (q.type !== "order") {
      li.querySelectorAll("input").forEach(function (inp) { inp.disabled = true; });
      li.querySelectorAll(".pt-opt").forEach(function (lab) {
        var k = lab.getAttribute("data-k");
        var picked = u.indexOf(k) !== -1, key = q.answer.indexOf(k) !== -1;
        var mark = lab.querySelector(".pt-mark");
        if (picked && key) { lab.classList.add("r-right"); mark.textContent = "✓ correct"; }
        else if (picked && !key) { lab.classList.add("r-wrong"); mark.textContent = "✗ wrong pick"; }
        else if (!picked && key) { lab.classList.add("r-missed"); mark.textContent = q.type === "sata" ? "● missed" : "● correct answer"; }
      });
    } else {
      var wrap = li.querySelector(".pt-order");
      wrap._draw();
      li.querySelectorAll(".pt-ordrow").forEach(function (row, pos) {
        var k = row.getAttribute("data-k");
        row.classList.add(u.length && q.answer[pos] === k ? "r-right" : "r-wrong");
      });
    }
    var fb = li.querySelector(".pt-feedback");
    fb.hidden = false;
    fb.innerHTML = "";
    fb.appendChild(el("p", { class: "pt-verdict " + (ok ? "right" : "wrong"), text: ok ? "✓ Correct" : "✗ Incorrect" }));
    fb.appendChild(el("p", { html: "<strong>Your answer:</strong> " }, [el("span", { text: fmt(q, u) })]));
    fb.appendChild(el("p", { html: "<strong>Correct answer:</strong> " }, [el("span", { text: fmt(q, q.answer) })]));
    fb.appendChild(el("p", { class: "pt-why", html: "<strong>Rationale:</strong> " + q.why }));
    if (q.note) fb.appendChild(el("p", { class: "pt-note", html: "<strong>Check the book:</strong> " }, [el("span", { text: q.note })]));
    var meta = [];
    if (q.chTitle && data.id === "exam1") meta.push("Chapter " + q.ch + ": " + q.chTitle);
    if (q.topic) meta.push("Review section: " + q.topic);
    if (meta.length) fb.appendChild(el("p", { class: "pt-meta", text: meta.join(" · ") }));
  }

  window.__pt = { Q: Q, grade: function () { return results; } };
  reset();
})();
