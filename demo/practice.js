const root = document.querySelector("#app"),
  dialog = document.querySelector("dialog");
const books = [
  {
    name: "Priya Rao",
    type: "Individual · Founder",
    account: "Savings •• 0182",
    opening: 92000,
    closing: 57000,
    items: [
      {
        name: "December rent",
        day: 5,
        amount: 35000,
        kind: "Rent receipt",
        ref: "RR-018",
        party: "Maya Shah",
        label: "Landlord",
        signers: ["Maya Shah"],
        question: "Please confirm the rental address and rent period.",
        answer: "14 Lake Road, Bengaluru · December 2026",
      },
    ],
  },
  {
    name: "Cedar Labs",
    type: "Business · Private limited",
    account: "Current •• 7041",
    opening: 240000,
    closing: 157000,
    items: [
      {
        name: "Studio services",
        day: 12,
        amount: 18000,
        kind: "Payment voucher",
        ref: "PV-042",
        party: "Dev Kumar",
        label: "Payee",
        signers: ["Priya Rao", "Dev Kumar"],
        question: "What was this payment for? Confirm the supplier.",
        answer: "Dev Kumar · Product photography, December 2026",
      },
      {
        name: "Monthly payroll",
        day: 21,
        amount: 65000,
        kind: "Payslip",
        ref: "PS-009",
        party: "Neha Das",
        label: "Employee",
        signers: ["Priya Rao"],
        question: "Please confirm the payroll figures for Neha Das.",
        answer: "December 2026 · Approved payroll register",
        pay: true,
      },
    ],
  },
];
for (const b of books)
  for (const t of b.items)
    Object.assign(t, {
      log: [],
      signed: [],
      version: 0,
      stage: 0,
      channel: "Email",
    });
let index = 0,
  item = 0,
  view = "firm",
  b,
  t;
const states = [
  "Check details",
  "Client reply due",
  "Ready to draft",
  "Draft",
  "Awaiting signature",
  "Signed",
  "Reconciled",
  "Correction requested",
];
const button = (name, fn, soft = false) =>
  `<button class="btn ${soft ? "soft" : ""}" onclick="${esc(fn)}">${name}</button>`;
const line = (key, v) =>
  `<div class="line"><small>${key}</small><b>${v}</b></div>`;
const tag = (s, ok = false) =>
  `<span class="tag ${ok ? "done" : ""}">${s}</span>`;
const count = (x) => x.items.filter((i) => i.stage === 6).length;
const bookTotal = (x) => x.items.reduce((sum, i) => sum + i.amount, 0);
const progress = (x) =>
  `<progress aria-label="Reconciled" value="${count(x)}" max="${x.items.length}"></progress>`;
