// Flash cards and quiz for the military reference pages.
// The cards are read from the rank and acronym tables at run time, so the
// tables in ranks.qmd and acronyms.qmd stay the only source of the data.
(function () {
  "use strict";

  var app = document.getElementById("study-app");
  if (!app) return;

  var QUIZ_LENGTH = 10;

  // ---------- helpers ----------

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === "text") node.textContent = attrs[key];
      else if (key === "className") node.className = attrs[key];
      else if (key.indexOf("on") === 0) node.addEventListener(key.slice(2), attrs[key]);
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) {
      if (child) node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function text(node) {
    return node ? node.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function heading(node, level) {
    var section = node.closest("section.level" + level);
    return section ? text(section.querySelector("h" + level)) : "";
  }

  function fetchPage(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error(url + ": " + response.status);
      return response.text();
    }).then(function (html) {
      return new DOMParser().parseFromString(html, "text/html");
    });
  }

  // ---------- data ----------

  function readRanks(doc, pageUrl) {
    var ranks = [];
    doc.querySelectorAll("table").forEach(function (table) {
      var headers = Array.prototype.map.call(table.querySelectorAll("thead th"), text);
      var col = {
        grade: headers.indexOf("Pay grade"),
        rank: headers.indexOf("Rank"),
        abbr: headers.indexOf("Abbreviation"),
        salute: headers.indexOf("Salutation"),
        insignia: headers.findIndex(function (h) { return /insignia/i.test(h); })
      };
      if (col.rank < 0 || col.abbr < 0 || col.grade < 0) return;
      var branch = heading(table, 2);
      var category = heading(table, 3);
      table.querySelectorAll("tbody tr").forEach(function (row) {
        var cells = row.querySelectorAll("td");
        var item = {
          branch: branch,
          category: category,
          grade: text(cells[col.grade]),
          rank: text(cells[col.rank]),
          abbr: text(cells[col.abbr]),
          salute: col.salute >= 0 ? text(cells[col.salute]) : ""
        };
        var img = col.insignia >= 0 ? cells[col.insignia].querySelector("img") : null;
        if (img) {
          item.img = new URL(img.getAttribute("src"), pageUrl).href;
          item.alt = img.getAttribute("alt") || "";
        } else if (col.insignia >= 0) {
          item.blank = true; // This rank wears no insignia, such as an Army PV1.
        }
        ranks.push(item);
      });
    });
    return ranks;
  }

  function readAcronyms(doc) {
    var list = [];
    doc.querySelectorAll("table").forEach(function (table) {
      var headers = Array.prototype.map.call(table.querySelectorAll("thead th"), text);
      if (headers[0] !== "Acronym") return;
      table.querySelectorAll("tbody tr").forEach(function (row) {
        var cells = row.querySelectorAll("td");
        list.push({ acronym: text(cells[0]), standsFor: text(cells[1]), meaning: text(cells[2]) });
      });
    });
    return list;
  }

  function loadData() {
    var ranksUrl = new URL("ranks.html", document.baseURI).href;
    var acronymsUrl = new URL("acronyms.html", document.baseURI).href;
    return Promise.all([fetchPage(ranksUrl), fetchPage(acronymsUrl)]).then(function (docs) {
      return { ranks: readRanks(docs[0], ranksUrl), acronyms: readAcronyms(docs[1]) };
    });
  }

  function branches(data) {
    var seen = [];
    data.ranks.forEach(function (r) { if (seen.indexOf(r.branch) < 0) seen.push(r.branch); });
    return seen;
  }

  // ---------- flash cards ----------

  function buildDecks(data) {
    var decks = [];
    // The front shows the insignia when there is one, a clearly marked blank
    // patch for ranks that wear none, and otherwise the abbreviation.
    var symbol = function (r) {
      if (r.img) return el("img", { src: r.img, alt: r.branch + " rank insignia", className: "rank-insignia study-insignia" });
      if (r.blank) return el("div", { className: "study-insignia study-insignia-blank", role: "img", "aria-label": "Blank: no insignia" }, [
        el("span", { text: "Blank" }), el("span", { className: "study-card-small", text: "no insignia" })
      ]);
      return null;
    };
    var rankCard = function (r) {
      var front = symbol(r);
      return {
        front: front ? [front, el("div", { className: "study-card-small", text: r.branch })]
                     : [el("div", { className: "study-card-big", text: r.abbr }), el("div", { className: "study-card-small", text: r.branch })],
        back: [
          el("div", { className: "study-card-big", text: r.rank + " (" + r.abbr + ")" }),
          el("div", { className: "study-card-small", text: r.grade + " · " + r.branch + " · " + r.category }),
          r.salute ? el("div", { text: "Address as: " + r.salute }) : null
        ]
      };
    };
    decks.push({ name: "All ranks", cards: data.ranks.map(rankCard) });
    branches(data).forEach(function (b) {
      decks.push({ name: b + " ranks", cards: data.ranks.filter(function (r) { return r.branch === b; }).map(rankCard) });
    });
    decks.push({ name: "Army insignia", cards: data.ranks.filter(function (r) { return r.img || r.blank; }).map(rankCard) });
    decks.push({
      name: "Acronyms",
      cards: data.acronyms.map(function (a) {
        return {
          front: [el("div", { className: "study-card-big", text: a.acronym })],
          back: [el("div", { className: "study-card-big", text: a.standsFor }), el("div", { className: "study-card-small", text: a.meaning })]
        };
      })
    });
    return decks.filter(function (d) { return d.cards.length; });
  }

  function flashcards(data) {
    var decks = buildDecks(data);
    var deck = decks[0];
    var order = [];
    var index = 0;
    var flipped = false;

    var select = el("select", { id: "study-deck", className: "form-select" },
      decks.map(function (d, i) { return el("option", { value: String(i), text: d.name + " (" + d.cards.length + ")" }); }));
    var shuffleBox = el("input", { type: "checkbox", id: "study-shuffle", className: "form-check-input" });
    var card = el("button", { type: "button", className: "study-card", "aria-live": "polite" });
    var counter = el("p", { className: "study-counter" });
    var prev = el("button", { type: "button", className: "btn btn-outline-secondary", text: "Previous" });
    var next = el("button", { type: "button", className: "btn btn-primary", text: "Next" });

    function reset() {
      order = deck.cards.map(function (_, i) { return i; });
      if (shuffleBox.checked) order = shuffle(order);
      index = 0;
      show(false);
    }

    function show(back) {
      flipped = back;
      var c = deck.cards[order[index]];
      card.replaceChildren();
      (back ? c.back : c.front).forEach(function (n) { if (n) card.appendChild(n.cloneNode(true)); });
      card.appendChild(el("div", { className: "study-hint", text: back ? "Answer" : "Select the card to see the answer" }));
      card.classList.toggle("study-card-back", back);
      counter.textContent = "Card " + (index + 1) + " of " + order.length;
    }

    function move(step) {
      index = (index + step + order.length) % order.length;
      show(false);
    }

    select.addEventListener("change", function () { deck = decks[Number(select.value)]; reset(); });
    shuffleBox.addEventListener("change", reset);
    card.addEventListener("click", function () { show(!flipped); });
    prev.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });
    app.addEventListener("keydown", function (e) {
      if (e.target.tagName === "SELECT") return;
      if (e.key === "ArrowRight") { move(1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { move(-1); e.preventDefault(); }
    });

    app.replaceChildren(
      el("div", { className: "study-controls" }, [
        el("div", {}, [el("label", { "for": "study-deck", className: "form-label", text: "Deck" }), select]),
        el("div", { className: "form-check" }, [shuffleBox, el("label", { "for": "study-shuffle", className: "form-check-label", text: "Shuffle" })])
      ]),
      card,
      el("div", { className: "study-nav" }, [prev, counter, next])
    );
    reset();
  }

  // ---------- quiz ----------

  function options(correct, pool, count) {
    var others = shuffle(pool.filter(function (p) { return p !== correct; }))
      .filter(function (p, i, a) { return a.indexOf(p) === i; })
      .slice(0, count - 1);
    return shuffle([correct].concat(others));
  }

  function rankQuestions(data) {
    var qs = [];
    var all = data.ranks;
    branches(data).forEach(function (b) {
      var mine = all.filter(function (r) { return r.branch === b; });
      mine.forEach(function (r) {
        // Abbreviation to rank name. Distractors come from the same branch.
        qs.push({
          branch: b,
          prompt: "In the " + b + ", what rank is " + r.abbr + "?",
          answer: r.rank,
          choices: options(r.rank, mine.map(function (m) { return m.rank; }), 4)
        });
        // Rank name to pay grade.
        qs.push({
          branch: b,
          prompt: "In the " + b + ", what pay grade is " + r.rank + "?",
          answer: r.grade,
          choices: options(r.grade, mine.filter(function (m) { return m.category === r.category; }).map(function (m) { return m.grade; }), 4)
        });
        // Same pay grade in another branch.
        var other = pick(branches(data).filter(function (x) { return x !== b; }));
        var match = all.filter(function (m) { return m.branch === other && m.grade === r.grade; });
        if (match.length === 1) {
          var pool = all.filter(function (m) { return m.branch === other && m.grade !== r.grade; }).map(function (m) { return m.rank; });
          qs.push({
            branch: b,
            prompt: "In the " + b + ", " + r.rank + " (" + r.abbr + ") is the same pay grade as which " + other + " rank?",
            answer: match[0].rank,
            choices: options(match[0].rank, pool, 4)
          });
        }
      });
    });
    all.filter(function (r) { return r.img; }).forEach(function (r, _, withImg) {
      qs.push({
        branch: r.branch,
        prompt: "Which Army rank wears this insignia?",
        img: r.img,
        answer: r.rank,
        choices: options(r.rank, withImg.map(function (m) { return m.rank; }), 4)
      });
    });
    return qs.filter(function (q) { return q.choices.length >= 2; });
  }

  function acronymQuestions(data) {
    return data.acronyms.map(function (a) {
      return {
        prompt: "What does " + a.acronym + " stand for?",
        answer: a.standsFor,
        choices: options(a.standsFor, data.acronyms.map(function (x) { return x.standsFor; }), 4)
      };
    });
  }

  function quiz(data) {
    var topics = [
      { name: "Ranks and acronyms", make: function () { return rankQuestions(data).concat(acronymQuestions(data)); } },
      { name: "Ranks", make: function () { return rankQuestions(data); } }
    ];
    branches(data).forEach(function (b) {
      topics.push({ name: b + " ranks", make: function () {
        return rankQuestions(data).filter(function (q) { return q.branch === b; });
      } });
    });
    topics.push({ name: "Acronyms", make: function () { return acronymQuestions(data); } });

    var select = el("select", { id: "quiz-topic", className: "form-select" },
      topics.map(function (t, i) { return el("option", { value: String(i), text: t.name }); }));
    var start = el("button", { type: "button", className: "btn btn-primary", text: "Start quiz" });
    var stage = el("div", { className: "quiz-stage", "aria-live": "polite" });

    var questions = [];
    var current = 0;
    var score = 0;
    var missed = [];

    function begin() {
      questions = shuffle(topics[Number(select.value)].make()).slice(0, QUIZ_LENGTH);
      current = 0; score = 0; missed = [];
      ask();
    }

    function ask() {
      var q = questions[current];
      var name = "quiz-q" + current;
      var check = el("button", { type: "submit", className: "btn btn-primary", text: "Check answer" });
      var feedback = el("p", { className: "quiz-feedback" });
      var form = el("form", { className: "quiz-question" }, [
        el("p", { className: "study-counter", text: "Question " + (current + 1) + " of " + questions.length + " · Score " + score }),
        el("fieldset", {}, [
          el("legend", { text: q.prompt }),
          q.img ? el("img", { src: q.img, alt: "Army rank insignia", className: "rank-insignia study-insignia" }) : null
        ].concat(q.choices.map(function (c, i) {
          var id = name + "-" + i;
          return el("div", { className: "form-check" }, [
            el("input", { type: "radio", name: name, id: id, value: c, className: "form-check-input", required: "required" }),
            el("label", { "for": id, className: "form-check-label", text: c })
          ]);
        }))),
        check,
        feedback
      ]);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var chosen = form.querySelector("input:checked");
        if (!chosen) return;
        form.querySelectorAll("input").forEach(function (i) { i.disabled = true; });
        if (chosen.value === q.answer) {
          score++;
          feedback.textContent = "Correct.";
          feedback.className = "quiz-feedback quiz-right";
        } else {
          missed.push({ q: q, chose: chosen.value });
          feedback.textContent = "Not quite. The answer is " + q.answer + ".";
          feedback.className = "quiz-feedback quiz-wrong";
        }
        var last = current === questions.length - 1;
        var nextBtn = el("button", { type: "button", className: "btn btn-primary", text: last ? "See results" : "Next question" });
        nextBtn.addEventListener("click", function () { current++; if (last) results(); else ask(); });
        check.replaceWith(nextBtn);
        nextBtn.focus();
      });
      stage.replaceChildren(form);
      var first = form.querySelector("input");
      if (first && current > 0) first.focus();
    }

    function results() {
      var again = el("button", { type: "button", className: "btn btn-primary", text: "Try again" });
      again.addEventListener("click", begin);
      var children = [el("h2", { text: "You scored " + score + " out of " + questions.length })];
      if (missed.length) {
        children.push(el("p", { text: "Review these:" }));
        children.push(el("ul", {}, missed.map(function (m) {
          return el("li", {}, [m.q.prompt + " ", el("strong", { text: m.q.answer }), " (you chose " + m.chose + ")"]);
        })));
      } else {
        children.push(el("p", { text: "Perfect score." }));
      }
      children.push(again);
      stage.replaceChildren.apply(stage, children);
      stage.querySelector("h2").setAttribute("tabindex", "-1");
      stage.querySelector("h2").focus();
    }

    start.addEventListener("click", begin);
    app.replaceChildren(
      el("div", { className: "study-controls" }, [
        el("div", {}, [el("label", { "for": "quiz-topic", className: "form-label", text: "Topic" }), select]),
        start
      ]),
      stage
    );
  }

  // ---------- start ----------

  loadData().then(function (data) {
    if (app.dataset.mode === "quiz") quiz(data);
    else flashcards(data);
  }).catch(function () {
    app.replaceChildren(el("p", { text: "The study cards could not be loaded. Open this page from the website, not from a file on disk." }));
  });
})();
