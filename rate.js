(function () {
  "use strict";

  var D = window.PEER_DATA;
  var CFG = window.PEER_CONFIG || {};
  var PREFIX = "gdpr:v1:";
  var MAX_TEAMMATES = 3;

  var $ = function (id) { return document.getElementById(id); };

  var params = new URLSearchParams(window.location.search);
  var week = parseInt(params.get("week"), 10);
  if (!D.weeks.some(function (w) { return w.week === week; })) week = D.weeks[0].week;

  var teammates = 2; // number of teammate cards showing

  /* ---------- storage (every call guarded: storage can be blocked) ---------- */
  function store(key, value) { try { window.localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* ignore */ } }
  function load(key) { try { var r = window.localStorage.getItem(PREFIX + key); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function remove(key) { try { window.localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ } }

  function say(msg, isError) {
    var box = $("message");
    box.textContent = msg;
    box.className = isError ? "message error" : "message";
  }

  function weekInfo(w) { return D.weeks.filter(function (x) { return x.week === w; })[0]; }
  function roleInfo(id) { return D.roles.filter(function (r) { return r.id === id; })[0] || null; }

  /* ---------- building the cards ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function field(labelText, hint, control, id) {
    var f = el("div", { "class": "field" });
    f.appendChild(el("label", { "for": id, text: labelText }));
    if (hint) f.appendChild(el("span", { "class": "hint", text: hint }));
    f.appendChild(control);
    return f;
  }

  function buildCard(i) {
    var self = i === 0;
    var id = "p" + i;
    var card = el("section", { "class": "person" + (self ? " self" : ""), "data-i": i, "aria-labelledby": id + "-h" });
    var head = el("header", {});
    head.appendChild(el("h3", { id: id + "-h", text: self ? "You" : "Teammate " + i }));
    card.appendChild(head);
    var body = el("div", { "class": "body" });

    var fields = el("div", { "class": "fields" });
    if (!self) {
      fields.appendChild(field("Teammate's name", "First name and last initial", el("input", { type: "text", id: id + "-name" }), id + "-name"));
    }
    var sel = el("select", { id: id + "-role", "class": "role" });
    sel.appendChild(el("option", { value: "", text: "Choose a role" }));
    D.roles.forEach(function (r) { sel.appendChild(el("option", { value: r.id, text: r.name })); });
    fields.appendChild(field(self ? "Your role" : "Their role", null, sel, id + "-role"));
    body.appendChild(fields);

    body.appendChild(el("p", { "class": "look", id: id + "-look", hidden: "hidden" }));

    D.criteria.forEach(function (c) {
      var fs = el("fieldset", { "class": "crit" });
      var lg = el("legend", { text: c.label });
      lg.appendChild(el("span", { text: c.text }));
      fs.appendChild(lg);
      var sc = el("div", { "class": "scale" });
      D.scale.forEach(function (s) {
        var lab = el("label", { "class": "pill" });
        lab.appendChild(el("input", { type: "radio", name: id + "-" + c.id, value: String(s.v), "aria-label": s.v + ", " + s.label }));
        lab.appendChild(el("strong", { text: String(s.v) }));
        lab.appendChild(el("span", { text: s.label }));
        sc.appendChild(lab);
      });
      fs.appendChild(sc);
      body.appendChild(fs);
    });

    var well = el("textarea", { id: id + "-well", rows: "3" });
    body.appendChild(field(self ? "One thing you did well this week" : "One thing they did well this week", "Be specific: name a file, a scene, or a day.", well, id + "-well"));
    var help = el("textarea", { id: id + "-help", rows: "3" });
    body.appendChild(field(self ? "One thing you will do better next week" : "One thing that would help the team", "Kind and specific. Say what would help, not what is wrong with them.", help, id + "-help"));
    var priv = el("textarea", { id: id + "-private", rows: "2" });
    body.appendChild(field("Private note to your teacher (optional)", "Only your teacher reads this.", priv, id + "-private"));

    card.appendChild(body);
    if (!self) {
      var rm = el("button", { type: "button", "class": "quiet", "data-remove": i, text: "Remove this teammate" });
      body.appendChild(el("p", { "class": "clear-row" }, [rm]));
    }
    return card;
  }

  function renderPeople() {
    var box = $("people");
    box.innerHTML = "";
    var solo = $("solo").checked;
    var count = solo ? 0 : teammates;
    box.appendChild(buildCard(0));
    for (var i = 1; i <= count; i++) box.appendChild(buildCard(i));
    $("add").hidden = solo || teammates >= MAX_TEAMMATES;
  }

  function updateLook(i) {
    var role = roleInfo($("p" + i + "-role").value);
    var look = $("p" + i + "-look");
    if (!role) { look.hidden = true; return; }
    look.hidden = false;
    look.innerHTML = "";
    look.appendChild(el("strong", { text: "What to look for in week " + week }));
    look.appendChild(document.createTextNode(role.look[String(week)]));
  }

  /* ---------- reading and restoring the form ---------- */
  function readForm() {
    var data = {
      name: $("name").value.trim(), period: $("period").value.trim(), code: $("code").value.trim(),
      team: $("team").value.trim(), solo: $("solo").checked, teammates: teammates, people: []
    };
    var count = data.solo ? 0 : teammates;
    for (var i = 0; i <= count; i++) {
      var p = { role: $("p" + i + "-role").value, well: $("p" + i + "-well").value.trim(), help: $("p" + i + "-help").value.trim(), priv: $("p" + i + "-private").value.trim(), scores: {} };
      p.name = i === 0 ? data.name : $("p" + i + "-name").value.trim();
      D.criteria.forEach(function (c) {
        var r = document.querySelector('input[name="p' + i + "-" + c.id + '"]:checked');
        p.scores[c.id] = r ? parseInt(r.value, 10) : 0;
      });
      data.people.push(p);
    }
    return data;
  }

  function fillForm() {
    var shared = load("shared") || {};
    var saved = load("week" + week) || {};
    teammates = saved.teammates || 2;
    $("solo").checked = !!saved.solo;
    renderPeople();
    $("name").value = shared.name || "";
    $("period").value = shared.period || "";
    $("code").value = shared.code || "";
    $("team").value = shared.team || "";
    (saved.people || []).forEach(function (p, i) {
      if (!$("p" + i + "-role")) return;
      $("p" + i + "-role").value = p.role || "";
      if (i > 0) $("p" + i + "-name").value = p.name || "";
      $("p" + i + "-well").value = p.well || "";
      $("p" + i + "-help").value = p.help || "";
      $("p" + i + "-private").value = p.priv || "";
      D.criteria.forEach(function (c) {
        var v = p.scores && p.scores[c.id];
        if (v) { var r = document.querySelector('input[name="p' + i + "-" + c.id + '"][value="' + v + '"]'); if (r) r.checked = true; }
      });
      updateLook(i);
    });
  }

  function saveDraft() {
    var d = readForm();
    store("shared", { name: d.name, period: d.period, code: d.code, team: d.team });
    store("week" + week, d);
    remove("week" + week + ":sent");
    remove("week" + week + ":file");
    renderTrack();
  }

  function hasContent(d) {
    if (!d || !d.people) return false;
    return d.people.some(function (p) {
      return p.well || p.help || p.role || Object.keys(p.scores || {}).some(function (k) { return p.scores[k]; });
    });
  }

  function renderTrack() {
    var list = $("track");
    list.innerHTML = "";
    D.weeks.forEach(function (w) {
      var saved = load("week" + w.week);
      var li = el("li", {});
      var a = el("a", { href: "rate.html?week=" + w.week, "data-week": w.week });
      if (w.week === week) a.setAttribute("aria-current", "step");
      a.appendChild(document.createTextNode("Week "));
      a.appendChild(el("span", { "class": "tile-num", text: String(w.week) }));
      var note;
      if (load("week" + w.week + ":sent")) note = "Submitted";
      else if (load("week" + w.week + ":file")) note = "Downloaded";
      else if (hasContent(saved)) note = "Draft";
      else note = "Not started";
      a.appendChild(el("span", { "class": "tile-note", text: note }));
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function renderWeek() {
    var w = weekInfo(week);
    document.title = "Team ratings, week " + week;
    $("heading").textContent = "Week " + week + " team ratings";
    $("focus").textContent = w.name;
    $("due").textContent = w.due;
    var key = $("scale-key");
    key.innerHTML = "";
    D.scale.forEach(function (s) {
      var li = el("li", {});
      li.appendChild(el("b", { text: String(s.v) }));
      li.appendChild(document.createTextNode(" " + s.label + ": " + s.text));
      key.appendChild(li);
    });
    fillForm();
    renderTrack();
    say("");
  }

  /* ---------- validation ---------- */
  function validate() {
    var d = readForm();
    function bad(msg, id) { say(msg, true); var n = $(id); if (n) n.focus(); return false; }
    if (!d.name) return bad("Add your name first.", "name");
    if (!d.period) return bad("Enter your class period.", "period");
    if (!d.code) return bad("Enter the class code from your teacher.", "code");
    if (!d.team) return bad("Enter your team name.", "team");
    var seen = {};
    seen[d.name.toLowerCase()] = true;
    for (var i = 0; i < d.people.length; i++) {
      var p = d.people[i], who = i === 0 ? "yourself" : (p.name || "teammate " + i);
      if (i > 0) {
        if (!p.name) return bad("Add the name of teammate " + i + ", or remove that teammate.", "p" + i + "-name");
        if (seen[p.name.toLowerCase()]) return bad("Each person can only be rated once. Check the names.", "p" + i + "-name");
        seen[p.name.toLowerCase()] = true;
      }
      if (!p.role) return bad("Choose a role for " + who + ".", "p" + i + "-role");
      for (var j = 0; j < D.criteria.length; j++) {
        if (!p.scores[D.criteria[j].id]) {
          var first = document.querySelector('input[name="p' + i + "-" + D.criteria[j].id + '"]');
          say("Rate " + who + " on " + D.criteria[j].label + ".", true);
          if (first) first.focus();
          return false;
        }
      }
      if (!p.well) return bad("Say one thing " + who + (i === 0 ? " did" : " did") + " well.", "p" + i + "-well");
      if (!p.help) return bad("Say one thing that would help for " + who + ".", "p" + i + "-help");
    }
    if (!d.solo && d.people.length < 2) return bad("Add at least one teammate, or check the box if you are working alone.", "add");
    return true;
  }

  function buildPayload() {
    var d = readForm();
    return {
      code: d.code, name: d.name, period: d.period, team: d.team, week: week, solo: d.solo,
      ratings: d.people.map(function (p, i) {
        var role = roleInfo(p.role);
        return { ratee: p.name, self: i === 0, role: p.role, roleName: role ? role.name : "",
          deliverable: p.scores.deliverable, quality: p.scores.quality, reliability: p.scores.reliability, teamwork: p.scores.teamwork,
          well: p.well, help: p.help, priv: p.priv };
      })
    };
  }

  /* ---------- Word (.docx) download, built in the browser with no outside libraries ---------- */
  var DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  var CRC_TABLE = (function () {
    var t = [], c, n, k;
    for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) { var c = 0xFFFFFFFF; for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(files) {
    var enc = new TextEncoder(), chunks = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = f.data, crc = crc32(data), size = data.length;
      var local = new Uint8Array(30 + name.length), lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true); lv.setUint16(10, 0, true); lv.setUint16(12, 0x21, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, size, true); lv.setUint32(22, size, true);
      lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true);
      local.set(name, 30);
      chunks.push(local, data);
      var cen = new Uint8Array(46 + name.length), cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, 0x21, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, size, true); cv.setUint32(24, size, true);
      cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
      cen.set(name, 46);
      central.push(cen);
      offset += local.length + size;
    });
    var cenSize = 0;
    central.forEach(function (c) { cenSize += c.length; });
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cenSize, true); ev.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [end]), { type: DOCX_MIME });
  }
  function xmlEscape(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function runs(text, o) {
    o = o || {};
    var rpr = "<w:rPr>" + (o.bold ? "<w:b/>" : "") + '<w:sz w:val="' + (o.size || 22) + '"/>' + (o.color ? '<w:color w:val="' + o.color + '"/>' : "") + "</w:rPr>";
    return String(text).split(/\r?\n/).map(function (line, i) {
      return "<w:r>" + rpr + (i ? "<w:br/>" : "") + '<w:t xml:space="preserve">' + xmlEscape(line) + "</w:t></w:r>";
    }).join("");
  }
  function cell(width, text, o) {
    o = o || {};
    return '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : "") +
      '</w:tcPr><w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>' + runs(text, o) + "</w:p></w:tc>";
  }
  function table(rows) {
    var border = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (n) { return "<w:" + n + ' w:val="single" w:sz="4" w:space="0" w:color="999999"/>'; }).join("");
    return '<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>' + border + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="6360"/></w:tblGrid>' +
      rows.map(function (r) { return "<w:tr>" + cell(3000, r[0], { bold: true, size: 21, fill: r[2] || "E8E4D8" }) + cell(6360, r[1], { size: 22, fill: r[2] }) + "</w:tr>"; }).join("") + "</w:tbl><w:p/>";
  }
  function scaleLabel(v) { var s = D.scale.filter(function (x) { return x.v === v; })[0]; return v + " (" + (s ? s.label : "") + ")"; }

  function buildDocx() {
    var pl = buildPayload(), w = weekInfo(week);
    var body = '<w:p><w:pPr><w:spacing w:after="80"/></w:pPr>' + runs("Weekly Team Ratings", { bold: true, size: 40 }) + "</w:p>" +
      '<w:p><w:pPr><w:spacing w:after="200"/></w:pPr>' + runs("Week " + week + ": " + w.name + " (due " + w.due.toLowerCase() + ")", { size: 26, color: "4A516A" }) + "</w:p>" +
      table([["Rater", pl.name], ["Class period", pl.period], ["Class code", pl.code], ["Team", pl.team]]);
    pl.ratings.forEach(function (r) {
      var rows = [
        [r.self ? "You: " + r.ratee : "Teammate: " + r.ratee, r.roleName, "DCF4F8"]
      ];
      D.criteria.forEach(function (c) { rows.push([c.label, scaleLabel(r[c.id])]); });
      rows.push(["One thing done well", r.well]);
      rows.push([r.self ? "One thing to do better" : "One thing that would help", r.help]);
      if (r.priv) rows.push(["Private note to teacher", r.priv]);
      body += table(rows);
    });
    body += '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1440" w:bottom="1080" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + "</w:body></w:document>";
    var types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    var enc = new TextEncoder();
    return makeZip([
      { name: "[Content_Types].xml", data: enc.encode(types) },
      { name: "_rels/.rels", data: enc.encode(rels) },
      { name: "word/document.xml", data: enc.encode(doc) }
    ]);
  }

  function downloadDocx() {
    var d = readForm();
    var safe = d.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "student";
    var fileName = safe + "-week" + week + "-team-ratings.docx";
    var url = URL.createObjectURL(buildDocx());
    var a = document.createElement("a");
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    store("week" + week + ":file", new Date().toISOString());
    return fileName;
  }

  function turnInReminder(fileName) {
    return "Now turn in your Word file (" + fileName + "): open the Week " + week + " team ratings in Google Classroom and attach it. Your ratings are not finished until you do.";
  }

  function submitRatings() {
    if (!validate()) return;
    var btn = $("submit");
    if (!CFG.submitUrl) {
      var only = downloadDocx();
      renderTrack();
      say("Your ratings were downloaded. " + turnInReminder(only));
      return;
    }
    btn.disabled = true;
    say("Sending...");
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 20000);
    fetch(CFG.submitUrl, { method: "POST", body: JSON.stringify(buildPayload()), signal: controller.signal })
      .then(function (res) { return res.json(); })
      .then(function (result) {
        clearTimeout(timer); btn.disabled = false;
        if (result && result.ok) {
          store("week" + week + ":sent", new Date().toISOString());
          var f = downloadDocx();
          renderTrack();
          say("Submitted to your teacher, and your Word file was downloaded. " + turnInReminder(f));
        } else {
          say((result && result.error) || "The ratings were not accepted. Check your class code and try again.", true);
        }
      })
      .catch(function () {
        clearTimeout(timer); btn.disabled = false;
        var f = downloadDocx();
        renderTrack();
        say("Could not confirm that your ratings reached your teacher, but your Word file was downloaded. " + turnInReminder(f), true);
      });
  }

  /* ---------- wiring ---------- */
  function init() {
    $("submit").addEventListener("click", submitRatings);
    $("form").addEventListener("submit", function (e) { e.preventDefault(); });
    $("form").addEventListener("input", saveDraft);
    $("form").addEventListener("change", function (e) {
      var t = e.target;
      if (t && /^p\d+-role$/.test(t.id)) updateLook(parseInt(t.id.slice(1), 10));
      if (t && t.id === "solo") { var d = readForm(); renderPeopleKeep(d); }
      saveDraft();
    });
    $("add").addEventListener("click", function () {
      var d = readForm(); teammates = Math.min(MAX_TEAMMATES, teammates + 1); renderPeopleKeep(d); saveDraft();
    });
    $("people").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-remove]");
      if (!b) return;
      var d = readForm(), idx = parseInt(b.getAttribute("data-remove"), 10);
      d.people.splice(idx, 1);
      teammates = Math.max(1, teammates - 1);
      d.teammates = teammates;
      restorePeople(d);
      saveDraft();
    });
    $("track").addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      saveDraft();
      week = parseInt(a.getAttribute("data-week"), 10);
      window.history.replaceState(null, "", "rate.html?week=" + week);
      renderWeek();
    });
    $("clear").addEventListener("click", function () {
      if (!window.confirm("Clear everything you wrote for this week on this computer?")) return;
      remove("week" + week); remove("week" + week + ":sent"); remove("week" + week + ":file");
      fillForm(); renderTrack(); say("This week was cleared.");
    });
    renderWeek();
  }

  function restorePeople(d) {
    // re-render the cards, then put the values back
    var shared = { name: $("name").value, period: $("period").value, code: $("code").value, team: $("team").value };
    renderPeople();
    $("name").value = shared.name; $("period").value = shared.period; $("code").value = shared.code; $("team").value = shared.team;
    d.people.forEach(function (p, i) {
      if (!$("p" + i + "-role")) return;
      $("p" + i + "-role").value = p.role || "";
      if (i > 0) $("p" + i + "-name").value = p.name || "";
      $("p" + i + "-well").value = p.well || "";
      $("p" + i + "-help").value = p.help || "";
      $("p" + i + "-private").value = p.priv || "";
      D.criteria.forEach(function (c) {
        var v = p.scores && p.scores[c.id];
        if (v) { var r = document.querySelector('input[name="p' + i + "-" + c.id + '"][value="' + v + '"]'); if (r) r.checked = true; }
      });
      updateLook(i);
    });
  }
  function renderPeopleKeep(d) { restorePeople(d); }

  init();
})();
