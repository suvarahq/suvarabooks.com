// Earlier periods are kept outside the active December projection.
function sampleHistory(book) {
  const months = ["Nov", "Oct", "Sep", "Aug", "Jul", "Jun", "May", "Apr"];
  book.ledger.archive = book.items.flatMap((x, j) => {
    const key = ruleKey(sourceRow(x).description);
    return months.map((month, k) => ({
      id: j + "-" + k,
      account: book.account,
      payroll: !!x.pay,
      month,
      raw: Object.freeze({
        day: x.day,
        value: k === 3 ? x.amount - 500 : x.amount,
        direction: k === 6 ? "credit" : "debit",
        description:
          (k === 2
            ? key.replaceAll("/", " ")
            : k === 3
              ? key + " ADJ"
              : k === 7
                ? "POS/OTHER"
                : key) +
          " / REF " +
          (9000 + j * 100 + k),
      }),
      merchant: k === 4 ? "Reviewed payee" : "",
      cat: k === 4 ? 2 : 4,
      manual: k === 4,
      closed: k === 5,
      history: [],
    }));
  });
}
function canBulk(i, j) {
  const r = entryAt(i, j);
  return (
    !!r?.merchant &&
    !r.issue &&
    !r.suggestion &&
    ["Client", "Partner", "Accountant"].includes(authority(i, j))
  );
}
function candidates(i, j) {
  const book = books[i],
    source = entryAt(i, j);
  const normalize = (s) =>
    ruleKey(s)
      .replace(/[^A-Z0-9]+/g, " ")
      .trim();
  const key = normalize(source.raw.description);
  return book.ledger.archive.flatMap((r) => {
    if (
      r.account !== book.account ||
      r.raw.direction !== "debit" ||
      r.payroll !== !!book.items[j].pay
    )
      return [];
    const text = normalize(r.raw.description),
      exact = key === text && r.raw.value === source.raw.value;
    if (!exact && !text.startsWith(key + " ") && text !== key) return [];
    const reason = exact
      ? "Same description and amount"
      : text === key
        ? "Different amount"
        : "Extra text · Check amount";
    const lock = r.closed
      ? "Closed period"
      : r.manual
        ? "Manual edit"
        : r.batch
          ? "Bulk edit protected"
          : "";
    return [{ r, exact, reason, lock }];
  });
}
let review;
function similarButton(i, j) {
  if (!canBulk(i, j)) return "";
  const n = candidates(i, j).filter((c) => !c.lock).length;
  return btn(
    "Review similar transactions (" + n + ")",
    "openSimilar(" + i + "," + j + ")",
    true,
  );
}
function openSimilar(i, j, back = false) {
  if (!canBulk(i, j)) return;
  const book = books[i],
    source = entryAt(i, j);
  if (!back)
    review = {
      i,
      j,
      source: { merchant: source.merchant, cat: source.cat },
      fields: "both",
      ids: [],
    };
  const rows = candidates(i, j);
  openBox(
    "Similar transactions",
    `<small>${esc(book.name)} · ${book.account} · 2026</small>
 <div class="preview"><small>December correction · ${cash(source.value)}</small><b>${esc(source.merchant)} · ${cats[source.cat]}</b><small>${esc(source.raw.description)}</small></div>
 <label>Fields to update<select id="fields" onchange="review.fields=this.value;updateSelection()">
 <option value="both">Merchant and category</option><option value="merchant">Merchant only</option><option value="cat">Category only</option></select></label>
 <p>Only selected debits change. Amounts, notes and original descriptions stay intact.</p>
 <div class="line">${link("Select exact matches", "selectExact()")}${link("Clear", "selectExact(false)")}</div>
 ${rows.map(({ r, reason, lock }) => `<label class="check matchRow"><input type="checkbox" data-id="${r.id}" ${lock ? "disabled" : ""} ${review.ids.includes(r.id) ? "checked" : ""} onchange="updateSelection()"><span class="grow"><span class="line"><b>${r.raw.day} ${r.month}</b><b>${cash(r.raw.value)}</b></span><small>${esc(r.raw.description)}</small>${esc(r.merchant || "Unidentified")} · ${cats[r.cat]}<small class="${lock ? "" : "positive"}">${lock || reason}</small></span></label>`).join("")}
 <small>Credits and unrelated merchants excluded.</small>
 <div class="bulkFoot"><button id="previewBulk" class="btn" onclick="previewBulkChanges()"></button>${btn("View earlier statements", "pastRows(" + i + "," + j + ")", true)}</div>`,
  );
  $("#fields").value = review.fields;
  updateSelection();
}
function selectExact(on = true) {
  const exact = candidates(review.i, review.j)
    .filter((c) => c.exact && !c.lock)
    .map((c) => c.r.id);
  modal
    .querySelectorAll("[data-id]")
    .forEach((x) => (x.checked = on && exact.includes(x.dataset.id)));
  updateSelection();
}
function changedFields(r) {
  const { fields, source } = review;
  return {
    merchant: fields === "cat" ? r.merchant : source.merchant,
    cat: fields === "merchant" ? r.cat : source.cat,
  };
}
function updateSelection() {
  const rows = candidates(review.i, review.j);
  review.ids = [];
  for (const { r, lock } of rows) {
    const input = modal.querySelector('[data-id="' + r.id + '"]'),
      after = changedFields(r);
    input.disabled =
      !!lock || (r.merchant === after.merchant && r.cat === after.cat);
    if (input.disabled) input.checked = false;
    if (input.checked) review.ids.push(r.id);
  }
  $("#previewBulk").textContent = "Preview changes (" + review.ids.length + ")";
  $("#previewBulk").disabled = !review.ids.length;
}
function classification(r) {
  return (r.merchant || "Unidentified") + " · " + cats[r.cat];
}
function previewBulkChanges() {
  const { i, j, ids } = review;
  if (!canBulk(i, j) || !ids.length) return;
  review.changes = candidates(i, j)
    .filter((c) => !c.lock && ids.includes(c.r.id))
    .map(({ r }) => ({
      r,
      before: { merchant: r.merchant, cat: r.cat },
      after: changedFields(r),
    }));
  openBox(
    "Confirm corrections",
    `<p>${esc(books[i].name)} · ${ids.length} selected · Balance change ₹0</p>
 ${review.changes.map(({ r, before, after }) => `<div class="rule"><b>${r.month} · ${cash(r.raw.value)}</b><small>${esc(classification(before))}</small>→ ${esc(classification(after))}</div>`).join("")}
 <p>Future import rules stay unchanged.</p>${btn("Apply corrections", "applyBulk()")}${btn("Change selection", "openSimilar(" + i + "," + j + ",true)", true)}`,
  );
}
function applyBulk() {
  const { i, j, source, changes, ids } = review;
  const current = entryAt(i, j);
  if (
    !canBulk(i, j) ||
    current.merchant !== source.merchant ||
    current.cat !== source.cat ||
    !changes.length ||
    changes.length !== ids.length ||
    changes.some(
      ({ r, before }) =>
        r.manual ||
        r.closed ||
        r.batch ||
        r.merchant !== before.merchant ||
        r.cat !== before.cat,
    )
  )
    return modal.close();
  const batches = (books[i].batches ??= []);
  const batch = { number: batches.length + 1, j, changes, by: author(i, j) };
  batches.push(batch);
  for (const { r, before, after } of changes) {
    Object.assign(r, after, { batch: batch.number });
    r.history.push(
      batch.by + " · " + classification(before) + " → " + classification(after),
    );
  }
  auditEntry(
    i,
    j,
    "Batch " +
      batch.number +
      " · " +
      changes.length +
      " earlier payments corrected",
  );
  pastRows(i, j, changes.length + " corrections applied");
}
function undoBulk(i, j, n) {
  if (!canBulk(i, j)) return;
  const batch = books[i].batches[n - 1];
  if (
    batch.j !== j ||
    batch.undone ||
    batch.changes.some(
      ({ r, after }) =>
        r.batch !== n ||
        r.closed ||
        r.manual ||
        r.merchant !== after.merchant ||
        r.cat !== after.cat,
    )
  )
    return;
  for (const { r, before } of batch.changes) {
    Object.assign(r, before, { batch: null });
    r.history.push(author(i, j) + " · Reversed batch " + n);
  }
  batch.undone = true;
  auditEntry(i, j, "Reversed batch " + n);
  pastRows(i, j, "Previous values restored");
}
function pastRows(i, j, message = "") {
  if (!canBulk(i, j)) return;
  const batch = books[i].batches?.findLast((x) => x.j === j && !x.undone);
  openBox(
    "Earlier statements",
    `<p>${esc(books[i].name)} · ${books[i].account}</p>
 <b class="positive">${message}</b>
 ${batch ? btn("Undo batch " + batch.number, "undoBulk(" + i + "," + j + "," + batch.number + ")", true) : ""}
 ${btn("Review similar transactions", "openSimilar(" + i + "," + j + ")")}
 ${candidates(i, j)
   .map(
     ({ r, lock }) =>
       `<div class="rule"><b>${r.month} · ${cash(r.raw.value)}</b><div>${esc(classification(r))}</div><small>${lock || "Open"}</small>${r.history.length ? "<details><summary>History</summary>" + r.history.map((h) => "<small>" + esc(h) + "</small>").join("") + "</details>" : ""}</div>`,
   )
   .join("")}`,
  );
}
function startSimilar() {
  importRows(books[0]);
  const r = entryAt(0, 0);
  if (!r.merchant) r.merchant = "Maya Shah";
  openBook(0, 1);
  openSimilar(0, 0);
}
