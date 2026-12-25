// One simulated close period per book, shared with practice.js and team.js.
const jobs = [];
let queueFilter = "All";
const periodJobs = (i) => jobs.filter((job) => job.book === i && !job.archived);
const paymentFor = (j) => books[j.book].items[j.payment];
function eligible(j, k = j.owner) {
  return allowed(staff[k], j.book, j.kind, paymentFor(j));
}
function statusOf(j) {
  if (j.status === "Approved") return j.status;
  return eligible(j) ? j.status : "Reassign";
}
const partner = () => !member && ["work", "ca", "firm"].includes(view);
function jobRecord(book, payment, owner, title, kind, due) {
  const job = {
    id: jobs.length,
    book,
    payment,
    owner,
    title,
    kind,
    due,
    status: "Assigned",
    history: [],
  };
  jobs.push(job);
  job.history.push(
    "Partner assigned " + staff[owner].name + " · due " + due + " Dec",
  );
  return job;
}
function demoMonth() {
  importRows(books[0]);
  importRows(books[1]);
  const rent = books[0].items[0];
  Object.assign(rent, {
    reply: rent.answer,
    details: rent.answer,
    stage: 6,
    signed: [...rent.signers],
    version: 1,
  });
  rent.log.push(
    "Sample opening state · landlord signed and rent debit reconciled",
  );
  const j = jobRecord(0, 0, 0, "Verify rent evidence", "match", 24);
  j.note =
    "Checked receipt RR-018 against the December bank debit. Landlord signed revision 1. Difference ₹0.";
  j.status = "In review";
  j.history.push("Anjali Iyer submitted · " + j.note);
  const c = jobRecord(1, 0, 1, "Confirm supplier and purpose", "ask", 22);
  c.status = "In progress";
  c.history.push("Ravi Das started work");
  practiceGo("work");
}
function jobRow(j, staffMode = false) {
  const s = statusOf(j);
  return row(
    j.title,
    (staffMode ? books[j.book].name : staff[j.owner].name) +
      " · " +
      (j.due < 24 && s !== "Approved" ? "Overdue · " : "") +
      j.due +
      " Dec",
    (staffMode ? "myJob" : "inspectJob") + "(" + j.id + ")",
    '<span class="tag ' +
      (s === "Approved" ? "done" : "") +
      '">' +
      s +
      "</span>",
    "FileText",
  );
}
function workPage() {
  const visible = jobs.filter((j) => !j.archived && linked(books[j.book]));
  const cards = books
    .map((x, i) => {
      if (!linked(x)) return "";
      const tasks = periodJobs(i),
        approved = tasks.filter((j) => j.status === "Approved").length;
      const filtered = tasks.filter(
        (j) =>
          queueFilter === "All" ||
          (queueFilter === "Overdue"
            ? j.due < 24 && j.status !== "Approved"
            : statusOf(j) === queueFilter),
      );
      if (queueFilter !== "All" && !filtered.length) return "";
      return `<section class="card"><div class="line"><h2>${esc(x.name)}</h2>${tag(x.closed ? "Closed" : blockers(i).length ? "Open" : "Ready for approval", x.closed || !blockers(i).length)}</div>
 <small>${approved}/${tasks.length} tasks approved · ${count(x)}/${x.items.length} payments reconciled</small>${progress(x)}
 ${filtered.map((j) => jobRow(j)).join("") || "<p>No tasks assigned.</p>"}
 <div class="actions">${link("Open book", "practiceGo('ca'," + i + ",0)")}${x.closed ? tag("Approved by partner", true) : btn("Review close", "closeReview(" + i + ")", true)}</div></section>`;
    })
    .join("");
  return `<button class="link back" onclick="practiceGo('firm')">← Client overview</button>
 <div class="line heading"><div><div class="kicker">Mehta & Co. · 24 Dec 2026</div><h1>Monthly work</h1>${link("January 2027","janBoard()")}</div>${btn("+ Assign task", "assignJob()")}</div>
 <div class="tiles">${[
   ["Open tasks", visible.filter((j) => j.status !== "Approved").length],
   ["In review", visible.filter((j) => statusOf(j) === "In review").length],
   ["Books closed", books.filter((x) => linked(x) && x.closed).length],
 ]
   .map(
     ([k, v]) =>
       '<div class="card"><small>' + k + "</small><b>" + v + "</b></div>",
   )
   .join("")}</div>
 <div class="chips">${["All", "In review", "Changes requested", "Overdue", "Reassign", "Approved"].map((f) => `<button class="chip ${queueFilter === f ? "active" : ""}" onclick="queueFilter='${f}';practiceGo('work')">${f}</button>`).join("")}</div>${cards || "<p>No matching tasks.</p>"}`;
}
function assignJob(id = -1) {
  if (!partner()) return;
  const j = jobs[id];
  const opts = books
    .map((x, i) =>
      linked(x) && !x.closed
        ? `<option value="${i}" ${j?.book === i ? "selected" : ""}>${esc(x.name)}</option>`
        : "",
    )
    .join("");
  if (!opts)
    return popup("No open books", "<p>All connected books are closed.</p>");
  popup(
    j ? "Reassign task" : "Assign task",
    `<form id="assignment" onsubmit="saveJob(event,${id})">
 <label>Client<select name="book" onchange="fillPayments()" ${j ? "disabled" : ""}>${opts}</select></label>
 <label>Payment<select name="payment" onchange="fillOwners()" ${j ? "disabled" : ""}></select></label>
 <label>Work type<select name="kind" onchange="fillOwners()" ${j ? "disabled" : ""}><option value="ask">Client follow-up</option><option value="draft">Prepare document</option><option value="match">Verify reconciliation</option></select></label>
 <label>Assigned to<select name="owner" required></select></label><small>Only active teammates with the required book, role and payroll access appear.</small>
 <label>Instructions<input name="instructions" required maxlength="120" value="${esc(j?.title || "")}" placeholder="What should the teammate verify?"></label>
 <label>Due day · December 2026<input name="due" type="number" required min="1" max="31" value="${j?.due || 28}"></label><button class="btn">Save assignment</button></form>`,
  );
  const f = $("#assignment").elements;
  if (j) f.kind.value = j.kind;
  fillPayments(j?.payment || 0);
  if (j && eligible(j)) f.owner.value = j.owner;
}
function fillPayments(n = 0) {
  const f = $("#assignment").elements;
  f.payment.innerHTML = books[f.book.value].items
    .map((x, i) => `<option value="${i}">${x.name}</option>`)
    .join("");
  f.payment.value = n;
  fillOwners();
}
function fillOwners() {
  const f = $("#assignment").elements;
  const j = {
    book: +f.book.value,
    payment: +f.payment.value,
    kind: f.kind.value,
  };
  f.owner.innerHTML =
    staff
      .map((m, k) =>
        eligible(j, k)
          ? `<option value="${k}">${esc(m.name)} · ${m.role}</option>`
          : "",
      )
      .join("") ||
    '<option value="">Grant access in Team & access first</option>';
}
function saveJob(e, id) {
  e.preventDefault();
  const f = e.target.elements,
    j = jobs[id],
    owner = +f.owner.value,
    title = f.instructions.value.trim(),
    due = +f.due.value;
  if (
    !partner() ||
    !title ||
    !f.owner.value ||
    !eligible(
      { book: +f.book.value, payment: +f.payment.value, kind: f.kind.value },
      owner,
    )
  )
    return;
  if (j) {
    Object.assign(j, {
      owner,
      title,
      due,
      status: "Assigned",
      note: "",
      feedback: "",
    });
    j.history.push(
      "Reassigned to " + staff[owner].name + " · due " + due + " Dec",
    );
  } else
    jobRecord(+f.book.value, +f.payment.value, owner, title, f.kind.value, due);
  queueFilter = "All";
  practiceGo("work");
}
function evidence(j) {
  const x = paymentFor(j);
  const entry = entryAt(j.book, j.payment);
  return `<div class="preview"><small>${esc(books[j.book].name)} · ${x.day} Dec</small>${line(x.name, cash(x.amount))}<small>${books[j.book].imported ? states[x.stage] : "Statement not imported"}</small>
 ${entry ? line(cats[entry.cat], esc(entry.merchant || "Unidentified")) : ""}${x.reply ? "<p>Client · " + esc(x.reply) + "</p>" : ""}
 ${x.version ? "<p>" + x.ref + " · Rev " + x.version + " · " + esc(x.details) + "</p><small>Signed by " + esc(x.signed.join(", ") || "Nobody yet") + "</small>" : ""}</div>
 ${j.note ? "<p><b>Submission</b> · " + esc(j.note) + "</p>" : ""}
 ${j.feedback ? "<p><b>Partner feedback</b> · " + esc(j.feedback) + "</p>" : ""}`;
}
function inspectJob(id) {
  const j = jobs[id],
    s = statusOf(j);
  if (!partner() || j.archived) return;
  popup(
    esc(j.title),
    `<small>${esc(staff[j.owner].name)} · ${s} · ${j.due} Dec</small>${evidence(j)}
 ${s === "In review" ? `<form onsubmit="event.preventDefault();reviewJob(${id},false,this.elements.feedback.value)"><label>Review note<input name="feedback" required maxlength="200" placeholder="Required to return work"></label>${btn("Approve work", "reviewJob(" + id + ",true,this.form.elements.feedback.value)").replace("<button ", '<button type="button" ')}<button class="btn soft">Request changes</button></form>` : ""}
 ${s !== "Approved" ? btn("Reassign", "assignJob(" + id + ")", true) : ""}
 ${eligible(j) && s !== "Approved" ? btn("Preview as " + esc(staff[j.owner].name), "staffView(" + j.owner + ");myJob(" + id + ")", true) : ""}
 ${btn("Open payment", "practiceGo('ca'," + j.book + "," + j.payment + ")", true)}
 <details><summary>Task history</summary>${j.history.map((h) => "<p>" + esc(h) + "</p>").join("")}</details>`,
  );
}
function reviewJob(id, approve, text) {
  const j = jobs[id];
  if (
    !partner() ||
    (approve && prerequisite(j)) ||
    statusOf(j) !== "In review" ||
    (!approve && !text.trim())
  )
    return;
  j.feedback = text.trim();
  j.status = approve ? "Approved" : "Changes requested";
  j.history.push("Partner · " + j.status + " " + j.feedback);
  queueFilter = "All";
  practiceGo("work");
}
function staffTasks(k, i) {
  const list = jobs.filter(
    (j) =>
      !j.archived && j.owner === k && eligible(j) && (i < 0 || j.book === i),
  );
  return list.length
    ? '<section class="card section"><h2>My tasks</h2>' +
        list.map((j) => jobRow(j, true)).join("") +
        "</section>"
    : "";
}
function prerequisite(j) {
  const x = paymentFor(j);
  if (!books[j.book].imported) return "Import the statement before submitting.";
  if (j.kind === "ask" && x.stage === 0)
    return "Send the client a question before submitting.";
  if (j.kind === "draft" && (!x.version || x.stage === 7))
    return "Prepare the current document draft before submitting.";
  if (j.kind === "match" && x.stage !== 6)
    return "Reconcile the signed payment before submitting.";
  return "";
}
function myJob(id) {
  const j = jobs[id];
  if (member !== staff[j.owner] || !eligible(j)) return;
  const s = j.status;
  popup(
    esc(j.title),
    `<small>${s} · Due ${j.due} Dec</small>${evidence(j)}
 ${s === "Assigned" ? btn("Start work", "updateJob(" + id + ")") : ["In progress", "Changes requested"].includes(s) ? (prerequisite(j) ? "<p>" + prerequisite(j) + "</p>" : `<form onsubmit="event.preventDefault();updateJob(${id},this.elements.notes.value)"><label>Work completed<input name="notes" maxlength="220" required placeholder="Findings and evidence"></label><button class="btn">Submit for review</button></form>`) : ""}
 ${btn("Open assigned book", "staffView(" + j.owner + "," + j.book + ")", true)}`,
  );
}
function updateJob(id, text) {
  const j = jobs[id];
  if (member !== staff[j.owner] || !eligible(j) || view !== "staff") return;
  if (j.status === "Assigned") j.status = "In progress";
  else if (
    ["In progress", "Changes requested"].includes(j.status) &&
    !prerequisite(j) &&
    text?.trim()
  ) {
    j.note = text.trim();
    j.status = "In review";
  } else return;
  j.history.push(member.name + " · " + j.status + " " + (j.note || ""));
  staffView(j.owner, j.book);
  if (j.status === "In progress") myJob(id);
}
function blockers(i) {
  const x = books[i],
    out = [];
  if (!linked(x)) out.push("Firm access removed");
  if (!x.imported) out.push("Statement missing");
  for (const r of x.ledger.rows)
    if (r.issue || r.suggestion)
      out.push(r.name + " · " + (r.issue || "Correction awaiting review"));
  if (x.opening - bookTotal(x) !== x.closing) out.push("Statement difference");
  if (count(x) !== x.items.length)
    out.push("Payments still need reconciliation");
  for (const j of periodJobs(i))
    if (j.status !== "Approved") out.push(j.title + " · " + statusOf(j));
  return out;
}
function closeReview(i) {
  if (!partner()) return;
  const x = books[i],
    pending = blockers(i);
  popup(
    "December close",
    `<p>${esc(x.name)}</p>${line("Opening", cash(x.opening))}${line("Payments", cash(bookTotal(x)))}${line("Closing", cash(x.closing))}${line("Difference", cash(Math.abs(x.opening - bookTotal(x) - x.closing)))}${line("Approved tasks", periodJobs(i).filter((j) => j.status === "Approved").length + " / " + periodJobs(i).length)}
 ${pending.length ? "<p>Resolve before approval</p>" + pending.map((s) => "<small>" + esc(s) + "</small>").join("") + btn("Monthly work", "queueFilter='All';practiceGo('work')") : x.closed ? "Closed" : btn("Approve & close December", "approvePeriod(" + i + ")")}`,
  );
}
function approvePeriod(i) {
  if (!partner() || blockers(i).length || books[i].closed) return;
  books[i].closed = true;
  books[i].items.forEach((x) =>
    x.log.push("Managing partner approved December close"),
  );
  practiceGo("ca", i, 0);
}
