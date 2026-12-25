// Demo policy. The real service must authorize every book operation server-side.
const roles = {
  Viewer: "Read assigned payments and their document status.",
  Assistant: "Review payments, ask clients questions and read their replies.",
  Accountant:
    "Import statements, ask questions, prepare drafts and reconcile signed payments.",
};
const staff = [
  {
    name: "Anjali Iyer",
    email: "anjali@example.invalid",
    role: "Accountant",
    status: "Active",
    grants: new Map([[0, false]]),
  },
  {
    name: "Ravi Das",
    email: "ravi@example.invalid",
    role: "Assistant",
    status: "Active",
    grants: new Map([[1, false]]),
  },
];
const accessLog = [];
let member = null;
function allowed(m, i, action = "read", x) {
  const book = books[i];
  if (!m || m.status !== "Active" || !book || !linked(book) || !m.grants.has(i))
    return false;
  if (x && (!book.items.includes(x) || (x.pay && !m.grants.get(i))))
    return false;
  if (action === "read") return true;
  if (book.closed) return false;
  if (action === "ask") return m.role !== "Viewer";
  return (
    m.role === "Accountant" && ["import", "draft", "match"].includes(action)
  );
}
function assignmentSummary(m) {
  return (
    [...m.grants]
      .filter(([i]) => linked(books[i]))
      .map(([i, pay]) => books[i].name + (pay ? " + payroll" : ""))
      .join(", ") || "No clients assigned"
  );
}
function teamPage() {
  const roster = staff
    .map((m, k) =>
      row(
        m.name,
        m.role + " · " + assignmentSummary(m),
        "memberPage(" + k + ")",
        tag(m.status, m.status === "Active"),
        "Briefcase",
      ),
    )
    .join("");
  return `<button class="link back" onclick="practiceGo('firm')">← Client overview</button>
 <div class="line heading"><h1>Team & access</h1>${btn(I("Plus") + " Invite teammate", "memberForm()")}</div>
 <section class="card"><h2>Mehta & Co.</h2><p>You’re viewing the practice as managing partner. Select a teammate to assign clients or preview their access.</p>${roster}</section>
 <section class="card"><h2>Role permissions</h2>${Object.entries(roles)
   .map(([name, text]) => "<p><b>" + name + "</b> · " + text + "</p>")
   .join(
     "",
   )}<p>Payroll requires a separate grant on each business book. Only the partner manages access, sends signature requests, closes periods and exports books.</p></section>
 <section class="card"><h2>Access history</h2>${accessLog.map((x) => '<p class="rule">' + esc(x) + "</p>").join("") || "<p>Changes made during this session appear here.</p>"}</section>`;
}
function teamHome() {
  member = null;
  practiceGo("team");
}
function auditTeam(m, event) {
  accessLog.unshift(m.name + " · " + event);
}
function memberForm(k = -1) {
  const m = staff[k],
    fresh = !m;
  const options = Object.keys(roles)
    .map(
      (key) =>
        `<option ${key === (m?.role || "Assistant") ? "selected" : ""}>${key}</option>`,
    )
    .join("");
  const assignments = books
    .map((x, i) =>
      !linked(x)
        ? ""
        : `<div class="rule"><label class="check"><input type="checkbox" name="book${i}" ${m?.grants.has(i) ? "checked" : ""} onchange="togglePayroll(this,${i})">${esc(x.name)}</label>
 ${personalBook(x) ? "" : `<label class="check"><input name="pay${i}" type="checkbox" ${m?.grants.get(i) ? "checked" : ""} ${m?.grants.has(i) ? "" : "disabled"}>Include payroll for ${esc(x.name)}</label>`}</div>`,
    )
    .join("");
  popup(
    fresh ? "Invite teammate" : "Edit assignments",
    `<form onsubmit="saveMember(event,${k})">${fresh ? '<label>Full name<input required maxlength="48" name="person" value="Neel Shah"></label><label>Work email<input required maxlength="90" name="email" type="email" value="neel@example.invalid"></label>' : "<b>" + esc(m.name) + "</b>"}
 <label>Role<select name="role" onchange="document.getElementById('summary').textContent=roles[this.value]">${options}</select></label><small id="summary">${roles[m?.role || "Assistant"]}</small>
 <h3 class="section">Client assignments</h3><small>Unchecked books stay private. Select none to grant no access.</small>${assignments}
 <button class="btn">${fresh ? "Send email invitation" : "Save access"}</button><small>Simulation only · Use fictional details.</small></form>`,
  );
}
function togglePayroll(box, i) {
  const input = box.form.elements["pay" + i];
  if (input) {
    input.disabled = !box.checked;
    if (!box.checked) input.checked = false;
  }
}
function saveMember(e, k) {
  e.preventDefault();
  const f = e.target.elements;
  let m = staff[k];
  if (!m) {
    const email = f.email.value.trim().toLowerCase(),
      name = f.person.value.trim();
    if (
      !name ||
      staff.some(
        (y) =>
          y.email === email &&
          !["Removed", "Cancelled", "Declined"].includes(y.status),
      )
    ) {
      const input = name ? f.email : f.person;
      input.setCustomValidity(
        name ? "This address is already on the team." : "Enter a name.",
      );
      input.oninput = () => input.setCustomValidity("");
      input.reportValidity();
      return;
    }
    m = { email, name, status: "Pending", grants: new Map() };
    k = staff.push(m) - 1;
  }
  if (!["Active", "Pending"].includes(m.status)) return;
  m.role = f.role.value;
  m.grants.clear();
  books.forEach((x, i) => {
    if (linked(x) && f["book" + i]?.checked)
      m.grants.set(i, !!f["pay" + i]?.checked);
  });
  auditTeam(
    m,
    (m.status === "Pending" ? "Invited" : "Access updated") +
      " · " +
      m.role +
      " · " +
      assignmentSummary(m),
  );
  teamHome();
  memberPage(k);
}
function memberPage(k) {
  const m = staff[k];
  const active = m.status === "Active",
    pending = m.status === "Pending";
  popup(
    esc(m.name),
    `<small>${esc(m.email)}</small><p>${tag(m.status, active)} · ${m.role}</p><p>${roles[m.role]}</p><div class="preview"><b>Assigned books</b><p>${esc(assignmentSummary(m))}</p></div>
 ${pending ? "<small>No access until the invitation is accepted.</small>" + btn("Open invitation as teammate", "teamInvite(" + k + ")") : active ? btn("Preview teammate view", "staffView(" + k + ")") : ""}
 ${active || pending ? btn("Edit assignments", "memberForm(" + k + ")", true) + btn(active ? "Remove teammate" : "Cancel invitation", "confirmRemoval(" + k + ")", true) : ""}`,
  );
}
function teamInvite(k) {
  const m = staff[k];
  if (m.status !== "Pending") return;
  popup(
    "Join Mehta & Co.",
    `<div class="mail"><small>Simulated email · ${esc(m.email)}</small><p>Hello ${esc(m.name)}, you’ve been invited to join the practice. Your role is ${m.role}.</p><p>${roles[m.role]}</p><b>${esc(assignmentSummary(m))}</b></div>
 <form onsubmit="event.preventDefault();setMember(${k},'Active')"><label class="check"><input type="checkbox" required>I accept this role and agree to keep client records confidential.</label><button class="btn">Join practice</button></form>${btn("Decline invitation", "setMember(" + k + ',"Declined")', true)}`,
  );
}
function confirmRemoval(k) {
  const m = staff[k];
  popup(
    "End team access?",
    `<p>${esc(m.name)} will lose access to all assigned books. Client records and previous work stay in place.</p>${btn("Confirm removal", "setMember(" + k + ',"' + (m.status === "Pending" ? "Cancelled" : "Removed") + '")')}`,
  );
}
function setMember(k, status) {
  const m = staff[k];
  if (
    m.status !== "Pending" &&
    !(m.status === "Active" && status === "Removed")
  )
    return;
  m.status = status;
  if (status !== "Active") m.grants.clear();
  auditTeam(m, status);
  if (status === "Active") staffView(k);
  else teamHome();
}
function staffView(k, i = -1) {
  const m = staff[k];
  if (!m || m.status !== "Active") return teamHome();
  member = m;
  modal.close();
  modal.replaceChildren();
  view = "staff";
  const grants = books
    .map((x, j) =>
      allowed(m, j)
        ? row(
            x.name,
            x.type,
            "staffView(" + k + "," + j + ")",
            tag(x.closed ? "Closed" : x.imported ? "Open" : "Import needed"),
            "Briefcase",
          )
        : "",
    )
    .join("");
  root.innerHTML = `<div class="barline"><div class="brand">${suvaraLogo}</div>${link("Exit preview", "teamHome()") + link("Partner review", "practiceGo('work')")}</div>
 <div class="demo">Teammate preview · ${esc(m.name)} · ${m.role}</div>
 <h1>${allowed(m, i) ? books[i].name : "Assigned clients"}</h1><p>${roles[m.role]}</p>
 ${allowed(m, i) ? '<div class="line">Book month<select aria-label="Book month" onchange="books[' + i + "].janActive=this.value===&quot;jan&quot;;staffView(" + k + "," + i + ')"><option value="dec">December 2026</option><option value="jan" ' + (books[i].janActive ? "selected" : "") + ">January 2027</option></select></div>" : ""}
 ${!allowed(m, i) || books[i].janActive ? janStaffList(k, i) : ""}
 ${!allowed(m, i) || !books[i].janActive ? staffTasks(k, i) : ""}
 <section class="card section">${allowed(m, i) ? (books[i].janActive ? pilot.entry(books[i]) || "<p>January work is listed above when assigned.</p>" : staffBook(k, i)) : grants || "<p>No assigned books.</p>"}</section>`;
  scrollTo(0, 0);
}
function staffBook(k, i) {
  const x = books[i],
    m = staff[k];
  const list = x.items
    .map((payment, j) =>
      allowed(m, i, "read", payment)
        ? row(
            payment.name,
            states[payment.stage],
            "staffPayment(" + k + "," + i + "," + j + ")",
            cash(payment.amount),
            "FileText",
          )
        : "",
    )
    .join("");
  return (
    link("← Assigned clients", "staffView(" + k + ")") +
    (x.imported
      ? list
      : allowed(m, i, "import")
        ? btn(
            "Import sample statement",
            "staffAction(" + k + "," + i + ',0,"import")',
          )
        : "<p>Waiting for an accountant to import the statement.</p>")
  );
}
function staffPayment(k, i, j) {
  const m = staff[k],
    x = books[i].items[j];
  if (member !== m || !allowed(m, i, "read", x)) return;
  let html =
    line(x.day + " Dec", cash(x.amount)) + "<p>" + states[x.stage] + "</p>";
  if (x.reply) html += '<div class="preview">' + esc(x.reply) + "</div>";
  if (x.stage === 1) html += "<p>" + esc(x.question) + "</p>";
  const action =
    x.stage === 0
      ? "ask"
      : [2, 7].includes(x.stage)
        ? "draft"
        : x.stage === 5
          ? "match"
          : "";
  if (action && allowed(m, i, action, x)) {
    const field = action === "ask" ? x.question : x.details || x.reply;
    html += `<form onsubmit="event.preventDefault();staffAction(${k},${i},${j},'${action}',this)">${action === "match" ? "<p>" + x.ref + " · Signed · " + cash(x.amount) + " · Difference ₹0</p>" : "<label>" + (action === "ask" ? "Question" : "Draft details") + '<input name="valueText" required maxlength="160" value="' + esc(field) + '"></label>'}<button class="btn">${{ ask: "Ask client", draft: "Generate draft", match: "Reconcile payment" }[action]}</button></form>`;
  } else if (action)
    html += "<small>Your role allows review only for this step.</small>";
  if (x.stage === 3) html += "<p>Draft ready for partner approval.</p>";
  popup(x.name, html + correctionLink(i, j));
}
function staffAction(k, i, j, action, form) {
  const m = staff[k],
    book = books[i],
    x = book.items[j];
  if (
    member !== m ||
    view !== "staff" ||
    !allowed(m, i, action, action === "import" ? null : x)
  )
    return;
  if (action === "import") {
    importRows(book);
    return staffView(k, i);
  }
  if (!book.imported) return;
  const text = form?.elements.valueText?.value.trim();
  if (action === "ask" && x.stage === 0 && text) {
    x.question = text;
    x.stage = 1;
  } else if (action === "draft" && [2, 7].includes(x.stage) && text) {
    x.details = text;
    x.version++;
    x.signed = [];
    x.stage = 3;
  } else if (
    action === "match" &&
    x.stage === 5 &&
    x.signed.length === x.signers.length
  )
    x.stage = 6;
  else return;
  x.log.push(m.name + " · " + states[x.stage]);
  staffView(k, i);
}
