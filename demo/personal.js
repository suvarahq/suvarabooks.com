// Nisha's February statement fixtures share her existing practice invitation.
const solo = (() => {
  const person = books[2],
    m = (person.february = { files: [], answers: {}, closed: false });
  const entries = [
    ["bank", "01", "Studio fee", 145000, "Income"],
    ["bank", "04", "City Cab", -640, "", "cab"],
    ["bank", "05", "Apartment rent", -25000, "Personal"],
    ["bank", "07", "Amazon", -68900, "Business", "invoice"],
    ["bank", "09", "City Cab", -510, "", "repeat"],
    ["bank", "21", "Card repayment", -12000, "Transfer"],
    ["card", "08", "Weekend shopping", -3240, "", "shop"],
    ["card", "14", "Tamarind Table", -1480, "Business", "scan"],
    ["card", "21", "Payment received", 12000, "Transfer"],
  ];
  const info = {
    cab: ["City Cab", "Client meeting · 4 Feb", "Business travel"],
    repeat: ["City Cab", "Second trip · 9 Feb", "Business travel"],
    shop: ["Weekend shopping", "Clothing · 8 Feb", "Personal"],
    invoice: ["Amazon", "Work laptop · 7 Feb", "Equipment"],
    scan: ["Tamarind Table", "Lunch with client · 14 Feb", "Meals"],
  };
  const button = (title, k, soft = false) =>
    btn(title, "solo.act('" + k + "')", soft);
  const rows = () => entries.filter((r) => m.files.includes(r[0]));
  const unresolved = () => rows().filter((r) => r[5] && !m.answers[r[5]]);
  const type = (r) => m.answers[r[5]]?.type || r[4];
  function list(a) {
    return a
      .map((r) =>
        row(
          r[2],
          r[1] +
            " Feb · " +
            r[0] +
            " · " +
            (m.answers[r[5]]?.label || type(r) || "Review"),
          "solo.act('" + (r[5] || r[4]) + "')",
          (r[3] > 0 ? "+" : "−") + cash(r[3]),
          "Wallet",
        ),
      )
      .join("");
  }
  let tab = "Home",
    ca = false;
  function open(asCA = false) {
    if (asCA && !linked(person)) return;
    index = 2;
    b = person;
    item = 0;
    t = b.items[0];
    member = null;
    ca = asCA;
    client = ca ? null : b;
    view = "solo";
    state = b.ledger;
    tab = "Home";
    renderSolo();
  }
  function renderSolo() {
    modal.close();
    root.className = "practice";
    const full = m.files.length === 2,
      waiting = unresolved(),
      done = full && !waiting.length;
    const a = rows(),
      access = linked(person),
      pending = access && m.question && !m.response;
    const totals = ["Income", "Business", "Personal"].map((k) => [
      k,
      Math.abs(a.filter((r) => type(r) === k).reduce((v, r) => v + r[3], 0)),
    ]);
    const metrics =
      '<div class="tiles">' +
      totals
        .map(
          ([k, v]) =>
            '<div class="card"><small>' +
            k +
            "</small><b>" +
            cash(v) +
            "</b></div>",
        )
        .join("") +
      "</div>";
    const head =
      '<div class="barline"><button class="brand" onclick="openBook(2)">' +
      suvaraLogo +
      '</button><small>February 2027 · Sample book</small></div><div class="line"><h1>' +
      (ca ? "Mehta & Co. · Nisha Sen" : "My books") +
      "</h1><b>" +
      (ca
        ? "Accountant preview"
        : access
          ? "Shared with Mehta & Co."
          : "Nisha Sen · Private") +
      "</b></div>";
    const tabs =
      '<div class="chips">' +
      ["Home", "Money", "Inbox", "Files"]
        .map(
          (k) =>
            '<button class="chip ' +
            (tab === k ? "active" : "") +
            '" onclick="solo.act(\'' +
            k +
            "')\">" +
            k +
            (k === "Inbox" && pending ? " · 1" : "") +
            "</button>",
        )
        .join("") +
      "</div>";
    const files =
      '<div class="card"><h2>Statements</h2>' +
      ["bank", "card"]
        .map((k, i) =>
          row(
            i ? "Credit card •• 4521" : "Savings •• 0182",
            m.files.includes(k)
              ? (i ? "3" : "6") + " entries imported"
              : "Sample CSV · No bank login",
            "solo.act('" + k + "')",
            m.files.includes(k) ? "Imported" : "Preview",
            "FileText",
          ),
        )
        .join("") +
      "</div>";
    const accessCard = ca
      ? button("Back to Nisha", "owner")
      : access
        ? button("Manage access", "access", true) +
          button("Preview CA", "ca", true)
        : accessPanel();
    const ask = pending
      ? row("Mehta & Co.", m.question, "solo.act('reply')", "Reply", "Inbox")
      : m.response && access
        ? line("Business purpose", esc(m.response))
        : "<p>No outstanding questions.</p>";
    let body = "";
    if (ca)
      body =
        metrics +
        '<section class="card"><h2>Client review</h2>' +
        ask +
        (!m.question ? button("Ask about lunch", "ask") : "") +
        accessCard +
        list(a) +
        "</section>";
    else if (tab === "Money")
      body =
        files +
        '<section class="card"><h2>Transactions</h2>' +
        list(a) +
        "</section>";
    else if (tab === "Inbox")
      body =
        '<section class="card"><h2>Inbox</h2>' +
        ask +
        accessCard +
        "</section>";
    else if (tab === "Files")
      body =
        '<section class="card"><h2>Documents</h2>' +
        ["invoice", "scan", "rent"]
          .map((k) =>
            m.answers[k]
              ? row(
                  m.answers[k].label,
                  "February · View document",
                  "solo.act('" + k + "')",
                )
              : "",
          )
          .join("") +
        button("Create rent receipt", "rent", true) +
        "</section>";
    else if (!full)
      body =
        '<section class="walk"><div><b>Start with your statements</b><small>Separate personal spending from business costs. No accountant required.</small></div>' +
        button(
          m.files.length
            ? "Add " + (m.files[0] === "bank" ? "credit card" : "bank")
            : "Import statements",
          m.files.includes("bank") ? "card" : "bank",
          true,
        ) +
        "</section>" +
        files +
        (a.length ? metrics : "");
    else
      body =
        metrics +
        '<section class="card">' +
        (done
          ? "<h2>" +
            (m.closed ? "February closed" : "February summary") +
            "</h2><p>9 entries checked · 2 supporting documents</p>" +
            line(
              "Net movement before transfers",
              cash(totals[0][1] - totals[1][1] - totals[2][1]),
            ) +
            row(
              "Card repayment",
              "Bank debit and card credit · Excluded from spending",
              "solo.act(\'Transfer\')",
              cash(12000),
              "CheckCircle2",
              "green",
            ) +
            '<div class="actions">' +
            button("Export CSV", "export") +
            (m.closed ? "" : button("Close February", "close", true)) +
            button("Rent receipt", "rent", true) +
            "</div>"
          : "<h2>Needs attention · " +
            waiting.length +
            "</h2><p>Confirm the purpose of each payment or attach evidence.</p>" +
            waiting
              .map((r) =>
                row(
                  r[2],
                  info[r[5]][1],
                  "solo.act('" + r[5] + "')",
                  cash(r[3]),
                  "Tag",
                  "amber",
                ),
              )
              .join("") +
            (m.answers.repeat?.rule
              ? '<p class="positive">Saved rule matched the second City Cab ride.</p>'
              : "")) +
        "</section>" +
        (done
          ? '<section class="card section"><h2>Optional CA review</h2>' +
            ask +
            accessCard +
            (access ? "" : button("Continue privately", "private", true)) +
            "</section>"
          : "");
    root.innerHTML =
      '<div class="solo">' +
      head +
      (ca ? "" : tabs) +
      body +
      '<p class="note">Demo · Simulated files and messages · Reload to reset</p></div><div id="notice" role="status"></div>';
    scrollTo(0, 0);
  }
  function act(k) {
    if (["Home", "Inbox", "Files", "Money"].includes(k)) {
      tab = k;
      return renderSolo();
    }
    if (k === "ca") return open(true);
    if (k === "owner") return open();
    if (k === "access") return manageAccess();
    if (k === "ask" && ca && linked(person)) {
      m.question = "What was the purpose of the Tamarind Table lunch?";
      return renderSolo();
    }
    if (k === "reply")
      return openBox(
        "Reply to Mehta & Co.",
        "<p>" +
          m.question +
          '</p><form onsubmit="event.preventDefault();solo.reply(this.elements.purpose.value)"><label>Purpose<input name="purpose" required maxlength="80" value="Project kickoff with Studio North"></label><button class="btn">Send reply</button></form>',
      );
    if (k === "private")
      return openBox(
        "Your book stays private",
        "<p>You can export and close February independently.</p>" +
          button("Done", "Home"),
      );
    if (k === "bank" || k === "card") {
      const a = entries.filter((r) => r[0] === k);
      return openBox(
        k === "bank" ? "Bank statement" : "Credit card statement",
        a.map((r) => line(r[2], (r[3] > 0 ? "+" : "−") + cash(r[3]))).join("") +
          (m.files.includes(k)
            ? "Already imported"
            : button("Import " + a.length + " entries", "add" + k)),
      );
    }
    if (k.startsWith("add")) {
      const file = k.slice(3);
      if (!m.files.includes(file)) m.files.push(file);
      return renderSolo();
    }
    if (k === "Transfer")
      return openBox(
        "Card repayment",
        line("Savings debit", "−₹12,000") +
          line("Card credit", "+₹12,000") +
          line("Expense impact", "₹0") +
          button("Done", "Home"),
      );
    if (k === "rent")
      return openBox(
        "Rent receipt · February",
        line("Tenant", "Nisha Sen") +
          line("Landlord", "Maya Shah") +
          line("Rent", cash(25000)) +
          (m.answers.rent
            ? m.answers.rent.signed
              ? "Signed by Maya Shah"
              : button("Sign as landlord", "sign")
            : button("Request signature by email", "issue")),
      );
    if (k === "issue" || k === "sign") {
      m.answers.rent = { label: "Rent receipt", signed: k === "sign" };
      return act("rent");
    }
    if (info[k]) {
      const [title, sub, label] = info[k],
        r = entries.find((r) => r[5] === k);
      let html = "<p>" + sub + "</p>" + line(title, cash(r[3]));
      if (m.answers[k]) html += line("Recorded", m.answers[k].label);
      else if (k === "invoice") html += button("Find in email", "mail");
      else if (k === "scan") html += button("Scan receipt", "camera");
      else
        html +=
          (k === "cab"
            ? '<label class="check"><input type="checkbox" id="rememberCab">Remember City Cab for this book</label>'
            : "") +
          button(label, "save" + k) +
          button(k === "shop" ? "Business" : "Personal", "other" + k, true);
      return openBox("Payment details", html);
    }
    if (k === "mail" || k === "camera") {
      const mail = k === "mail";
      return openBox(
        mail ? "Email match" : "Receipt scan",
        '<section class="preview"><small>' +
          (mail ? "Sample email · Amazon" : "Sample receipt · Text extracted") +
          "</small><h2>" +
          (mail ? "Laptop · INV-021" : "Tamarind Table · 014") +
          "</h2>" +
          line(mail ? "7 Feb" : "14 Feb", cash(mail ? 68900 : 1480)) +
          line("Category", mail ? "Equipment" : "Client meals") +
          "</section>" +
          button(
            mail ? "Match invoice" : "Confirm receipt",
            mail ? "saveinvoice" : "savescan",
          ),
      );
    }
    if ((k.startsWith("save") || k.startsWith("other")) && !m.closed) {
      const id = k.replace(/^(save|other)/, ""),
        primary = k.startsWith("save"),
        personal = primary === (id === "shop");
      m.answers[id] = {
        type: personal ? "Personal" : "Business",
        label: primary ? info[id][2] : personal ? "Personal" : "Business",
      };
      if (
        id === "cab" &&
        document.querySelector("#rememberCab")?.checked &&
        !m.answers.repeat
      )
        m.answers.repeat = { ...m.answers.cab, rule: true };
      return renderSolo();
    }
    if (!unresolved().length && m.files.length === 2) {
      if (k === "close") {
        m.closed = true;
        return renderSolo();
      }
      if (k === "export") {
        const a = document.createElement("a");
        a.download = "suvarabooks-february.csv";
        a.href = URL.createObjectURL(
          new Blob(
            [
              [
                "Day,Account,Merchant,INR,Type,Details",
                ...rows().map((r) =>
                  [
                    r[1],
                    r[0],
                    r[2],
                    r[3],
                    type(r),
                    m.answers[r[5]]?.label,
                  ].join(","),
                ),
              ].join("\n"),
            ],
            { type: "text/csv" },
          ),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        return;
      }
    }
    openBox("Transaction", line("Classification", k));
  }
  return {
    open,
    act,
    render: renderSolo,
    reply(v) {
      if (linked(person) && v.trim()) {
        m.response = v.trim();
        renderSolo();
      }
    },
  };
})();