function practiceGo(v, i = index, j = item) {
  dialog.close();
  modal.replaceChildren();
  member = null;
  if (
    v !== "janWork" &&
    v !== "work" &&
    v !== "team" &&
    v !== "firm" &&
    v !== "client" &&
    !linked(books[i])
  )
    v = "firm";
  index = i;
  item = j;
  if (v === "ca" || v === "january") books[i].janActive = v === "january";
  view = v;
  b = books[index];
  t = b.items[item];
  if (v === "client") return openBook(i, 2);
  leavePersonal();
  client = null;
  root.className = "practice";
  renderPractice();
  scrollTo(0, 0);
}
function change(stage, event, v = "ca") {
  t.stage = stage;
  t.log.push(event);
  practiceGo(v);
}
function popup(name, body) {
  dialog.innerHTML = `<div class="line"><h2 id="title">${name}</h2><button class="close" aria-label="Close" onclick="dialog.close()">${icons.X}</button></div>${body}`;
  dialog.showModal();
}
function renderPractice() {
  b = books[index];
  t = b.items[item];
  const mobile = document.body.className === "mobile";
  root.innerHTML = `<div class="barline"><button class="brand" onclick="practiceGo('firm')">${suvaraLogo}</button>${switcher()}</div>
 <div class="line demo"><span>Practice demo · No messages sent</span>${button("Reset demo", "reset()", true)}</div>
 ${["ca", "january"].includes(view) ? monthPicker() : ""}${{ janWork: janBoardPage, january: janPage, work: workPage, team: teamPage, firm, ca: workspace, client: workspace, invite, sign, complete }[view]()}
 <p class="note">Fictional records · Each tab resets on reload · <button class="link" onclick="personal()">Personal automation demo</button></p>`;
}
function reset() {
  popup(
    "Reset this practice?",
    "<p>All sample changes in this tab will be lost.</p>" +
      button("Reset now", "location.reload()"),
  );
}
function firm() {
  const active = books.filter(linked);
  const all = active.flatMap((x) => x.items);
  return `<div class="heading"><div class="kicker">Mehta & Co. · December 2026</div><div class="line"><h1>Client overview</h1><div class="actions">${button("Practice overview", "pilot.act('start')", true)}${button("January work", "janBoard()", true)}${button("Monthly work", "queueFilter='All';practiceGo('work')", true)}${button("Team & access", "teamHome()", true)}${button("Invite client", "inviteForm(true)")}</div></div></div>
 <div class="tiles">${[
   ["Open books", active.filter((x) => !x.closed).length],
   ["Waiting on clients", all.filter((x) => x.stage === 1).length],
   [
     "Signatures due",
     all
       .filter((x) => x.stage === 4)
       .reduce((s, x) => s + x.signers.length - x.signed.length, 0),
   ],
 ]
   .map(([k, v]) => `<div class="card"><small>${k}</small><b>${v}</b></div>`)
   .join("")}</div>
 ${pendingList()}${janQueue()}<div class="card"><h2>December close</h2><p>Choose a client to review their statement and collect supporting documents.</p>${books.map((x, i) => (!linked(x) ? "" : `<button class="row" onclick="practiceGo('ca',${i},0)"><span class="tile">${icons[!personalBook(x) ? "Briefcase" : "Home"]}</span><span class="grow"><b>${x.name}</b><small>${x.type}</small>${progress(x)}<small>${count(x)} of ${x.items.length} reconciled</small></span>${tag(x.closed ? "Closed" : x.imported ? "In review" : "Import needed", x.closed)}${icons.ChevronRight}</button>`)).join("")}</div>
 <div class="card"><h2>Who does what?</h2><p>Try Priya’s rent receipt first. Switch to her view to answer the CA, then open the landlord’s invitation. For Cedar Labs, prepare a voucher with two signers and issue a payslip.</p></div>`;
}
function workspace() {
  const ca = view === "ca";
  return `${ca ? '<button class="link back" onclick="practiceGo(\'firm\')">← All clients</button>' : ""}<div class="heading"><div class="kicker">${ca ? "CA workspace" : "Client portal"} · December 2026</div><div class="line"><h1>${b.name}</h1>${tag(b.closed ? "Closed" : b.type, b.closed)}</div></div>
 ${index === 2 ? btn("February book", "solo.open(true)") : ""}${janLink(index)}<div class="layout"><div>${clientNotes(b)}<div class="card"><h2>${b.account}</h2>${b.imported ? `${line("Opening", cash(b.opening))}${line("Payments", cash(bookTotal(b)))}${line("Closing", cash(b.closing))}${progress(b)}<small>${count(b)} of ${b.items.length} reconciled</small>` : "<p>No December file yet. Import a sample bank statement.</p>" + button("Import statement", "previewImport()")}</div>
 ${b.imported ? `<div class="card"><h2>Payments</h2>${b.items.map((x, i) => `<button class="row ${item === i ? "selected" : ""}" onclick="practiceGo('${view}',index,${i})"><span class="grow"><b>${x.name}</b><small>${states[x.stage]}</small></span><b>${cash(x.amount)}</b>${icons.ChevronRight}</button>`).join("")}</div>` : ""}
 </div><div class="card" id="work">${b.imported ? work(ca) : "<h2>Your next step</h2><p>Start with a statement. Each debit becomes one payment. Documents and signatures attach to that payment without changing the balance.</p>"}</div></div>`;
}
function previewImport() {
  popup(
    "December statement",
    `<p>${b.name} · ${b.account}</p>${b.items.map((x) => line(x.day + " Dec · " + x.name, cash(x.amount))).join("")}${line("Closing balance", cash(b.closing))}${button("Confirm import", "importRows(b);if(view==='client')go(0);else practiceGo(view)")}`,
  );
}
function ask(e) {
  e.preventDefault();
  const question = e.target.elements.question.value.trim();
  if (!question) return;
  t.question = question;
  change(1, "CA asked · " + question);
}
function work(ca) {
  const entry = b.ledger.rows.find((r) => r.payment === item);
  const reply = t.reply
    ? `<div class="preview"><small>Client response</small>${esc(t.reply)}${t.support ? "<small>Attachment · " + esc(t.support) + "</small>" : ""}</div>`
    : "";
  let body = "";
  if (t.stage === 0)
    body = ca
      ? `<form onsubmit="ask(event)"><label>Question for the client<input name="question" maxlength="180" required value="${esc(t.question)}"></label><button class="btn">Ask client</button></form>`
      : "<p>Your accountant is reviewing this payment.</p>";
  if (t.stage === 1)
    body = ca
      ? "<p>" +
        esc(t.question) +
        "</p><small>Sent to " +
        b.name +
        " · Awaiting reply</small>"
      : `<p>${esc(t.question)}</p>${t.pay ? payroll() : ""}<form onsubmit="reply(event)"><label>Your reply<input required name="answer" maxlength="140" value="${esc(t.answer)}"></label><button class="btn">Send reply</button></form>`;
  if ([2, 7].includes(t.stage))
    body = ca
      ? `<form onsubmit="draft(event)"><label>Document details<input required name="details" maxlength="160" value="${esc(t.details || t.reply)}"></label>${t.pay ? payroll() : ""}<button class="btn">Generate ${t.kind.toLowerCase()}</button></form>`
      : "<p>Your accountant can now prepare the document.</p>";
  if (t.stage === 7)
    body = "<p>Correction requested · " + esc(t.reason) + "</p>" + body;
  if (t.version && t.stage !== 7) body += sheet();
  if (t.stage === 3 && !ca)
    body +=
      "<p>Draft for review. Your accountant will send the signature request.</p>";
  if (t.stage === 3 && ca)
    body += `<p>Required signatures · ${t.signers.join(" → ")}</p><label>Invitation channel<select onchange="t.channel=this.value"><option>Email</option><option>WhatsApp</option></select></label>${button("Preview invitation", "previewInvite()")}`;
  if (t.stage === 4)
    body += `<p>Waiting for ${signer()} via ${t.channel}.</p>${ca || signer() === "Priya Rao" ? button("Open " + t.channel + " as " + signer(), "practiceGo('invite')") : ""}`;
  if (t.stage >= 5 && t.stage <= 6) {
    body += button("Print signed copy", "printDoc()", true);
    if (ca && t.stage === 5)
      body += `<p>${t.ref} · ${cash(t.amount)} matches the debit on ${t.day} Dec. Difference ₹0.</p>${button("Compare and reconcile", "compare()")}`;
    if (t.stage === 6) body += closePanel(ca);
  }
  return `<div class="line"><h2>${t.kind}</h2>${tag(states[t.stage], t.stage === 6)}</div><small>${t.day} Dec · ${t.name} · ${cash(t.amount)}</small>${entry ? `<small>Client category · ${cats[entry.cat]}${entry.doc && !t.support ? " · " + esc(entry.doc) : ""}</small>` : ""}${correctionLink(index, item)}${reply}${body}<div class="actions">${button(ca ? "Open client Inbox" : "Return to CA", ca ? "practiceGo('client')" : "practiceGo('ca')", true)}</div>${t.log.length ? '<details><summary>Activity history</summary><ol class="history">' + t.log.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol></details>" : ""}`;
}
function reply(e) {
  e.preventDefault();
  const value = e.target.elements.answer.value.trim();
  if (!value) return;
  t.reply = value;
  t.stage = 2;
  t.log.push("Client confirmed details");
  go(2);
  notify("Reply sent to Mehta & Co.");
}
function draft(e) {
  e.preventDefault();
  const d = e.target.elements.details.value.trim();
  if (!d) return;
  t.details = d;
  t.version++;
  t.signed = [];
  t.channel = "Email";
  change(3, "Draft generated · revision " + t.version);
}
function payroll() {
  return (
    line("Gross pay", "₹72,000") +
    line("Deductions", "₹7,000") +
    line("Net pay", "₹65,000")
  );
}
function sheet() {
  return `<section class="sheet"><div class="kicker">${t.ref} · Rev ${t.version} · ${t.stage === 3 ? "Draft" : t.stage === 4 ? "For signature" : "Signed"}</div><h2>${t.kind}</h2>${line("Date", t.day + " Dec 2026")}${line(!personalBook(b) ? "Issued by" : "Tenant", b.name)}${line(t.label, t.party)}<p>${esc(t.details)}</p>${t.pay ? payroll() : line("Paid by bank transfer", cash(t.amount))}${personalBook(b) ? "<p>I acknowledge receipt of the rent shown above.</p>" : ""}${t.signed.map((name) => '<div class="signature">' + name + "</div><small>Simulated signature · Revision " + t.version + "</small>").join("")}</section>`;
}
const signer = () => t.signers[t.signed.length];
const contact = () =>
  t.channel === "Email"
    ? signer().split(" ")[0].toLowerCase() + "@example.invalid"
    : "+91 •••••• 4" + (100 + item * 10 + t.signed.length);
