// Statement fixtures are scoped to a single book. A reload discards the simulation.
const cardLabel = "Credit card •• 4521";
function janAllowed(i) {
  return (
    client === books[i] ||
    (!client && !member && linked(books[i]) && ["ca", "january"].includes(view))
  );
}
function janLink(i) {
  const x = books[i];
  if (!x.imported) return "";
  return row(
    "January statements",
    x.january?.rows.length
      ? x.january.rows.length +
          " imported · " +
          janExceptions(x).length +
          " to review"
      : "Try next month’s bank and card imports",
    "openJanuary(" + i + ")",
    "",
    "RefreshCw",
  );
}
function janExceptions(x) {
  return (x.january?.rows || []).filter((r) => r.review);
}
function janInbox(x) {
  const note = x.january?.feedback;
  const e = x.engagement;
  const request =
    linked(x) && e?.request && !e.proof
      ? [
          {
            name: "Amazon invoice",
            sub: "HDFC · Confirm purchase purpose",
            amount: cash(78999),
            icon: "FileText",
            action: "pilot.open(" + books.indexOf(x) + ")",
          },
        ]
      : [];
  return (
    note
      ? [
          {
            name: "Changes requested",
            sub: note,
            action: "go(1)",
            icon: "Briefcase",
            amount: "",
          },
        ]
      : []
  ).concat(
    request,
    janExceptions(x).map((r) => ({
      name: r.description.split(" / REF")[0],
      sub: "January · " + r.reason,
      amount: cash(r.amount),
      icon: "Tag",
      action: "reviewJan(" + books.indexOf(x) + ",'" + r.id + "')",
    })),
  );
}
function setupJan(i) {
  const x = books[i];
  x.january ??= {
    rows: [],
    cardRules: new Map([
      ["POS/BLUE TOKAI", { merchant: "Blue Tokai", cat: 1 }],
    ]),
    files: [],
    filter: "All",
  };
  return x.january;
}
function startJanuary() {
  const x = books[0];
  importRows(x);
  const r = entryAt(0, 0);
  if (!r.merchant && !x.january && !x.closed && !r.history) {
    r.merchant = "Maya Shah";
    x.rules ??= new Map();
    x.rules.set(ruleKey(r.raw.description), {
      merchant: r.merchant,
      cat: r.cat,
    });
    r.history = ["Sample December correction · Saved rent rule"];
  }
  openBook(0);
  openJanuary(0);
}
function openJanuary(i) {
  if (view === "janStaff")
    return startJanTask(i, janTasks(books[i]).indexOf(activeJanTask));
  if (!janAllowed(i)) return;
  setupJan(i);
  books[i].janActive = true;
  if (client) go(1);
  else practiceGo("january", i, 0);
}
function janBase(i) {
  const x = books[i].items[0];
  return entryAt(i, 0) ?? { raw: sourceRow(x), value: x.amount, cat: 4 };
}
function janFixture(i, type) {
  const x = books[i],
    base = janBase(i),
    key = ruleKey(base.raw.description);
  const bank = type === "bank";
  const data = bank
    ? [
        ["B01", 5, key, base.value],
        ["B02", 7, "UPI/LOCAL TAXI", 540],
        ["B03", 9, key + " ADJ", 900],
        ["B04", 18, "NEFT/CLIENT CREDIT", 12000, "credit"],
      ]
    : [
        ["C01", 4, "POS/BLUE TOKAI", 420],
        ["C02", 8, "POS/BLUE TOKAI", 580],
        ["C03", 13, "POS/AMAZON PAY", 2499],
        ["C04", 17, "POS/BLUE TOKAI", 200, "credit"],
      ];
  return data.map(([id, day, key, amount, direction = "debit"]) => ({
    id,
    day,
    amount,
    direction,
    description: key + " / REF " + (bank ? "71" : "83") + id.slice(1),
    account: bank ? x.account : cardLabel,
    type,
  }));
}
function classifyJan(i, r) {
  const x = books[i],
    m = setupJan(i),
    key = ruleKey(r.description);
  const rule =
    r.type === "bank"
      ? matchImport(i, r)
      : r.direction === "debit" && m.cardRules.get(key);
  if (rule)
    return { ...r, ...rule, reason: "Saved rule · " + key, mode: "Learned" };
  if (r.direction === "credit")
    return {
      ...r,
      review: true,
      reason:
        r.type === "card"
          ? "Possible refund · Debit rule skipped"
          : "Confirm the source of this credit",
      mode: "Review",
    };
  if (key === "POS/BLUE TOKAI")
    return {
      ...r,
      ...m.cardExample,
      review: true,
      reason: "December edit only · No saved card rule",
      mode: "Review",
    };
  if (key === "UPI/LOCAL TAXI")
    return {
      ...r,
      merchant: "Local Taxi",
      cat: 2,
      reason: "Merchant directory · Taxi service",
      mode: "Recognized",
    };
  if (key === "POS/AMAZON PAY")
    return {
      ...r,
      merchant: "Amazon Pay",
      review: true,
      reason: "Payment intermediary · Confirm actual seller",
      mode: "Review",
    };
  const prev = janBase(i);
  return {
    ...r,
    review: true,
    merchant: prev.merchant,
    cat: prev.cat,
    reason:
      key !== ruleKey(prev.raw.description)
        ? "Similar description · Extra text and different amount"
        : prev.merchant
          ? "December edit only · No saved rule"
          : "No confirmed merchant rule",
    mode: "Review",
  };
}
function controls(i, type, rows) {
  const bank = type === "bank",
    x = books[i];
  const opening = bank ? x.closing : 0,
    closing = bank ? x.closing - x.items[0].amount + 10560 : 3299;
  const actual =
    opening +
    rows.reduce(
      (sum, r) =>
        sum + (r.direction === "debit" ? -1 : 1) * (bank ? 1 : -1) * r.amount,
      0,
    );
  return { opening, closing, valid: actual === closing };
}
function previewJan(i, type) {
  if (!janAllowed(i) && !janStaffAccess(i, type)) return;
  const m = setupJan(i);
  if (m.files.includes(type))
    return openBox(
      "Already imported",
      "<p>All four rows are already recorded. No changes made.</p>" +
        btn("Done", "modal.close()"),
    );
  const rows = janFixture(i, type).map((r) => classifyJan(i, r)),
    c = controls(i, type, rows);
  openBox(
    type === "bank" ? "January bank statement" : "January card statement",
    `<small>${books[i].name} · ${rows[0].account} · Sample CSV</small>
 ${line("Opening", cash(c.opening))}${line(type === "bank" ? "Closing balance" : "Closing due", cash(c.closing))}
 <p>${c.valid ? "Statement balances agree" : "Balance mismatch"} · ${rows.filter((r) => r.review).length} to review</p>
 ${rows.map((r) => `<div class="rule"><b>${esc(r.description.split(" / REF")[0])} · ${cash(r.amount)}</b><small>${r.direction} · ${esc(r.reason)}</small>${r.review ? "Needs review" : esc(r.merchant) + " · " + cats[r.cat]}</div>`).join("")}
 ${c.valid ? btn("Import 4 entries", "commitJan(" + i + ",'" + type + "')") : ""}`,
  );
}
function commitJan(i, type) {
  if (!janAllowed(i) && !janStaffAccess(i, type)) return;
  const m = setupJan(i),
    rows = janFixture(i, type);
  if (
    m.files.includes(type) ||
    !controls(i, type, rows).valid ||
    rows.some((r) => m.rows.some((old) => old.id === r.id))
  )
    return;
  m.rows.push(...rows.map((r) => classifyJan(i, r)));
  m.files.push(type);
  m.filter = "All";
  openJanuary(i);
}
function janCategory(r) {
  return r.direction === "credit"
    ? r.type === "card"
      ? "Card refund"
      : "Income"
    : cats[r.cat] || "Uncategorized";
}
function janPage() {
  const i = index,
    x = books[i],
    m = setupJan(i),
    rows = m.rows,
    pending = janExceptions(x);
  const values =
    pilot.spending(x) +
    rows
      .filter((r) => r.direction === "debit" || r.type === "card")
      .reduce(
        (v, r) => v + (r.direction === "credit" ? -r.amount : r.amount),
        0,
      );
  const visible = rows.filter(
    (r) =>
      m.filter === "All" ||
      (m.filter === "Review" ? r.review : r.mode === m.filter),
  );
  return `<div class="line"><button class="link" onclick="changeMonth(false)">← December book</button>${link(client ? "Open Inbox" : "Client view", client ? "go(2)" : "openBook(index,2)")}</div>
 <h2 class="section">${x.name} · January 2027</h2>
 ${janClosePanel()}<p>Sample statements · Bank and card balances are tracked separately.</p>
 <div class="tiles">${[
   ["Net spending", cash(values)],
   ["Saved rule matches", rows.filter((r) => r.mode === "Learned").length],
   ["Needs review", pending.length],
 ]
   .map(([a, v]) => `<div class="card"><small>${a}</small><b>${v}</b></div>`)
   .join("")}</div>
 <div class="grid">${["bank", "card"]
   .map((type) => {
     const bank = type === "bank",
       file = m.files.includes(type),
       c = controls(i, type, janFixture(i, type));
     return `<div class="card"><b>${bank ? x.account : cardLabel}</b><p>${file ? (bank ? "Balance " : "Amount due ") + cash(c.closing) + " · 4 entries" : "January " + type + " statement"}</p>${btn(file ? "Check duplicate" : bank ? "Import bank" : "Import credit card", "previewJan(" + i + ",'" + type + "')", file)}${file ? reconcileButton(type) : ""}</div>`;
   })
   .join("")}</div>
 ${rows.length && !pending.length ? '<p class="positive">All imported entries classified.</p>' : ""}<div class="section card"><div class="line"><h2>How matches work</h2>${link("December examples", "showExamples(" + i + ")")}</div><p>Saved rules use this account and debit description. A one-time correction can suggest a name but still needs your review.</p>
 ${
   rows.length
     ? `<div class="chips">${["All", "Learned", "Recognized", "Review", "Reviewed"].map((v) => `<button class="chip ${m.filter === v ? "active" : ""}" onclick="books[index].january.filter='${v}';openJanuary(index)">${v}</button>`).join("")}</div>
 ${visible.map((r) => row(r.merchant || r.description.split(" / REF")[0], r.day + " Jan · " + r.type + " · " + (r.review ? r.reason : janCategory(r) + " · " + r.mode + (m.checked?.[r.type] ? " · Reconciled" : "")), "reviewJan(" + i + ",'" + r.id + "')", (r.direction === "credit" ? "+" : "−") + cash(r.amount), r.review ? "Tag" : "CheckCircle2", r.review ? "amber" : "green")).join("") || "<p>No entries in this view.</p>"}`
     : "<p>Import either file to see which payments match.</p>"
 }</div>`;
}
function showExamples(i) {
  const card = setupJan(i).cardRules.get("POS/BLUE TOKAI");
  const x = books[i],
    m = setupJan(i),
    r = janBase(i),
    key = ruleKey(r.raw.description),
    rule = x.rules?.get(key);
  openBox(
    "December examples",
    `<div class="preview"><small>Bank · ${esc(key)}</small><b>${esc(rule?.merchant || r.merchant || "Unidentified")} · ${cats[rule?.cat ?? r.cat]}</b><p>${rule ? "Saved for matching debits" : "No saved rule. December corrections stay suggestions."}</p></div>
 <div class="preview"><small>Card · POS/BLUE TOKAI</small><b>${card ? esc(card.merchant) + " · " + cats[card.cat] : "No saved rule"}</b><p>Sample December debit. Credits require review.</p>${!m.files.includes("card") ? btn("Edit December card rule", "editCardRule(" + i + ")", true) : ""}</div>
 <small>Changing a rule affects future imports only.</small>
 ${!m.files.includes("bank") && authority(i, 0) ? btn("Edit December bank entry", "correctEntry(" + i + ",0)") : ""}${btn("Done", "modal.close()", true)}`,
  );
}
function editCardRule(i) {
  if (!janAllowed(i)) return;
  const m = setupJan(i),
    prior = m.cardRules.get("POS/BLUE TOKAI");
  openBox(
    "December card correction",
    `<small>${cardLabel} · POS/BLUE TOKAI / REF 7721</small><form onsubmit="saveCardRule(event,${i})"><label>Merchant<input name="merchant" maxlength="60" required value="${esc(prior?.merchant || "Blue Tokai")}"></label>${categories(prior?.cat ?? 1)}<label class="check"><input type="checkbox" name="remember" ${prior ? "checked" : ""}>Remember matching debits on this card</label><button class="btn">Save example</button></form>`,
  );
}
function saveCardRule(e, i) {
  e.preventDefault();
  if (!janAllowed(i)) return;
  const m = setupJan(i),
    f = e.target.elements;
  if (!f.merchant.value.trim() || m.files.includes("card")) return;
  m.cardExample = { merchant: f.merchant.value.trim(), cat: +f.cat.value };
  if (f.remember.checked) m.cardRules.set("POS/BLUE TOKAI", m.cardExample);
  else m.cardRules.delete("POS/BLUE TOKAI");
  showExamples(i);
}
function guidedEvidence(i, id) {
  if (!books[i].engagement?.guided) return "";
  const samples = {
    B01: ["Dev Kumar", "Studio services", 5],
    B03: ["Dev Kumar", "Additional studio time", 5],
    B04: ["Aster Studio", "Customer payment"],
    C03: ["Northstar Electronics", "Camera accessory", 0],
    C04: ["Blue Tokai", "Café refund"],
  };
  const sample = samples[id];
  if (!sample) return "";
  const [name, purpose, cat] = sample;
  return (
    "<p>Sample client note · " +
    name +
    " · " +
    purpose +
    "</p>" +
    btn(
      "Use client details",
      "this.form.elements.merchant.value='" +
        name +
        "';" +
        (cat === undefined ? "" : "this.form.elements.cat.value=" + cat),
      true,
    ).replace("<button ", '<button type="button" ')
  );
}
function reviewJan(i, id) {
  if (
    !janAllowed(i) &&
    !janStaffAccess(i, setupJan(i).rows.find((r) => r.id === id)?.type, true)
  )
    return;
  const r = setupJan(i).rows.find((x) => x.id === id);
  if (setupJan(i).closed)
    return openBox(
      "January closed",
      line(esc(r.merchant), cash(r.amount)) +
        "<p>" +
        esc(r.description) +
        " · " +
        janCategory(r) +
        " · Reconciled</p>",
    );
  const debit = r.direction === "debit";
  openBox(
    r.review ? "Review exception" : "Transaction details",
    `<small>${r.account} · ${r.day} Jan 2027 · ${r.direction}</small>
 <div class="preview"><b>${esc(r.description)}</b><div class="big">${cash(r.amount)}</div><small>${esc(r.reason)}</small></div>
 ${setupJan(i).checked?.[r.type] ? "<p>Saving a correction reopens this statement and cancels any pending approval.</p>" : ""}<form onsubmit="saveJan(event,${i},'${id}')">${r.review ? guidedEvidence(i, id) : ""}<label>Merchant or payer<input name="merchant" value="${esc(r.merchant || "")}" required maxlength="60"></label>
 ${debit ? categories(r.cat ?? 4) : line("Credit type", janCategory(r))}
 ${debit ? '<label class="check"><input type="checkbox" name="learn">Remember this exact debit for future imports</label>' : ""}
 <button class="btn">${r.review ? "Confirm classification" : "Save correction"}</button></form>`,
  );
}
function saveJan(e, i, id) {
  e.preventDefault();
  if (
    !janAllowed(i) &&
    !janStaffAccess(i, setupJan(i).rows.find((r) => r.id === id)?.type, true)
  )
    return;
  const m = setupJan(i),
    r = m.rows.find((x) => x.id === id),
    f = e.target.elements;
  if (!f.merchant.value.trim()) return;
  if (m.closed) return;
  reopenJanTasks(books[i], r.type);
  if (m.checked) m.checked[r.type] = false;
  m.submitted = false;
  if (m.filter !== "Review" || janExceptions(books[i]).length <= 1)
    m.filter = "All";
  r.merchant = f.merchant.value.trim();
  if (f.cat) r.cat = +f.cat.value;
  r.reason =
    "Confirmed by " +
    (client ? "client" : member?.name || "CA partner") +
    " · " +
    (f.learn?.checked ? "Rule saved" : "This entry only");
  r.review = false;
  r.mode = "Reviewed";
  if (f.learn?.checked) {
    const rules =
      r.type === "bank" ? (books[i].rules ??= new Map()) : m.cardRules;
    rules.set(ruleKey(r.description), { merchant: r.merchant, cat: r.cat });
  }
  if (client && page === 2) go(2);
  else openJanuary(i);
}

