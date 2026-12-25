// January tasks share statement evidence with the client and partner.
let activeJanTask = null,
  janFilter = "All";
const janKinds = {
  exceptions: "Review exceptions",
  bank: "Reconcile bank",
  card: "Reconcile card",
};
const janTasks = (x) => x.january?.tasks || [];
const teamPending = (x) =>
  janTasks(x).filter((j) => j.status !== "Approved").length;
function janEligible(i, kind, k) {
  const m = staff[k];
  return (
    allowed(m, i) &&
    (m.role === "Accountant" ||
      (kind === "exceptions" && m.role === "Assistant"))
  );
}
function janTaskStatus(j) {
  return j.status === "Approved" || janEligible(j.i, j.kind, j.owner)
    ? j.status
    : "Reassign";
}
function janEvidence(j) {
  const x = books[j.i],
    m = x.january;
  return j.kind === "exceptions"
    ? m.files.length === 2 && !janExceptions(x).length
    : m.checked?.[j.kind] && statementCheck(j.i, j.kind).ok;
}
function reopenJanTasks(x, type) {
  for (const j of janTasks(x)) {
    if (type && j.kind !== type && j.kind !== "exceptions") continue;
    if (["Approved", "In review"].includes(j.status)) {
      j.status = "Changes requested";
      j.log.push("Statement reopened · Verify updated evidence");
    }
  }
}
function janBoard(filter = "All") {
  janFilter = filter;
  practiceGo("janWork", 0, 0);
}
function searchBoard(input) {
  let count = 0;
  for (const el of root.querySelectorAll("[data-account]")) {
    el.hidden = !el.dataset.account
      .toLowerCase()
      .includes(input.value.trim().toLowerCase());
    if (!el.hidden) count++;
  }
  input.nextElementSibling.textContent = count
    ? count + " clients"
    : "No matching clients";
}
function janBoardPage() {
  const clients = books.filter(linked),
    tasks = clients.flatMap(janTasks);
  const tiles = [
    ["Exceptions", clients.reduce((n, x) => n + janExceptions(x).length, 0)],
    [
      "Tasks in review",
      tasks.filter((j) => janTaskStatus(j) === "In review").length,
    ],
    [
      "Books closed",
      clients.filter((x) => x.january?.closed).length + " / " + clients.length,
    ],
  ];
  return (
    link("← Client overview", "practiceGo('firm')") +
    btn("Practice overview", "pilot.act('start')", true) +
    '<div class="line heading"><h1>Monthly work</h1>' +
    link("December 2026", "practiceGo('work')") +
    '</div><h2>January 2027</h2><div class="tiles">' +
    tiles
      .map(
        ([k, v]) =>
          '<div class="card"><small>' + k + "</small><b>" + v + "</b></div>",
      )
      .join("") +
    '</div><div class="chips">' +
    [
      "All",
      "Assigned",
      "In progress",
      "In review",
      "Changes requested",
      "Reassign",
      "Approved",
    ]
      .map(
        (f) =>
          '<button class="chip ' +
          (janFilter === f ? "active" : "") +
          '" onclick="janBoard(this.textContent)">' +
          f +
          "</button>",
      )
      .join("") +
    '</div><input type="search" aria-label="Find client" placeholder="Find client" oninput="searchBoard(this)"><small role="status"></small>' +
    (clients
      .map((x) => {
        const i = books.indexOf(x),
          m = x.january,
          list = janTasks(x),
          shown = list.filter(
            (j) => janFilter === "All" || janTaskStatus(j) === janFilter,
          );
        if (!shown.length && janFilter !== "All") return "";
        return (
          '<section data-account="' +
          esc(x.name) +
          '" class="card section"><div class="line"><h2>' +
          esc(x.name) +
          "</h2>" +
          tag(m ? janStatus(x) : "Import needed", m?.closed) +
          "</div><p>" +
          janExceptions(x).length +
          " exceptions · " +
          (list.length - teamPending(x)) +
          "/" +
          list.length +
          " tasks approved</p>" +
          ["bank", "card"]
            .map((type) =>
              line(
                type === "bank" ? "Bank" : "Credit card",
                m?.checked?.[type]
                  ? "Reconciled"
                  : m?.files.includes(type)
                    ? janExceptions(x).filter((r) => r.type === type).length +
                      " exceptions · Pending"
                    : "Missing statement",
              ),
            )
            .join("") +
          shown
            .map((j) =>
              row(
                j.title,
                staff[j.owner].name + " · Due " + j.due + " Jan",
                "inspectJan(" + i + "," + list.indexOf(j) + ")",
                tag(janTaskStatus(j), j.status === "Approved"),
              ),
            )
            .join("") +
          pilot.entry(x) +
          '<div class="actions">' +
          (!m?.closed && list.length < 3
            ? btn("+ Assign task", "assignJan(" + i + ")", true)
            : "") +
          btn(
            m?.submitted && !teamPending(x)
              ? "Review close"
              : "Open January book",
            "practiceGo('january'," + i + ",0)",
          ) +
          "</div></section>"
        );
      })
      .join("") || "<p>No matching tasks.</p>")
  );
}
function assignJan(i, n = -1, kind) {
  if (view !== "janWork" || !linked(books[i]) || books[i].january?.closed)
    return;
  const list = janTasks(books[i]),
    j = list[n];
  if (j?.status === "Approved") return;
  const kinds = Object.keys(janKinds).filter((k) =>
    j ? k === j.kind : !list.some((t) => t.kind === k),
  );
  kind ??= kinds[0];
  const owners = staff
    .map((m, k) =>
      janEligible(i, kind, k)
        ? '<option value="' + k + '">' + esc(m.name) + "</option>"
        : "",
    )
    .join("");
  openBox(
    esc(books[i].name) + " · January",
    '<form onsubmit="event.preventDefault();saveJanTask(this,' +
      i +
      "," +
      n +
      ')"><label>Task<select name="kind" onchange="assignJan(' +
      i +
      "," +
      n +
      ',this.value)">' +
      kinds
        .map(
          (k) =>
            '<option value="' +
            k +
            '" ' +
            (kind === k ? "selected" : "") +
            ">" +
            janKinds[k] +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      (owners
        ? '<label>Assigned to<select name="owner">' +
          owners +
          '</select></label><label>Due in January<input name="due" type="number" min="1" max="31" required value="' +
          (j?.due || 28) +
          '"></label><button class="btn">Assign task</button>'
        : "<p>Grant an active accountant access to this client first.</p>" +
          link("Team & access", "teamHome()")) +
      "</form>",
  );
}
function saveJanTask(form, i, n) {
  const f = form.elements,
    owner = +f.owner.value,
    kind = f.kind.value,
    due = +f.due.value;
  if (
    view !== "janWork" ||
    !janEligible(i, kind, owner) ||
    books[i].january?.closed
  )
    return;
  const list = (setupJan(i).tasks ??= []),
    prior = list[n];
  if (
    prior?.status === "Approved" ||
    list.some((j) => j !== prior && j.kind === kind)
  )
    return;
  const j = prior || { i, kind, title: janKinds[kind], log: [] };
  Object.assign(j, { owner, due, status: "Assigned" });
  j.log.push("Assigned to " + staff[owner].name + " · Due " + due + " Jan");
  if (!prior) list.push(j);
  janBoard();
}
function janTaskRows(j, edit) {
  return books[j.i].january.rows
    .filter((r) => j.kind === "exceptions" || r.type === j.kind)
    .map((r) =>
      row(
        r.merchant || r.description,
        r.description +
          " · " +
          r.day +
          " Jan · " +
          r.type +
          " · " +
          (r.review ? "Needs review" : janCategory(r)) +
          " · " +
          r.reason,
        edit ? "reviewJan(" + j.i + ",'" + r.id + "')" : "",
        (r.direction === "credit" ? "+" : "−") + cash(r.amount),
      ),
    )
    .join("");
}
const janLog = (j) => j.log.map((s) => "<p>" + esc(s) + "</p>").join("");
function inspectJan(i, n) {
  const j = janTasks(books[i])[n],
    args = i + "," + n;
  if (view !== "janWork" || !linked(books[i])) return;
  openBox(
    esc(books[i].name) + " · " + j.title,
    janLog(j) +
      books[i].january.files
        .filter((t) => j.kind === "exceptions" || j.kind === t)
        .map((t) => {
          const c = statementCheck(i, t);
          return (
            line(
              t === "bank" ? "Bank balance" : "Card due",
              cash(c.opening) + " → " + cash(c.closing),
            ) + line(c.matches + "/4 matched", c.pending + " exceptions")
          );
        })
        .join("") +
      janTaskRows(j, false) +
      (janTaskStatus(j) === "In review" && janEvidence(j)
        ? btn("Approve task", "decideJanTask(" + args + ")") +
          '<form onsubmit="event.preventDefault();decideJanTask(' +
          args +
          ',this.elements.note.value.trim())"><label>Feedback<input name="note" required maxlength="200"></label><button class="btn soft">Return to teammate</button></form>'
        : "") +
      (j.status !== "Approved"
        ? btn("Reassign", "assignJan(" + args + ")", true)
        : "") +
      (janCanWork(j)
        ? btn(
            "Work as " + esc(staff[j.owner].name),
            "startJanTask(" + args + ")",
          )
        : ""),
  );
}
function decideJanTask(i, n, note) {
  const j = janTasks(books[i])[n];
  if (
    view !== "janWork" ||
    janTaskStatus(j) !== "In review" ||
    !janEvidence(j) ||
    note === ""
  )
    return;
  j.status = note ? "Changes requested" : "Approved";
  j.log.push(note ? "Partner · " + note : "Partner approved");
  janBoard();
}
function janCanWork(j) {
  return (
    j &&
    janEligible(j.i, j.kind, j.owner) &&
    !books[j.i].january.closed &&
    ["Assigned", "In progress", "Changes requested"].includes(j.status)
  );
}
function janStaffAccess(i, type, classification = false) {
  const j = activeJanTask;
  return (
    view === "janStaff" &&
    j?.i === i &&
    member === staff[j.owner] &&
    janCanWork(j) &&
    (j.kind === type || (classification && j.kind === "exceptions"))
  );
}
function startJanTask(i, n) {
  const j = janTasks(books[i])[n];
  if (
    !janCanWork(j) ||
    !(
      view === "janWork" ||
      (view === "staff" && member === staff[j.owner]) ||
      (view === "janStaff" && activeJanTask === j)
    )
  )
    return;
  modal.close();
  activeJanTask = j;
  index = i;
  b = books[i];
  member = staff[j.owner];
  view = "janStaff";
  j.status = "In progress";
  const m = b.january,
    type = j.kind;
  root.innerHTML =
    '<div class="line">' +
    link("My tasks", "staffView(" + j.owner + ")") +
    link("Partner review", "janBoard()") +
    "</div><p>January · " +
    esc(member.name) +
    " · " +
    esc(b.name) +
    "</p><h1>" +
    j.title +
    '</h1><section class="card">' +
    janLog(j) +
    janTaskRows(j, true) +
    (type === "exceptions"
      ? m.files.length < 2
        ? "<p>Waiting for both statements.</p>"
        : ""
      : m.files.includes(type)
        ? reconcileButton(type)
        : btn("Import " + type, "previewJan(" + i + ",'" + type + "')")) +
    (janEvidence(j)
      ? '<form onsubmit="event.preventDefault();submitJanTask(this.elements.note.value.trim())"><label>Work summary<input name="note" maxlength="200" required></label><button class="btn">Submit for review</button></form>'
      : "<p>Complete the checks above before submitting.</p>") +
    "</section>";
  scrollTo(0, 0);
}
function submitJanTask(note) {
  const j = activeJanTask;
  if (!note || !janStaffAccess(index, j.kind) || !janEvidence(j)) return;
  j.status = "In review";
  j.log.push(member.name + " · " + note);
  staffView(j.owner);
}
function janStaffList(k, i) {
  const rows = books
    .flatMap((x, a) =>
      janTasks(x).map((j, n) =>
        j.owner === k && (i < 0 || a === i) && janEligible(a, j.kind, k)
          ? row(
              j.title,
              x.name + " · " + j.status,
              janCanWork(j)
                ? "startJanTask(" + a + "," + n + ")"
                : "janTaskHistory(" + a + "," + n + ")",
              "",
              "FileText",
            )
          : "",
      ),
    )
    .join("");
  return rows
    ? '<section class="card"><h2>January tasks</h2>' +
        rows +
        link("January partner board", "janBoard()") +
        "</section>"
    : "";
}

function janTaskHistory(i, n) {
  const j = janTasks(books[i])[n];
  if (
    view === "staff" &&
    member === staff[j.owner] &&
    janEligible(i, j.kind, j.owner)
  )
    openBox(j.title, janLog(j));
}
