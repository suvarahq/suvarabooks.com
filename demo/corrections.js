// Synthetic statement rows. Match only within the same book and account.
function sourceRow(x) {
  const names = {
    "December rent": "NEFT/M SHAH/RENT",
    "Studio services": "UPI/DEVK/STUDIO",
    "Monthly payroll": "IMPS/N DAS/SALARY",
  };
  return Object.freeze({
    description: names[x.name] + " / REF " + x.ref.replace(/\D/g, ""),
    day: x.day,
    value: x.amount,
  });
}
function ruleKey(description) {
  return description
    .toUpperCase()
    .trim()
    .replace(/\s*\/\s*REF\s+\d+$/, "")
    .replace(/\s+/g, " ");
}
function entryAt(i, j) {
  return books[i].ledger.rows.find((r) => r.payment === j);
}
function authority(i, j) {
  const x = books[i];
  if (!x.imported || x.closed) return "";
  if (client === x) return "Client";
  if (!linked(x)) return "";
  if (view === "ca" && b === x) return "Partner";
  if (view === "staff" && allowed(member, i, "ask", x.items[j]))
    return member.role;
  return "";
}
function author(i, j) {
  return view === "staff" ? member.name : authority(i, j);
}
function csvText(value) {
  let s = String(value ?? "").replace(/[\r\n]/g, " ");
  if (/^\s*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
function correctionLink(i, j) {
  const r = entryAt(i, j);
  if (!r) return "";
  const role = authority(i, j);
  return `<div class="preview"><small>Merchant · ${cats[r.cat]}</small><b>${esc(r.merchant || "Unidentified")}</b><small>${esc(r.note || "")}</small>${r.issue ? "<p>Import issue · " + esc(r.issue) + "</p>" : ""}${r.suggestion ? "<p>Correction awaiting review</p>" : ""}
 ${role ? btn(r.suggestion && role !== "Assistant" ? "Review correction" : role === "Assistant" ? "Suggest correction" : "Edit transaction", "correctEntry(" + i + "," + j + ")", true) : ""}${similarButton(i, j)}</div>`;
}
function correctEntry(i, j) {
  const r = entryAt(i, j),
    role = authority(i, j),
    book = books[i];
  if (!role) return;
  const proposal = r.suggestion || r;
  const key = ruleKey(r.raw.description);
  const existing = book.rules?.get(key);
  openBox(
    role === "Assistant" ? "Suggest correction" : "Review transaction",
    `
 <div class="preview"><small>Original · ${book.account} · ${r.raw.day} Dec · ${cash(r.raw.value)}</small><b>${esc(r.raw.description)}</b></div>
 ${r.suggestion ? "<p>Suggested by " + esc(r.suggestion.by) + " · Current entry: " + esc(r.merchant || "Unidentified") + " / " + cats[r.cat] + "</p>" : ""}
 <form onsubmit="saveCorrection(event,${i},${j})">
 <label>Merchant or payee<input name="merchant" maxlength="64" required value="${esc(proposal.merchant || "")}" placeholder="Enter the correct name"></label>
 ${categories(proposal.cat)}
 <label>Bookkeeping note<input name="note" maxlength="140" value="${esc(proposal.note || "")}" placeholder="What was this payment for?"></label>
 ${role === "Assistant" ? "" : `<label class="check"><input name="learn" type="checkbox" onchange="previewRule(this.form,${i},${j})">Remember merchant and category for matching debits</label><div id="ruleResult"></div>`}
 <button class="btn">${role === "Assistant" ? "Submit suggestion" : r.suggestion ? "Approve correction" : "Save correction"}</button>
 </form>
 ${existing ? "<p>Active rule · " + esc(existing.merchant) + " / " + cats[existing.cat] + "</p>" + btn("Test next import", "testRule(" + i + "," + j + ")", true) + (role === "Assistant" ? "" : btn("Disable rule", "disableRule(" + i + "," + j + ")", true)) : ""}
 ${r.suggestion && role !== "Assistant" ? btn("Dismiss suggestion", "dismissCorrection(" + i + "," + j + ")", true) : ""}
 ${r.issue ? (role === "Assistant" ? "<p>" + esc(r.issue) + "</p>" : btn("Confirm original statement is correct", "flagEntry(" + i + "," + j + ",true)", true)) : btn("Report import problem", "reportEntry(" + i + "," + j + ")", true)}
 <details><summary>Correction history</summary>${(r.history || []).map((h) => "<p>" + esc(h) + "</p>").join("") || "<p>No edits yet.</p>"}</details>`,
  );
  const form = modal.querySelector("form");
  form.oninput = () => previewRule(form, i, j);
}
function previewRule(form, i, j) {
  const f = form.elements;
  if (!f.learn) return;
  const key = ruleKey(entryAt(i, j).raw.description);
  $("#ruleResult").innerHTML = f.learn.checked
    ? `<div class="preview"><small>Only ${books[i].name} · ${books[i].account} · Debits</small>${esc(key)} → ${esc(f.merchant.value.trim())} · ${cats[f.cat.value]}<p>Ignore the final reference number. Replace any previous rule for this exact match. Existing entries and notes stay unchanged.</p></div>`
    : "";
}
function matchImport(i, raw) {
  const book = books[i];
  if (raw.account !== book.account || raw.direction !== "debit") return;
  return book.rules?.get(ruleKey(raw.description));
}
function testRule(i, j) {
  if (!authority(i, j)) return;
  const r = entryAt(i, j),
    account = books[i].account,
    desc = ruleKey(r.raw.description);
  const samples = [
    { description: desc + " / REF 9928", direction: "debit", account },
    { description: desc + " EXTRA / REF 9929", direction: "debit", account },
    { description: desc + " / REF 9930", direction: "credit", account },
  ];
  openBox(
    "Next statement preview",
    "<p>Three simulated rows. No change to your balances.</p>" +
      samples
        .map((x) => {
          const match = matchImport(i, x);
          return (
            '<div class="preview"><small>' +
            x.direction +
            " · " +
            esc(x.description) +
            "</small><b>" +
            (match
              ? esc(match.merchant) + " · " + cats[match.cat]
              : "Needs review") +
            "</b></div>"
          );
        })
        .join("") +
      similarButton(i, j) +
      btn("Done", "modal.close()"),
  );
}
function refreshCorrection(i, j) {
  modal.close();
  if (client) render();
  else if (view === "staff") staffView(staff.indexOf(member), i);
  else renderPractice();
}
function auditEntry(i, j, event) {
  const r = entryAt(i, j),
    message = author(i, j) + " · " + event;
  (r.history ??= []).push(message);
  books[i].items[j].log.push(message);
}
function saveCorrection(e, i, j) {
  e.preventDefault();
  const role = authority(i, j),
    r = entryAt(i, j),
    book = books[i],
    f = e.target.elements;
  const next = {
    merchant: f.merchant.value.trim(),
    cat: +f.cat.value,
    note: f.note.value.trim(),
  };
  if (!role || !next.merchant) return;
  if (role === "Assistant") {
    r.suggestion = { ...next, by: member.name };
    auditEntry(i, j, "Suggested " + next.merchant + " / " + cats[next.cat]);
    return refreshCorrection(i, j);
  }
  const describe = (x) =>
    (x.merchant || "Unidentified") +
    " / " +
    cats[x.cat] +
    " / " +
    (x.note || "—");
  if (describe(r) !== describe(next)) {
    auditEntry(i, j, describe(r) + " → " + describe(next));
    for (const task of periodJobs(i))
      if (
        task.payment === j &&
        ["Approved", "In review"].includes(task.status)
      ) {
        task.status = "Changes requested";
        task.feedback =
          "Transaction corrected. Verify current details before resubmitting.";
        task.history.push(task.feedback);
      }
  }
  Object.assign(r, next);
  delete r.suggestion;
  if (f.learn.checked) {
    book.rules ??= new Map();
    book.rules.set(ruleKey(r.raw.description), {
      merchant: r.merchant,
      cat: r.cat,
    });
    auditEntry(
      i,
      j,
      "Enabled exact debit rule · " + r.merchant + " / " + cats[r.cat],
    );
  }
  refreshCorrection(i, j);
  if (f.learn.checked) testRule(i, j);
  else if (canBulk(i, j))
    openBox(
      "Correction saved",
      "<p>Review similar payments in earlier statements?</p>" +
        similarButton(i, j) +
        btn("Done", "modal.close()", true),
    );
}
function disableRule(i, j) {
  if (!["Accountant", "Partner", "Client"].includes(authority(i, j))) return;
  books[i].rules.delete(ruleKey(entryAt(i, j).raw.description));
  auditEntry(i, j, "Disabled rule for future imports");
  correctEntry(i, j);
}
function dismissCorrection(i, j) {
  if (!["Accountant", "Partner", "Client"].includes(authority(i, j))) return;
  delete entryAt(i, j).suggestion;
  auditEntry(i, j, "Suggestion dismissed");
  refreshCorrection(i, j);
}
function reportEntry(i, j) {
  openBox(
    "Report import problem",
    `<p>Check against the source file. An unresolved issue blocks monthly close.</p><form onsubmit="event.preventDefault();flagEntry(${i},${j},false,this.elements.reason.value)"><label>Issue<select name="reason"><option>Incorrect amount</option><option>Wrong debit or credit</option><option>Wrong date</option><option>Duplicate entry</option><option>Description parsed incorrectly</option></select></label><button class="btn">Flag for review</button></form>`,
  );
}
function flagEntry(i, j, resolve, reason) {
  const r = entryAt(i, j),
    role = authority(i, j);
  if (!role || (resolve && role === "Assistant")) return;
  r.issue = resolve ? "" : reason;
  auditEntry(i, j, resolve ? "Original checked and confirmed" : reason);
  refreshCorrection(i, j);
}
