// Wise Man static site: progress, notes, quizzes and the Level ladder, all kept in
// this browser (localStorage). Copied to docs/progress.js by build-pages.mts.
(function () {
  var KEY = "wiseman.progress";
  function load() {
    try { var p = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { p = {}; }
    p.finished = p.finished || {}; p.notes = p.notes || {}; p.scores = p.scores || {};
    return p;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  var p = load();
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var pct = function (s) { return s && s.total ? Math.round(s.best * 100 / s.total) : 0; };
  function passed(key, q, pass) { var s = p.scores[key + "." + q]; return !!s && s.best * 100 >= (pass || 75) * s.total; }
  function open(key, need) {
    if (!need) return true;
    return need.split(",").every(function (q) { return passed(key, q); });
  }
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  // Finished marks on lesson rows and study cards
  $$("[data-doc]").forEach(function (el) {
    if (p.finished[el.getAttribute("data-doc")]) { var n = $(".num", el); if (n) { n.classList.add("done"); n.textContent = "✓"; } }
  });
  $$("[data-study]").forEach(function (el) {
    var keys = (el.getAttribute("data-keys") || "").split(" ").filter(Boolean);
    var done = keys.filter(function (k) { return p.finished[k]; }).length;
    if (done) {
      var t = $(".sdone", el); if (t) t.innerHTML = " · <b style=\"color:var(--good)\">" + done + " of " + keys.length + " finished</b>";
      if (done >= keys.length) { var n = $(".num", el); if (n) n.classList.add("done"); }
    }
  });
  var dc = document.getElementById("done-count"); if (dc) dc.textContent = Object.keys(p.finished).length;

  // Studies search
  var q = document.getElementById("q");
  if (q) {
    var only = document.getElementById("onlyquiz"), rows = $$("#list [data-search]"), count = document.getElementById("count");
    var run = function () {
      var t = q.value.trim().toLowerCase(), shown = 0;
      rows.forEach(function (r) {
        var ok = (!t || r.getAttribute("data-study") === t || r.getAttribute("data-search").indexOf(t) >= 0) && (!only.checked || r.getAttribute("data-quiz") === "1");
        r.classList.toggle("hidden", !ok); if (ok) shown++;
      });
      count.textContent = shown + " of " + rows.length + " studies";
    };
    q.addEventListener("input", run); only.addEventListener("change", run);
  }

  // Ladder rows and quiz cards
  var reachedByKey = {};
  $$(".lrow").forEach(function (row) {
    var key = row.getAttribute("data-key"), qid = row.getAttribute("data-q"), need = row.getAttribute("data-need");
    var isOpen = open(key, need), ok = qid && passed(key, qid), lv = $(".lv", row), go = $(".go", row), msg = $(".lockmsg", row);
    row.classList.toggle("locked", !isOpen); row.classList.toggle("passed", !!ok);
    if (lv) lv.textContent = ok ? "✓" : !isOpen ? "🔒" : (row.hasAttribute("data-level") ? row.getAttribute("data-level") : "★");
    if (go) { go.classList.toggle("hidden", !isOpen); var s = p.scores[key + "." + qid];
      if (s) { go.textContent = (row.hasAttribute("data-level") ? "Quiz " + row.getAttribute("data-level") + ": " : "") + "best " + pct(s) + "%"; go.classList.add("ghost"); } }
    if (msg) msg.classList.toggle("hidden", isOpen);
    if (row.hasAttribute("data-level") && isOpen) reachedByKey[key] = Math.max(reachedByKey[key] || 0, +row.getAttribute("data-level"));
  });
  $$(".reached").forEach(function (el) { el.textContent = "Level " + (reachedByKey[el.getAttribute("data-key")] || 0); });
  $$("[data-score]").forEach(function (el) {
    var s = p.scores[el.getAttribute("data-score")], pill = $(".pill", el);
    if (s && pill) { pill.textContent = "Best " + s.best + "/" + s.total + " (" + pct(s) + "%)"; pill.className = "pill" + (pct(s) >= 90 ? " ok" : ""); }
  });

  // Lesson page: mark finished, notes
  $$("button.finish").forEach(function (b) {
    var key = b.getAttribute("data-key");
    var paint = function () {
      var on = !!p.finished[key];
      $$("button.finish").forEach(function (x) { x.textContent = on ? "✓ Finished (undo)" : "Mark as finished"; x.classList.toggle("ghost", on); });
    };
    paint();
    b.addEventListener("click", function () { if (p.finished[key]) delete p.finished[key]; else p.finished[key] = Date.now(); save(); paint(); });
  });
  var note = $("textarea.note");
  if (note) {
    var nk = note.getAttribute("data-key"), saved = $(".saved"), timer;
    note.value = p.notes[nk] ? p.notes[nk].text : "";
    note.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (note.value.trim()) p.notes[nk] = { text: note.value, at: Date.now() }; else delete p.notes[nk];
        save(); if (saved) saved.textContent = "Saved.";
      }, 400);
    });
  }

  // Quiz page
  var quiz = $(".quiz");
  if (quiz) {
    var key = quiz.getAttribute("data-key"), qid = quiz.getAttribute("data-q"), sk = key + "." + qid;
    var best = $(".best"), prev = p.scores[sk];
    if (best && prev) best.innerHTML = "Your best: <b>" + prev.best + " of " + prev.total + "</b> (" + prev.tries + (prev.tries === 1 ? " try" : " tries") + ").";
    if (!open(key, quiz.getAttribute("data-need"))) { quiz.classList.add("hidden"); $(".lockcard").classList.remove("hidden"); }
    var items = $$(".q", quiz), marks = {}, result = $(".result", quiz), savedScore = null;
    var band = function (sc, n) { var x = sc * 100 / n; return x >= 90 ? "Strong grasp." : x >= 75 ? "Good: review the missed questions." : x >= 60 ? "Review the Level again." : "Re-read the Level with a partner."; };
    var update = function () {
      var n = Object.keys(marks).length, score = 0;
      for (var k in marks) if (marks[k]) score++;
      $(".marked", quiz).textContent = n; $(".right", quiz).textContent = score;
      if (n < items.length) return;
      if (savedScore !== score) {
        savedScore = score;
        var s = p.scores[sk] || { best: 0, tries: 0 };
        p.scores[sk] = { best: Math.max(s.best, score), last: score, total: items.length, tries: s.tries + 1, at: Date.now() };
        save();
      }
      result.classList.remove("hidden");
      $("b", result).textContent = (score === items.length ? "⭐ " : "") + "You got " + score + " of " + items.length + " (" + Math.round(score * 100 / items.length) + "%).";
      $(".bandtext", result).textContent = band(score, items.length);
    };
    var reveal = function (qq) { $(".answer", qq).classList.remove("hidden"); $(".showwrap", qq).classList.add("hidden"); };
    items.forEach(function (qq, i) {
      $(".show", qq).addEventListener("click", function () { reveal(qq); });
      $$("[data-mark]", qq).forEach(function (b) {
        b.addEventListener("click", function () {
          marks[i] = b.getAttribute("data-mark") === "1";
          $$("[data-mark]", qq).forEach(function (x) { x.classList.add("ghost"); });
          b.classList.remove("ghost");
          qq.classList.toggle("right", marks[i]); qq.classList.toggle("wrong", !marks[i]);
          update();
        });
      });
    });
    $(".showall", quiz).addEventListener("click", function () { items.forEach(reveal); });
    $(".again", quiz).addEventListener("click", function () {
      marks = {}; savedScore = null; result.classList.add("hidden"); update();
      items.forEach(function (qq) {
        $(".answer", qq).classList.add("hidden"); $(".showwrap", qq).classList.remove("hidden");
        $$("[data-mark]", qq).forEach(function (x) { x.classList.add("ghost"); });
        qq.classList.remove("right", "wrong"); $("textarea", qq).value = "";
      });
      window.scrollTo(0, 0);
    });
  }

  // My progress page
  if (document.getElementById("m-done")) {
    var T = window.WM_TITLES || {};
    var total = document.getElementById("m-done").textContent.split(" of ")[1];
    document.getElementById("m-done").textContent = Object.keys(p.finished).length + " of " + total;
    var sc = Object.keys(p.scores).sort(function (a, b) { return p.scores[b].at - p.scores[a].at; });
    document.getElementById("m-quiz").textContent = sc.length;
    var nk2 = Object.keys(p.notes).sort(function (a, b) { return p.notes[b].at - p.notes[a].at; });
    document.getElementById("m-notes").textContent = nk2.length;
    if (sc.length) document.getElementById("m-scores").innerHTML = sc.map(function (k) {
      var s = p.scores[k], parts = k.split("."), file = "quiz-" + parts[0] + "-" + parts[1] + "-" + parts.slice(2).join(".") + ".html";
      return '<a class="card lessonrow" href="' + file + '"><span class="num' + (pct(s) >= 90 ? " done" : "") + '">' + pct(s) + '</span><span style="flex:1;min-width:0"><b class="clip">' + esc(T[k] || k) + '</b><span class="muted small">Best ' + s.best + " of " + s.total + " · " + s.tries + (s.tries === 1 ? " try" : " tries") + "</span></span></a>";
    }).join("");
    if (nk2.length) document.getElementById("m-noteslist").innerHTML = nk2.map(function (k) {
      var parts = k.split("."), t = p.notes[k].text;
      return '<a class="card" href="lesson-' + parts[0] + "-" + parts[1] + '.html#my-notes"><span class="muted small">' + esc(T[k] || k) + '</span><p style="margin:6px 0 0;white-space:pre-wrap">' + esc(t.length > 280 ? t.slice(0, 280) + "…" : t) + "</p></a>";
    }).join("");
  }
})();
