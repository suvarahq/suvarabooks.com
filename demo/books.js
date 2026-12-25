// The practice and each client reference the same in-memory book and payment objects.
let client = null,
  personalState;
for (const book of books)
  book.ledger = { rows: [], extra: [], card: false, reminders: true, host: 0 };
function importRows(book) {
  if (book.imported) return;
  book.imported = true;
  sampleHistory(book);
  book.ledger.rows.push(
    ...book.items.map((x, i) => ({
      name: x.name,
      day: x.day,
      value: x.amount,
      source: "December statement",
      cat: personalBook(book) ? 3 : 4,
      payment: i,
      raw: sourceRow(x),
      merchant: "",
      note: "",
    })),
  );
}
function leavePersonal() {
  clearBanner();
  if (
    root.childElementCount &&
    !client &&
    !root.classList.contains("practice") &&
    !books.some((x) => x.ledger === state)
  )
    personalState = state;
}
function personal() {
  if (!personalState) return startLive("email");
  client = null;
  state = personalState;
  root.className = "";
  go(0);
}
function openBook(i, p = 0) {
  leavePersonal();
  index = i;
  b = client = books[i];
  item = 0;
  t = b.items[item];
  view = "client";
  state = b.ledger;
  root.className = "";
  go(p);
}
function switcher() {
  const practice = root.classList.contains("practice");
  const name = practice
    ? "Mehta & Co. · CA"
    : client
      ? client.name + " · " + (personalBook(client) ? "Personal" : "Business")
      : "Anika · Automation";
  return `<button class="switcher" onclick="chooseBook()">${I("Layers")}<span>${name}</span>${I("ChevronRight")}</button>`;
}
function chooseBook() {
  openBox(
    "Switch workspace",
    "<p>Demo roles share this tab. Switch without losing changes.</p>" +
      row(
        "Practice overview",
        "January · portfolio and reviews",
        "pilot.act('start')",
        "",
        "Briefcase",
      ) +
      row(
        "Mehta & Co.",
        "CA practice · All clients",
        "practiceGo('firm')",
        "",
        "Briefcase",
      ) +
      `<input type="search" aria-label="Find client" placeholder="Find client" oninput="for(const el of this.nextElementSibling.children)el.style.display=el.textContent.toLowerCase().includes(this.value.toLowerCase())?'':'none'"><div>` +
      books
        .map((x, i) =>
          x.created === false
            ? ""
            : row(
                x.name,
                x.type,
                "openBook(" + i + ")",
                clientRequests(x).length
                  ? clientRequests(x).length + " open"
                  : "",
                personalBook(x) ? "Home" : "Briefcase",
              ),
        )
        .join("") +
      "</div>" +
      row(
        "Anika",
        "Personal automation · SMS and invoices",
        "personal()",
        "",
        "Smartphone",
      ),
  );
}
function clientRequests(book) {
  return book.janActive ? janInbox(book) : decRequests(book);
}
function decRequests(book) {
  if (!linked(book))
    return book.access === "pending" && book.invitation.fromFirm
      ? [
          {
            name: "Mehta & Co.",
            sub: "Review invitation",
            action: "reviewAccess(" + books.indexOf(book) + ")",
            icon: "Briefcase",
            amount: "",
          },
        ]
      : [];
  return book.items.flatMap((x, i) => {
    const sign = x.stage === 4 && x.signers[x.signed.length] === "Priya Rao";
    return sign || x.stage === 1
      ? [
          {
            payment: i,
            name: sign ? "Sign " + x.kind.toLowerCase() : x.name,
            sub: sign ? "Mehta & Co. · " + x.channel : x.question,
            action: sign
              ? "practiceGo('invite',index," + i + ")"
              : "requestReply(" + i + ")",
            amount: cash(x.amount),
            icon: sign ? "FileText" : "Inbox",
          },
        ]
      : [];
  });
}
function requestReply(i) {
  item = i;
  t = client.items[i];
  const r = state.rows.find((r) => r.payment === i);
  openBox(
    "Mehta & Co.",
    `<p>${esc(t.question)}</p><div class="preview">${line(t.name, cash(t.amount))}<small>${t.day} Dec · ${client.account}</small>${t.pay ? payroll() : ""}</div>
 <form onsubmit="submitAnswer(event)"><label>Your reply<input name="answer" maxlength="140" required value="${esc(t.answer)}"></label>
 <label>Supporting file<select name="file"><option value="">No attachment</option><option>${esc(r.doc || t.name + " supporting note.pdf")}</option></select></label>
 <small>Sample file only. Your reply and selected file will be visible to the CA.</small><button class="btn">Send reply</button></form>`,
  );
}
function submitAnswer(e) {
  e.preventDefault();
  if (!e.target.elements.answer.value.trim()) return;
  const file = e.target.elements.file.value;
  if (file) {
    t.support = file;
    state.rows.find((r) => r.payment === item).doc = file;
  }
  reply(e);
}
function clientHistory() {
  if (!linked(client))
    return client.access === "pending" && client.invitation.fromFirm
      ? ""
      : accessPanel();
  return (
    client.items
      .map((x, i) =>
        x.reply
          ? row(
              x.name,
              "Reply sent · " + states[x.stage],
              "thread(" + i + ")",
              "",
              "CheckCircle2",
              "green",
            )
          : "",
      )
      .join("") +
    `<div class="team"><small>Demo perspective</small>${link("Return to CA", "practiceGo('ca',index,item)")}</div>`
  );
}
function thread(i) {
  const x = client.items[i];
  openBox(
    x.name,
    `<p>${esc(x.question)}</p><div class="preview"><small>You</small>${esc(x.reply)}<small>${esc(x.support || "")}</small></div><p>${states[x.stage]}</p>${btn("View payment", "clientDetail(" + state.rows.findIndex((r) => r.payment === i) + ")")}${btn("Return to CA", "practiceGo('ca',index," + i + ")", true)}`,
  );
}
function clientFiles() {
  return [
    ...(client.imported
      ? [{ statement: true, name: "December bank statement" }]
      : []),
    ...client.items.flatMap((x, i) =>
      [5, 6].includes(x.stage)
        ? [{ signed: i, name: x.kind + " · " + x.ref }]
        : [],
    ),
  ];
}
function clientDocument(i) {
  item = i;
  t = b.items[i];
  openBox(
    "Signed document",
    sheet() +
      btn("Print signed copy", "printDoc()") +
      btn(
        "View payment",
        "clientDetail(" + state.rows.findIndex((r) => r.payment === i) + ")",
        true,
      ),
  );
}
function clientHome() {
  if (client === books[2])
    return (
      `<div class="walk"><div><b>February · My books</b><small>Run your own monthly review</small></div>${btn("Open February", "solo.open()", true)}</div>` +
      clientDecemberHome()
    );
  return clientDecemberHome();
}
function clientDecemberHome() {
  const n = tasks().length;
  return `<div class="grid home"><div class="hero"><div><p>Book balance</p><div class="big">${balance() < 0 ? "−" : ""}${cash(balance())}</div><small>${client.account} · ${client.closed ? "December closed" : client.imported ? "Statement imported" : "Opening balance"}</small></div><div class="pair"><div><small>Received</small><b>${cash(earned())}</b></div><div><small>Spent</small><b>${cash(spent())}</b></div></div></div>${chart()}</div>
 ${
   linked(client)
     ? `<div class="card section">${heading(janExceptions(client).length ? "Needs attention" : "Mehta & Co.", link("Inbox (" + n + ")", "go(2)"))}${n ? inbox() : client.imported ? "<p>No requests waiting. " + count(client) + " of " + client.items.length + " statement payments reconciled.</p>" : row("Import December statement", "Sample bank file", "statement()")}
 <div class="team">${link("Manage access", "manageAccess()")}${link("View as CA", "practiceGo('ca',index,0)")}</div></div>
 `
     : `<div class="card section"><h2>Accountant access</h2>${accessPanel()}<div class="team">${link("CA practice demo", "practiceGo('firm')")}</div></div>`
 }
<div class="card section">${heading("Recent activity", link("See all", "go(1)"))}${activity(5)}</div>`;
}
function clientMoney() {
  return (
    janLink(index) +
    `<div class="card">${heading(client.account, link(client.imported ? "Statement" : "Import statement", "statement()"))}<div class="big">${balance() < 0 ? "−" : ""}${cash(balance())}</div><small>Recorded balance · Manual entries are separate from the bank statement.</small></div><div class="card section">${heading("Transactions", link("Export CSV", "csv()"))}${activity()}</div>`
  );
}
function clientStatement() {
  if (client.imported)
    return openBox(
      "December statement",
      line("Opening", cash(client.opening)) +
        client.items
          .map((x, i) =>
            row(
              x.name,
              states[x.stage],
              "clientDetail(" +
                state.rows.findIndex((r) => r.payment === i) +
                ")",
              cash(x.amount),
            ),
          )
          .join("") +
        line("Closing", cash(client.closing)),
    );
  previewImport();
}
function clientDetail(i) {
  const r = state.rows[i],
    x = client.items[r.payment];
  const task = x && tasks().find((q) => q.payment === r.payment);
  openBox(
    esc(r.name),
    `<div class="big">${cash(r.value)}</div><p>${r.day} Dec · ${r.source} · ${cats[r.cat]}</p>
 ${x ? "<small>Mehta & Co. · " + states[x.stage] + "</small>" : ""}
 ${task ? btn(x.stage === 1 ? "Reply to CA" : "Review and sign", task.action) : x?.reply ? btn("Review reply", "thread(" + r.payment + ")", true) : ""}
 ${x && [5, 6].includes(x.stage) ? btn("View signed " + x.kind.toLowerCase(), "clientDocument(" + r.payment + ")") : ""}
 ${r.doc ? row(r.doc, "Linked file", "documentView(" + docs().findIndex((d) => d.id === i) + ")") : !client.closed ? btn("Attach receipt", "upload(" + i + ")", true) : ""}
 ${x ? correctionLink(index, r.payment) : client.closed ? "<p>December is closed.</p>" : `<form onsubmit="edit(event,${i})"><label>Name<input name="merchant" required maxlength="44" ${x ? "readonly" : ""} value="${esc(r.name)}"></label>${r.value > 0 ? categories(r.cat) : ""}<button class="btn">Save changes</button></form>`}`,
  );
}
function clientInsights() {
  const values = cats
    .slice(0, -1)
    .map((c, i) => [c, total((r) => r.cat === i), i])
    .filter((x) => x[1] > 0);
  return (
    chart() +
    '<div class="card section">' +
    heading("Spending by category", cash(spent())) +
    values
      .map(([c, v, i]) =>
        row(c, "View payments", "category(" + i + ")", cash(v), "Tag"),
      )
      .join("") +
    "</div>"
  );
}
function clientSettings() {
  return (
    '<div class="card">' +
    heading("Book access") +
    row(client.name, client.type, "chooseBook()") +
    accessPanel() +
    row("Switch workspace", "Explore the other demo roles", "chooseBook()") +
    row("Reset demo", "Discard all sample changes", "reset()") +
    "</div>"
  );
}
function clientNotes(book) {
  const extra = book.ledger.rows.filter((r) => r.payment == null);
  if (!extra.length) return "";
  return (
    '<div class="card"><h2>Client entries</h2><small>Outside this statement</small>' +
    extra
      .map((r) => line(esc(r.name), (r.value > 0 ? "−" : "+") + cash(r.value)))
      .join("") +
    "</div>"
  );
}