function previewInvite() {
  popup(
    "Review request",
    `<p>${signer()} · ${contact()}</p><p>Please review and sign ${t.ref} revision ${t.version}. This private link is for you only.</p><small>Simulated ${t.channel}. No actual delivery.</small>${button("Send via " + t.channel, 'change(4,"Invitation for "+signer()+" via "+t.channel+" · rev "+t.version)')}`,
  );
}
function invite() {
  return `<div class="narrow card"><div class="kicker">${t.channel} · Simulated inbox</div><h1>${signer()}</h1><p>${contact()}</p><div class="${t.channel === "Email" ? "mail" : "chat"}"><div class="bubble"><b>${t.channel === "Email" ? "From " + suvaraWordmark + " · Signature requested" : suvaraWordmark}</b><p>${b.name} requests your signature on ${t.ref}, revision ${t.version}.</p>${button("Review document", "practiceGo('sign')")}</div></div></div>`;
}
function sign() {
  return `<div class="narrow card"><div class="kicker">Private review · Simulated identity</div><h1>${signer()}</h1><p>${personalBook(b) ? "Confirm rent received" : t.pay ? "Authorize this payslip" : t.signed.length ? "Confirm payment received" : "Approve this voucher"}</p>${sheet()}<form onsubmit="signed(event)"><label class="check"><input type="checkbox" required>I have reviewed this version and agree to sign as ${signer()}.</label><button class="btn">Sign document</button></form><div class="actions">${button("Request correction", "correction()", true)}</div><small>Demo signature only. No identity check or legal signing service.</small></div>`;
}
function correction() {
  popup(
    "Request correction",
    `<form onsubmit="correct(event)"><label>What needs changing?<input required name="note" maxlength="130" value="Please include the payment reference"></label><button class="btn">Send correction</button></form>`,
  );
}
function correct(e) {
  e.preventDefault();
  t.reason = e.target.elements.note.value;
  t.log.push(
    signer() +
      " requested correction · rev " +
      t.version +
      " retired with its signatures",
  );
  t.signed = [];
  change(7, "Invitation cancelled", "complete");
}
function signed(e) {
  e.preventDefault();
  if (t.stage !== 4) return;
  t.signed.push(signer());
  t.log.push(t.signed.at(-1) + " signed revision " + t.version);
  if (t.signed.length === t.signers.length)
    change(
      5,
      t.pay
        ? "Payslip issued privately to Neha Das"
        : "Signed copy attached to payment",
      "complete",
    );
  else
    change(
      4,
      "Next invitation via " + t.channel + " to " + signer(),
      "complete",
    );
}
function complete() {
  return `<div class="narrow card"><span class="tile green">${icons.Check}</span><h2>${t.stage === 7 ? "Correction sent" : "Signature recorded"}</h2><p>${t.stage === 4 ? "The next signer has a separate invitation." : t.stage === 7 ? "A revised copy will require new signatures." : "The completed document is attached to the payment."}</p><div class="actions">${t.stage === 4 ? button("Open invitation for " + signer(), "practiceGo('invite')") : ""}${button("Return to CA", "practiceGo('ca')", true)}</div></div>`;
}
function compare() {
  const x = b.items.find((i) => i.ref === t.ref);
  if (
    view !== "ca" ||
    b.closed ||
    t.stage !== 5 ||
    t.signed.length !== t.signers.length
  )
    return;
  popup(
    "Match payment",
    `<div class="preview"><small>Statement · ${b.account}</small>${line(x.day + " Dec · " + x.name, cash(x.amount))}</div><div class="preview"><small>${t.kind} · ${t.ref} · Rev ${t.version}</small>${line(t.party, cash(t.amount))}<small>Signed by ${t.signed.join(" and ")}</small></div>${line("Difference", cash(Math.abs(x.amount - t.amount)))}<p>Link this proof to the existing debit. The balance will stay at ${cash(b.closing)}.</p>${button("Reconcile payment", 'change(6,"CA matched signed document to statement debit")')}`,
  );
}
function closePanel(ca) {
  const outstanding = b.items.findIndex((x) => x.stage !== 6);
  if (outstanding >= 0)
    return (
      "<p>Payment reconciled.</p>" +
      button("Next payment", "practiceGo(view,index," + outstanding + ")")
    );
  if (b.closed)
    return (
      '<p class="positive">December closed · All payments reconciled</p>' +
      button("Export CSV", "exportBook()")
    );
  if (!ca) return "<p>Ready for your accountant to close.</p>";
  return (
    "<p>All supporting documents are signed.</p>" +
    button("Review monthly close", "reviewClose()")
  );
}
function reviewClose() {
  closeReview(index);
}
function exportBook() {
  const a = document.createElement("a");
  a.href =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      [
        "Client,Date,Payment,INR,Document,Revision,Signers,Status,Merchant,Category,Note",
        ...b.items.map((x, j) =>
          [
            b.name,
            "2026-12-" + String(x.day).padStart(2, "0"),
            x.name,
            x.amount,
            x.ref,
            x.version,
            x.signed.join(" / "),
            "Reconciled",
            csvText(entryAt(index, j).merchant),
            cats[entryAt(index, j).cat],
            csvText(entryAt(index, j).note),
          ].join(","),
        ),
      ].join("\r\n"),
    );
  a.download = b.name + " December 2026.csv";
  a.click();
}
function printDoc() {
  const node = document.createElement("div");
  node.id = "printCopy";
  node.innerHTML =
    sheet() + "<small>Synthetic sample · Simulated signatures only</small>";
  document.body.append(node);
  window.print();
  node.remove();
}