function monthPicker() {
  return (
    '<div class="line"><small>Book month</small><select style="width:auto" aria-label="Book month" onchange="changeMonth(this.value===\'jan\')"><option value="dec">December 2026</option><option value="jan" ' +
    (b.janActive ? "selected" : "") +
    ">January 2027</option></select></div>"
  );
}
function changeMonth(jan) {
  if (!janAllowed(index)) return;
  b.janActive = jan;
  if (jan) setupJan(index);
  if (client) go(page);
  else practiceGo(jan ? "january" : "ca", index, 0);
}
function janQueue() {
  const active = books.filter((x) => linked(x) && x.january);
  return active.length
    ? '<div class="card"><h2>January close</h2>' +
        active
          .map((x) =>
            row(
              x.name,
              janStatus(x),
              "practiceGo('january'," + books.indexOf(x) + ",0)",
            ),
          )
          .join("") +
        "</div>"
    : "";
}
function statementCheck(i, type) {
  const m = setupJan(i),
    rows = m.rows.filter((r) => r.type === type),
    source = janFixture(i, type),
    c = controls(i, type, rows);
  const matches = source.filter((s) =>
    rows.some((r) =>
      ["id", "description", "day", "amount", "direction", "account"].every(
        (k) => r[k] === s[k],
      ),
    ),
  ).length;
  const pending = rows.filter((r) => r.review).length;
  return {
    ...c,
    rows,
    matches,
    pending,
    ok:
      m.files.includes(type) &&
      c.valid &&
      matches === source.length &&
      rows.length === source.length &&
      !pending,
  };
}
function reconcileButton(type) {
  const done = b.january.checked?.[type];
  return btn(
    done ? "Reconciled · View" : "Reconcile " + type,
    "checkJanuary('" + type + "')",
    !!done,
  );
}
function checkJanuary(type) {
  const m = b.january,
    c = statementCheck(index, type);
  openBox(
    "January " + type + " reconciliation",
    line("Opening", cash(c.opening)) +
      line("Statement rows matched", c.matches + " / 4") +
      c.rows
        .map((r) =>
          line(
            esc(r.merchant || r.description) + (r.review ? " · Review" : ""),
            (r.direction === "credit" ? "+" : "−") + cash(r.amount),
          ),
        )
        .join("") +
      line(
        type === "bank" ? "Closing balance" : "Closing due",
        cash(c.closing),
      ) +
      "<p>" +
      (c.valid ? "Balances agree" : "Balance mismatch") +
      "</p>" +
      (c.pending
        ? btn(
            "Review exceptions (" + c.pending + ")",
            "b.january.filter='Review';openJanuary(index)",
          )
        : !c.ok
          ? "Check statement differences"
          : m.checked?.[type]
            ? btn("Done", "modal.close()")
            : btn("Confirm reconciliation", "confirmJanuary('" + type + "')")),
  );
}
function confirmJanuary(type) {
  const m = b.january;
  if (
    (!janAllowed(index) && !janStaffAccess(index, type)) ||
    m.closed ||
    !statementCheck(index, type).ok
  )
    return;
  m.checked ??= {};
  m.checked[type] = true;
  m.filter = "All";
  openJanuary(index);
}
function janReady(x) {
  if (x.engagement?.imported && !x.engagement.exported) return false;
  return ["bank", "card"].every(
    (type) =>
      x.january.checked?.[type] && statementCheck(books.indexOf(x), type).ok,
  );
}
function janStatus(x) {
  const m = x.january;
  if (m.closed) return "Closed · Approved by Mehta & Co.";
  if (x.engagement?.imported && !x.engagement.exported)
    return "HDFC preparation pending";
  if (m.submitted)
    return teamPending(x) ? "Waiting for team review" : "Awaiting CA approval";
  if (m.feedback) return "Changes requested";
  if (m.files.length < 2)
    return (
      "Import " +
      (!m.files.length
        ? "both statements"
        : m.files.includes("bank")
          ? "credit card statement"
          : "bank statement")
    );
  if (janExceptions(x).length)
    return janExceptions(x).length + " exceptions to review";
  return janReady(x) ? "Ready for submission" : "Reconciliation pending";
}
function guideClose() {
  const m = b.january;
  if (!b.engagement?.guided || !linked(b)) return "";
  const next = janExceptions(b)[0];
  let action = "";
  if (m.closed) action = btn("Back to portfolio", "pilot.act('start')");
  else if (!b.engagement.exported)
    action = btn("Continue HDFC work", "pilot.open(index)");
  else if (m.files.length < 2)
    action = btn(
      "Preview " + (m.files.includes("bank") ? "card" : "bank") + " file",
      m.files.includes("bank")
        ? "previewJan(index,'card')"
        : "previewJan(index,'bank')",
    );
  else if (next)
    action = btn("Review next exception", "reviewJan(index,'" + next.id + "')");
  else if (!m.checked?.bank)
    action = btn("Check bank balance", "checkJanuary('bank')");
  else if (!m.checked.card)
    action = btn("Check card balance", "checkJanuary('card')");
  else if (!client && !m.submitted)
    action = btn("Continue as client", "openBook(index,2)");
  else if (!client && teamPending(b))
    action = btn("Review team tasks", "janBoard()");
  return action
    ? '<div class="walk"><b>' + janStatus(b) + "</b>" + action + "</div>"
    : "";
}
function janClosePanel() {
  const m = b.january;
  let actions = "";
  if (!m.closed && linked(b)) {
    if (client && janReady(b) && !m.submitted)
      actions += btn(
        m.feedback ? "Resubmit to CA" : "Submit to CA",
        "janDecision('submit')",
      );
    if (client)
      actions += btn("Return to CA", "practiceGo('january',index,0)", true);
    else if (m.submitted && !teamPending(b))
      actions += btn("Review monthly close", "janApproval()");
    else actions += btn("Open client book", "openBook(index,0)", true);
  } else if (!linked(b)) actions = btn("Manage CA access", "go(5)", true);
  return (
    guideClose() +
    pilot.entry(b) +
    '<section class="card section"><h2>January close</h2><p>' +
    janStatus(b) +
    (teamPending(b) ? " · " + teamPending(b) + " team tasks pending" : "") +
    "</p>" +
    line(
      "Bank and card reconciled",
      Object.values(m.checked || {}).filter(Boolean).length + " / 2",
    ) +
    (b.engagement?.imported
      ? line("HDFC handoff", b.engagement.exported ? "Staged" : "Pending")
      : "") +
    (m.feedback ? "<p>Mehta &amp; Co. · " + esc(m.feedback) + "</p>" : "") +
    '<div class="actions">' +
    actions +
    (!client ? btn("January work", "janBoard()", true) : "") +
    "</div></section>"
  );
}
function janApproval() {
  const m = b.january;
  if (
    teamPending(b) ||
    client ||
    !janAllowed(index) ||
    !m.submitted ||
    !janReady(b)
  )
    return;
  openBox(
    "January 2027 · " + esc(b.name),
    m.files
      .map((type) =>
        line(
          type === "bank" ? "Bank balance" : "Card due",
          cash(statementCheck(index, type).closing),
        ),
      )
      .join("") +
      (b.engagement?.exported
        ? line("HDFC · 500 entries", "Batch JAN-" + (b.engagement.id + 1))
        : "") +
      "<p>Bank and card reconciled. Approval locks January for both parties.</p>" +
      btn("Approve & close January", "janDecision('approve')") +
      '<form onsubmit="event.preventDefault();janDecision(\'return\',this.feedback.value.trim())"><label>Changes needed<input required maxlength="160" name="feedback"></label><button class="btn soft">Request changes</button></form>',
  );
}
function janDecision(action, note) {
  const m = b.january;
  if (!janAllowed(index) || !linked(b) || m.closed || !janReady(b)) return;
  if (client && action === "submit" && !m.submitted) {
    m.submitted = true;
    m.feedback = "";
  } else if (!client && m.submitted) {
    if (action === "approve" && !teamPending(b)) m.closed = true;
    else if (action === "return" && note) {
      reopenJanTasks(b);
      m.feedback = note;
      m.checked = {};
    } else return;
    m.submitted = false;
  } else return;
  openJanuary(index);
}
function januaryClient() {
  const m = b.january;
  if (page === 1) return janPage();
  if (page === 5) return clientSettings();
  const moneyLink = link("January statements", "go(1)");
  if (page === 3)
    return (
      '<div class="card">' +
      heading("Statements", moneyLink) +
      pilot.entry(b) +
      (m.files
        .map((type) =>
          row(
            "January " + type + " statement",
            "4 entries · Sample CSV",
            "checkJanuary('" + type + "')",
          ),
        )
        .join("") ||
        (b.engagement?.imported ? "" : "<p>No files imported.</p>")) +
      "</div>"
    );
  if (page === 4) {
    const totals = new Map();
    for (const r of pilot.transactions(b)) {
      if (r.ref === "B1044") continue;
      const key = r.cat || "Needs review";
      totals.set(key, (totals.get(key) || 0) + r.amount);
    }
    for (const r of m.rows) {
      if (r.direction === "credit" && r.type === "bank") continue;
      const k = r.review ? "Needs review" : janCategory(r);
      totals.set(
        k,
        (totals.get(k) || 0) + (r.direction === "credit" ? -1 : 1) * r.amount,
      );
    }
    return (
      '<div class="card">' +
      heading("Spending by category", moneyLink) +
      ([...totals]
        .map(([k, v]) => line(k, (v < 0 ? "−" : "") + cash(v)))
        .join("") || "<p>Import a statement to see spending.</p>") +
      "</div>"
    );
  }
  return (
    (page === 0
      ? '<div class="card">' +
        heading("January balances", link("Open Money", "go(1)")) +
        (b.engagement?.imported
          ? line(
              "HDFC current",
              cash(
                b.engagement.opening -
                  pilot.transactions(b).reduce((n, r) => n + r.amount, 0),
              ),
            )
          : "") +
        ["bank", "card"]
          .map((type) =>
            line(
              type === "bank" ? b.account : cardLabel + " due",
              m.files.includes(type)
                ? cash(statementCheck(index, type).closing)
                : "Awaiting statement",
            ),
          )
          .join("") +
        "</div>"
      : "") +
    janClosePanel() +
    '<div class="card">' +
    heading(page === 2 ? "Inbox requests" : "Needs attention", moneyLink) +
    inbox() +
    "</div>"
  );
}
