const pilot = (() => {
  const names = [
    "Cedar Labs",
    "Priya Rao",
    "Arjun Shah",
    "Kriti Design",
    "Zenith LLP",
  ];
  for (const name of ["Neha Jain", "Ishan Roy"])
    staff.push({
      name,
      role: "Accountant",
      status: "Active",
      email: name.split(" ")[0] + "@example.invalid",
      grants: new Map(),
    });
  const data = [];
  function attach(book, seed = false) {
    if (book.engagement) return book.engagement;
    const id = data.length,
      i = books.indexOf(book);
    const ready = seed && id % 5 === 3,
      waiting = seed && id % 5 === 2;
    const k = [2, 0, 3, 0][id % 4];
    if (seed && id % 5 !== 1) staff[k].grants.set(i, false);
    const record = {
      bookIndex: i,
      get closed() {
        return !!book.january?.closed;
      },
      get owner() {
        return eligibleOwner(this) ? staff[this.assignee].name : "";
      },
      assignee: seed && id % 5 !== 1 ? k : undefined,
      name: book.name,
      id,
      // Separate sample ledger, with card settlement still awaiting posting.
      opening: 500000,
      cardCredit: 12000,
      postings: Array.from({ length: 500 }, (_, n) => n)
        .filter((n) => n !== 43)
        .map((n) => ({
          ref: "B" + (1001 + n),
          value: n === 42 ? 78999 : 100 + ((37 * n + id) % 401),
        })),

      due: 3 + (id % 10),
      imported: ready || waiting,
      request: waiting ? "Email" : "",
      proof: ready,
      reply: ready ? "Work laptop" : "",
      group: ready ? "Travel" : "",
      match: ready,
      submitted: ready ? "Checked invoice and card payment." : "",
      log: ["January checklist created"],
      ledger: "",
      managed: false,
    };
    book.engagement = record;
    data.push(record);
    return record;
  }
  function eligibleOwner(c) {
    const m = staff[c.assignee];
    return m?.role === "Accountant" && allowed(m, c.bookIndex);
  }
  attach(books[1], true);
  attach(books[0], true);
  for (let id = 2; id < 50; id++) {
    const next = makeBook(
      names[id] ||
        ["Aster", "Lotus", "Meridian", "Indigo", "Orchid"][id % 5] +
          " Studio " +
          (id + 1),
      id % 3 !== 2,
    );
    next.access = "active";
    books.push(next);
    attach(next, true);
  }
  let x = data[0],
    role = "Partner",
    page = "queue",
    filter = "All",
    query = "",
    offset = 0,
    search = "";
  const action = (label, key, soft = true) =>
    btn(label, "pilot.act('" + key + "')", soft);
  const field = (name, values, v) =>
    `<select aria-label="${name}" name="${name}">${values.map((a) => `<option ${a === v ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>`;
  const form = (key, body, label) =>
    `<form onsubmit="event.preventDefault();pilot.act('${key}',Object.fromEntries(new FormData(this)))">${body}<button class="btn">${label}</button></form>`;
  const note =
    '<label>Note<input name="note" maxlength="180" required pattern=".*[^ ].*"></label>';
  const pending = (c) =>
    !c.imported
      ? 0
      : (c.group ? 0 : 42) + (c.proof ? 0 : 1) + (c.match ? 0 : 1);
  const status = (c) =>
    c.closed
      ? "Closed"
      : books[c.bookIndex].january?.submitted
        ? teamPending(books[c.bookIndex])
          ? "Waiting"
          : "Ready to close"
        : c.exported
          ? "Handoff"
          : c.approved
            ? "Handoff"
            : c.submitted
              ? "Review"
              : !c.owner
                ? "Unassigned"
                : c.request && !c.proof
                  ? "Waiting"
                  : c.returned
                    ? "Returned"
                    : c.imported
                      ? "Preparing"
                      : "Import needed";
  const due = (c) => !c.closed && c.due < 7;
  function queue() {
    books.filter(linked).forEach((c) => attach(c));
    const list = data.filter(
      (c) =>
        linked(books[c.bookIndex]) &&
        (role === "Partner" ||
          (eligibleOwner(c) && c.assignee === x.assignee)) &&
        [c.name, c.owner].join(" ").toLowerCase().includes(query.toLowerCase()),
    );
    const items = list.filter(
      (c) =>
        filter === "All" ||
        filter === status(c) ||
        (filter === "Overdue" && due(c)),
    );
    const options = [
      "All",
      "Unassigned",
      "Overdue",
      "Waiting",
      "Review",
      "Import needed",
      "Preparing",
      "Returned",
      "Handoff",
      "Ready to close",
      "Closed",
    ];
    return `<div class="line"><div><div class="kicker">January close · 7 Feb 2027</div><h1>${role === "Partner" ? "Practice overview" : esc(x.owner) + " · My work"}</h1></div>${role === "Partner" ? '<div class="actions">' + link("January tasks", "janBoard()") + link("December 2026", "practiceGo(\'firm\')") + "</div>" : ""}</div>
<div class="meters">${["Overdue", "Waiting", "Review", "Closed"].map((k) => `<button aria-pressed="${filter === k}" onclick="pilot.act('filter:${filter === k ? "All" : k}')"><small>${k}</small><b>${list.filter((c) => (k === "Overdue" ? due(c) : status(c) === k)).length}</b></button>`).join("")}</div>
${role === "Partner" && filter === "All" && !query && linked(books[1]) ? '<div class="walk"><div><b>Cedar Labs · Guided demo</b><small>Follow a statement from import to partner sign-off.</small></div>' + action(data[0].closed ? "View close" : data[0].imported ? "Continue" : "Start demo", "guide") + "</div>" : ""}
<section class="card"><div class="finder"><input type="search" aria-label="Client or staff" placeholder="Client or staff" value="${esc(query)}" oninput="pilot.find(this)">${field("status", options, filter).replace("<select", '<select onchange="pilot.find(this)"')}</div>
<div class="line"><p>${items.length} of ${data.filter((c) => linked(books[c.bookIndex]) && (role === "Partner" || (eligibleOwner(c) && c.assignee === x.assignee))).length} clients</p>${filter !== "All" || query ? action("Clear filters", "clear") : ""}</div>
${
  items
    .map((c) => {
      const book = books[c.bookIndex],
        m = book.january,
        state = status(c);
      const detail = c.closed
        ? "January locked"
        : m?.submitted
          ? teamPending(book) + " tasks pending"
          : c.imported
            ? pending(c) +
              " HDFC items · " +
              janExceptions(book).length +
              " other exceptions"
            : m?.files.length
              ? m.files.length +
                "/2 statements · " +
                janExceptions(book).length +
                " exceptions"
              : "Awaiting statements";
      return `<button class="caseRow" onclick="pilot.act('open:${c.id}')"><span><b>${esc(c.name)}</b><small>${esc(c.owner || "No owner")}</small></span><small class="${due(c) ? "late" : ""}">${c.closed ? "Complete" : (due(c) ? "Overdue" : "Due") + " " + c.due + " Feb"}</small><small>${detail}</small><span class="flag" data-state="${state}">${state}</span></button>`;
    })
    .join("") || "<p>No matches. Try a different name or status.</p>"
}</section>`;
  }
  function find(el) {
    if (el.tagName === "SELECT") filter = el.value;
    else query = el.value;
    const wrap = root.querySelector(".portfolio");
    const fresh = document.createElement("div");
    fresh.innerHTML = queue();
    const oldCard = wrap.querySelector("section");
    const freshCard = fresh.querySelector("section");
    while (oldCard.children.length > 1) oldCard.lastElementChild.remove();
    oldCard.append(...Array.from(freshCard.children).slice(1));
    wrap.querySelector(".meters").replaceWith(fresh.querySelector(".meters"));
    const banner = wrap.querySelector(".walk"),
      newBanner = fresh.querySelector(".walk");
    if (banner && !newBanner) banner.remove();
    else if (!banner && newBanner) oldCard.before(newBanner);
  }
  function rows(record = x) {
    return Array.from({ length: 500 }, (_, i) => ({
      ref: "B" + (1001 + i),
      name:
        i < 42
          ? "UBER INDIA"
          : i === 42
            ? "AMZN MARKET"
            : i === 43
              ? "CARD PAYMENT"
              : ["Metro", "Stationery", "Cloud hosting"][i % 3],
      cat:
        i < 42
          ? record.group
          : i === 42
            ? record.proof
              ? record.reply
              : ""
            : i === 43
              ? record.match
                ? "Card transfer"
                : ""
              : ["Travel", "Office", "Software"][i % 3],
      amount:
        i === 42
          ? 78999
          : i === 43
            ? 12000
            : 100 + ((i * 37 + record.id) % 401),
    }));
  }
  const sum = (a) => a.reduce((s, r) => s + r.amount, 0);
  function controls() {
    const bank = rows(),
      posted = new Map(x.postings.map((r) => [r.ref, r.value]));
    const bankClose = x.opening - sum(bank),
      bookClose = x.opening - x.postings.reduce((n, r) => n + r.value, 0);
    const matched = bank.filter((r) => posted.get(r.ref) === r.amount).length;
    const residual = Math.abs(bankClose - bookClose + x.cardCredit);
    return {
      bankClose,
      bookClose,
      matched,
      residual,
      ok:
        matched === 499 &&
        posted.size === 499 &&
        bank[43].amount === x.cardCredit &&
        !residual,
    };
  }
  function ledger() {
    const all = rows().filter((r) =>
      [r.ref, r.name, r.cat, r.amount]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    );
    return (
      '<section class="card">' +
      heading("Statement", action("Back", "case")) +
      form(
        "find",
        `<input aria-label="Search transactions" name="q" value="${esc(search)}" placeholder="Merchant, amount or reference">`,
        "Search",
      ) +
      line("Results", all.length) +
      all
        .slice(offset, offset + 25)
        .map((r) =>
          row(
            r.name,
            r.ref + " · " + (r.cat || "Review"),
            "pilot.act('detail:" + r.ref + "')",
            cash(r.amount),
          ),
        )
        .join("") +
      (offset ? action("Previous", "prev") : "") +
      (offset + 25 < all.length ? action("Next", "next") : "") +
      "</section>"
    );
  }
  function collection() {
    if (x.proof)
      return (
        line("INV-018 · " + esc(x.reply), cash(78999)) +
        action("View evidence", "invoice")
      );
    if (role === "Client")
      return x.request
        ? `<p>Mehta & Co. · Please identify the ₹78,999 Amazon purchase and attach its invoice.</p>${form("reply", field("Purpose", ["Work laptop", "Studio equipment"], "") + '<label class="check"><input type="checkbox" required>Attach sample invoice INV-018</label>', "Send response")}`
        : "<p>No requests yet.</p>";
    if (x.request)
      return (
        line("Awaiting reply", esc(x.request)) +
        (x.reminded ? "<p>Reminder sent</p>" : action("Remind", "remind")) +
        action(
          x.managed ? "Preview secure link" : "Open client Inbox",
          "Client",
          false,
        )
      );
    return form(
      "send",
      line("Amazon · B1043", cash(78999)) +
        field("Channel", ["WhatsApp", "Email"], "WhatsApp"),
      "Request purpose and invoice",
    );
  }
  function work() {
    if (!x.imported)
      return (
        "<p>HDFC current · January CSV · 500 debits</p>" +
        action("Preview import", "preview", false)
      );
    return `<div class="completion">${line("January statement", 500 - pending(x) + " / 500 checked")}<progress max="500" value="${500 - pending(x)}"></progress></div>${action("Browse transactions", "ledger")}
<h2 class="section">1 · Merchant group</h2>${x.group ? line("42 Uber debits", esc(x.group)) + action("Undo group", "undo") : action("Review 42 similar debits", "group", false)}
<h2 class="section">2 · ${x.proof ? "Invoice received" : x.request ? "Waiting for client" : "Missing evidence"}</h2>${collection()}
<h2 class="section">3 · ${x.match ? "Reconciled" : "Reconcile"}</h2>${x.match ? line("Card transfer", "Matched") : action("Compare records", "compare")}
${!pending(x) ? form("submit", note, "Submit for partner review") : "<p>Resolve the open items to submit.</p>"}`;
  }
  function review() {
    const total = sum(rows()) - 12000;
    return `<h2>Review pack</h2><p>${esc(x.owner)} · ${esc(x.submitted)}</p>
${line("January spend", cash(total))}${line("December spend", cash(190000))}${line("Change", Math.round(100 * (total / 190000 - 1)) + "%")}
${line("New high-value purchase", cash(78999))}${line("42 Uber entries", esc(x.group))}${line("Card transfer excluded", cash(12000))}${line("Bank difference", cash(controls().residual))}
<div class="actions">${action("View evidence", "invoice")}${action("Browse transactions", "ledger")}</div>
${role === "Partner" && !x.approved ? action("Approve preparation", "approve", false) + form("return", note, "Return to staff") : ""}`;
  }
  function handoff() {
    return `<h2>Accounting handoff</h2><p>Sample CSV for review · No connection to Tally. Staging prepares the file locally.</p>${line("Payment vouchers", "499")}${line("Card transfer", "1")}
${x.exported ? line("Batch", "JAN-" + (x.id + 1)) + line("Amazon ledger", esc(x.ledger)) + action("Download CSV", "csv") + (role === "Partner" && !x.closed ? action("Review January book", "main", false) : "") : form("export", line("Bank", "HDFC current") + line("Amazon · " + esc(x.reply), "Choose ledger") + field("Ledger", ["Computer equipment", "Plant and machinery"], x.reply === "Work laptop" ? "Computer equipment" : "Plant and machinery") + line("Card payment", "Card liability"), "Stage Tally batch")}`;
  }
  function guidance() {
    if (!x.guided || x.closed) return "";
    let tip =
      role === "Client"
        ? x.proof
          ? "Your invoice is now visible to the accountant."
          : "Confirm what you bought and attach the sample invoice."
        : x.exported
          ? "Open the January book to finish bank and card reconciliation."
          : x.approved
            ? "Choose a ledger for the purchase and stage a local CSV batch."
            : x.submitted
              ? role === "Staff"
                ? "The partner can now inspect your work."
                : "Check the large purchase against its invoice before approval."
              : role === "Partner"
                ? x.owner
                  ? "Open the staff workbench to prepare " +
                    esc(x.name) +
                    "’s statement."
                  : "Choose an accountant with book access."
                : !x.imported
                  ? "Check the opening and closing balances before importing."
                  : !x.group
                    ? "Inspect the 42 Uber entries, then apply one category."
                    : !x.request
                      ? "Request the purpose and invoice for the Amazon purchase."
                      : !x.proof
                        ? "Open the client Inbox to answer the request."
                        : !x.match
                          ? "Compare the bank debit with the card credit to avoid double-counting."
                          : "Summarise your checks for the partner.";
    return (
      '<div class="guidance" role="status"><b>Next step</b> ' + tip + "</div>"
    );
  }
  function book() {
    let body = "";
    if (x.closed && !x.imported) body = "<p>January is closed.</p>";
    else if (role === "Client")
      body = x.closed
        ? "<p>January closed by Mehta & Co.</p>" + collection()
        : (x.proof
            ? "<p>Response received · " +
              (x.approved
                ? "Preparation approved"
                : x.submitted
                  ? "Under partner review"
                  : "With your accountant") +
              "</p>"
            : "") + collection();
    else if (x.approved)
      body =
        handoff() +
        "<details><summary>Approved review pack</summary>" +
        review() +
        "</details>";
    else if (x.submitted) body = review();
    else if (role === "Staff") body = work();
    else
      body =
        "<details " +
        (x.owner ? "" : "open") +
        "><summary>" +
        (x.owner ? "Edit assignment" : "Assign accountant") +
        "</summary>" +
        form(
          "assign",
          '<label>Accountant · existing book access<select required name="Owner"><option value="">Choose accountant</option>' +
            staff
              .map((m, k) =>
                m.role === "Accountant" && allowed(m, x.bookIndex)
                  ? '<option value="' +
                    k +
                    '" ' +
                    (x.assignee === k ? "selected" : "") +
                    ">" +
                    esc(m.name) +
                    " · " +
                    data.filter(
                      (c) => c.assignee === k && !c.closed && eligibleOwner(c),
                    ).length +
                    " open</option>"
                  : "",
              )
              .join("") +
            "</select></label>" +
            link("Team & access", "teamHome()") +
            field(
              "Mode",
              ["Collaborative", "CA-managed"],
              x.managed ? "CA-managed" : "Collaborative",
            ) +
            `<label>Due in February<input type="number" name="due" required min="1" max="28" value="${x.due}"></label>`,
          "Save assignment",
        ) +
        "</details>" +
        (x.owner ? action("Open staff workbench", "Staff", false) : "");
    if (x.saved && role === "Partner" && !x.submitted)
      body = '<p role="status" class="positive">Assignment saved</p>' + body;
    if (
      role === "Partner" &&
      !x.owner &&
      !x.submitted &&
      !x.closed &&
      !staff.some((m) => m.role === "Accountant" && allowed(m, x.bookIndex))
    )
      body =
        "<p>No accountant has access to this book. Grant access in Team &amp; access, then choose an owner.</p>" +
        btn("Team & access", "teamHome()");
    if (!x.closed && role === "Staff" && x.submitted && !x.approved)
      body =
        '<div class="walk">Submitted for review' +
        action("Preview partner review", "Partner") +
        "</div>" +
        body;
    if (!x.closed && role === "Client" && x.proof && x.owner && !x.submitted)
      body +=
        '<div class="walk">Shared with ' +
        esc(x.owner) +
        action("Continue as staff", "Staff") +
        "</div>";
    if (x.imported && !x.submitted && role !== "Staff")
      body += action("View statement", "ledger");
    return `<div class="kicker">HDFC · ${role === "Client" ? "My Inbox" : status(x)}</div><h1>${esc(x.name)}</h1>
${guidance()}<section class="card section">${role !== "Client" ? line(esc(x.owner || "Unassigned"), "Due " + x.due + " Feb") + (x.returned ? "<p>Partner feedback · " + esc(x.returned) + "</p>" : "") : ""}${body}</section>
${
  role !== "Client"
    ? '<details class="card section"><summary>Activity · ' +
      x.log.length +
      "</summary>" +
      x.log
        .slice()
        .reverse()
        .map((v) => "<p>" + esc(v) + "</p>")
        .join("") +
      "</details>"
    : ""
}`;
  }
  function render() {
    if (page !== "queue") {
      index = x.bookIndex;
      b = books[index];
      item = 0;
      t = b.items[0];
      b.janActive = true;
      setupJan(index);
      if (!linked(b)) return practiceGo("firm");
      if (role === "Staff" && !eligibleOwner(x)) return teamHome();
    }
    view = "portfolio";
    member = role === "Staff" ? staff[x.assignee] : null;
    client = role === "Client" ? b : null;

    modal.close();
    root.className = "practice";
    root.innerHTML = `<div class="desk"><header class="deskhead"><button class="wordmark" onclick="practiceGo('firm')">${suvaraLogo}</button><strong>Mehta & Co.</strong>${page === "queue" ? link("Practice menu", "practiceGo('firm')") : action("January book", "main")}</header>
${
  page === "queue"
    ? (role === "Staff" ? action("Partner", "Partner") : "") +
      '<div class="portfolio">' +
      queue() +
      "</div>"
    : `<div class="rolebar"><div class="roles" aria-label="Preview as">${["Partner", ...(x.owner ? ["Staff"] : []), "Client"].map((k) => `<button aria-pressed="${role === k}" onclick="pilot.act('${k}')">${k}</button>`).join("")}</div><select aria-label="Book month" onchange="pilot.act(this.value)"><option value="dec">December 2026</option><option value="main" selected>January 2027</option></select></div>
<div class="casebody">${role === "Client" ? "" : link(role === "Partner" ? "Overview" : "My work", "pilot.act('queue')")}${page === "ledger" ? ledger() : book()}</div>`
}
<p class="note">Demo · Fictional records and role previews · Reload to reset</p></div>`;
    scrollTo(0, 0);
  }
  function log(s) {
    x.log.push((role === "Staff" ? x.owner : role) + " · " + s);
  }
  function act(key, f = {}) {
    const [k, v] = key.split(":");
    const staffEdit =
      role === "Staff" && eligibleOwner(x) && !x.submitted && !x.closed;
    if (k !== "start" && view !== "portfolio") return;
    if (
      page !== "queue" &&
      k !== "start" &&
      (!linked(books[x.bookIndex]) || (role === "Staff" && !eligibleOwner(x)))
    )
      return;
    if (
      x.closed &&
      [
        "assign",
        "send",
        "remind",
        "reply",
        "submit",
        "return",
        "approve",
        "export",
        "import",
        "apply",
        "undo",
        "match",
      ].includes(k)
    )
      return;
    if (k === "main" || k === "dec") {
      const i = x.bookIndex;
      books[i].janActive = k === "main";
      if (role === "Client") return openBook(i, k === "main" ? 2 : 0);
      if (role === "Staff") return staffView(x.assignee, i);
      return practiceGo(k === "main" ? "january" : "ca", i, 0);
    }
    if (k === "guide" && role === "Partner" && linked(books[1])) {
      x = data[0];
      page = "case";
      x.guided = true;
      if (x.closed || x.exported) return practiceGo("january", x.bookIndex, 0);
    } else if (k === "start") {
      role = "Partner";
      page = "queue";
      filter = "All";
      query = "";
    } else if (k === "search") {
      query = f.q;
      filter = f.status;
    } else if (k === "filter") {
      filter = v;
    } else if (k === "open") {
      if (
        !linked(books[data[+v].bookIndex]) ||
        role === "Client" ||
        (role === "Staff" &&
          (!eligibleOwner(data[+v]) || x.assignee !== data[+v].assignee))
      )
        return;
      x = data[+v];
      page = "case";
    } else if (k === "queue") {
      page = "queue";
    } else if (k === "clear") {
      filter = "All";
      query = "";
      page = "queue";
    } else if (["Partner", "Staff", "Client"].includes(k)) {
      role = k;
      page = "case";
    } else if (k === "case") page = "case";
    else if (k === "ledger" && x.imported) {
      page = "ledger";
      search = "";
      offset = 0;
    } else if (k === "find") {
      search = f.q;
      offset = 0;
    } else if (k === "next") offset += 25;
    else if (k === "prev") offset -= 25;
    else if (k === "detail") {
      const r = rows().find((a) => a.ref === v);
      return openBox(
        r.ref,
        line(r.name, cash(r.amount)) +
          line("Classification", esc(r.cat || "Pending")) +
          "<p>" +
          (+v.slice(1) < 1043
            ? "Grouped debit · Uber"
            : v === "B1043"
              ? "Invoice INV-018"
              : v === "B1044"
                ? "Card settlement"
                : "Reference and amount matched to book") +
          "</p>" +
          action("Back to book", "case"),
      );
    } else if (k === "invoice" && x.proof)
      return openBox(
        "INV-018 · Sample invoice",
        line("Amazon", cash(78999)) +
          line("Purpose", esc(x.reply)) +
          line("Reference", "B1043"),
      );
    else if (k === "assign" && role === "Partner" && !x.submitted) {
      if (
        !f.Owner ||
        staff[+f.Owner]?.role !== "Accountant" ||
        !allowed(staff[+f.Owner], x.bookIndex)
      )
        return;
      x.assignee = +f.Owner;
      x.due = +f.due;
      x.managed = f.Mode === "CA-managed";
      x.saved = true;
      log("Assigned " + x.owner + " · " + f.Mode + " · " + x.due + " Feb");
    } else if (k === "preview" && staffEdit && !x.imported)
      return openBox(
        "January · HDFC current",
        line("Opening", cash(500000)) +
          line("500 debits", cash(sum(rows()))) +
          line("Closing", cash(500000 - sum(rows()))) +
          "<p>456 routine matches · 42 similar debits · 1 purchase · 1 card payment</p>" +
          action("Import 500 entries", "import", false),
      );
    else if (k === "import" && staffEdit && !x.imported) {
      if (b.january.submitted)
        return openBox(
          "Already submitted",
          "Return January for changes before importing.",
        );
      x.imported = true;
      log("Imported HDFC · 500 rows");
    } else if (k === "group" && staffEdit)
      return openBox(
        "Uber · 42 debits",
        line("Combined", cash(sum(rows().slice(0, 42)))) +
          form(
            "apply",
            field("Category", ["Travel", "Staff transport"], ""),
            "Apply to 42",
          ) +
          rows()
            .slice(0, 42)
            .map((r) => line(r.ref, cash(r.amount)))
            .join(""),
      );
    else if (k === "apply" && staffEdit) {
      x.group = f.Category;
      log("42 Uber debits → " + x.group);
    } else if (k === "undo" && staffEdit) {
      log("Reverted " + x.group);
      x.group = "";
    } else if (k === "send" && staffEdit && !x.request) {
      x.request = f.Channel;
      log("Requested invoice via " + x.request);
    } else if (k === "remind" && staffEdit && !x.reminded) {
      x.reminded = true;
      log("Reminder · " + x.request);
    } else if (k === "reply" && role === "Client" && x.request && !x.proof) {
      x.proof = true;
      x.reply = f.Purpose;
      log("Attached INV-018 · " + x.reply);
    } else if (k === "compare" && staffEdit) {
      const c = controls();
      return openBox(
        "Transfer match",
        line("Bank debit B1044", cash(12000)) +
          line("Card credit C215", cash(12000)) +
          line("Reference matches", c.matched + " / 500") +
          line("Bank closing", cash(c.bankClose)) +
          line("Book before transfer", cash(c.bookClose)) +
          line("Difference after match", cash(c.residual)) +
          "<p>Record the card repayment once and exclude it from spending.</p>" +
          (c.ok
            ? action("Match transfer", "match", false)
            : "Resolve differences first"),
      );
    } else if (k === "match" && staffEdit && controls().ok) {
      x.match = true;
      log("B1044 matched C215");
    } else if (
      k === "submit" &&
      staffEdit &&
      x.imported &&
      controls().ok &&
      !pending(x) &&
      f.note.trim()
    ) {
      x.submitted = f.note;
      x.returned = "";
      log("Submitted · " + f.note);
    } else if (
      k === "return" &&
      role === "Partner" &&
      x.submitted &&
      !x.approved &&
      f.note.trim()
    ) {
      x.submitted = "";
      x.returned = f.note;
      log("Returned · " + f.note);
    } else if (
      k === "approve" &&
      role === "Partner" &&
      x.submitted &&
      !x.approved &&
      controls().ok &&
      !pending(x)
    ) {
      x.approved = true;
      log("Preparation approved");
    } else if (
      k === "export" &&
      role !== "Client" &&
      x.approved &&
      !x.exported
    ) {
      x.ledger = f.Ledger;
      x.exported = true;
      log("Staged 500 entries · " + x.ledger);
    } else if (k === "csv" && x.exported && role !== "Client") {
      const a = document.createElement("a");
      a.download = "JAN-" + (x.id + 1) + ".csv";
      a.href = URL.createObjectURL(
        new Blob(
          [
            [
              "Client,Period,Reference,Type,Debit ledger,Credit ledger,INR,Evidence",
              ...rows().map((r, i) =>
                [
                  x.name,
                  "2027-01",
                  r.ref,
                  i === 43 ? "Transfer" : "Payment",
                  i === 42 ? x.ledger : i === 43 ? "Card liability" : r.cat,
                  "HDFC current",
                  r.amount,
                  i === 42 ? "INV-018" : i === 43 ? "C215" : "",
                ].join(","),
              ),
            ].join("\r\n"),
          ],
          { type: "text/csv" },
        ),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return;
    }
    render();
  }
  function open(i) {
    const c = books[i];
    if (!linked(c)) return;
    const record = attach(c);
    if (member && (!eligibleOwner(record) || member !== staff[record.assignee]))
      return;
    if (client && client !== c) return;
    role = client ? "Client" : member ? "Staff" : "Partner";
    x = record;
    page = "case";
    render();
  }
  function entry(c) {
    if (!linked(c) || (client && !c.engagement?.imported)) return "";
    const e = attach(c);
    if (member && (!eligibleOwner(e) || member !== staff[e.assignee]))
      return "";
    return row(
      "HDFC workbench",
      client
        ? e.proof
          ? "Invoice received"
          : e.request
            ? "Invoice requested"
            : "January activity"
        : status(e) + " · " + (e.owner || "Unassigned"),
      "pilot.open(" + e.bookIndex + ")",
      e.imported ? "500 rows" : "",
    );
  }
  function transactions(c) {
    return c.engagement?.imported ? rows(c.engagement) : [];
  }
  function spending(c) {
    return sum(transactions(c).filter((r) => r.ref !== "B1044"));
  }
  return { act, open, entry, pending, transactions, spending, find };
})();
