const suvaraLogo = '<img class="suvara-logo" src="wordmark.svg" alt="suvarabooks" />';
const suvaraWordmark =
  '<span class="suvara-name">suvara<span>books</span></span>';
const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  I = (k) => icons[k],
  mobile = document.body.className === "mobile";
const pages = ["Home", "Money", "Inbox", "Documents", "Insights", "Settings"],
  glyph = ["Home", "Wallet", "Inbox", "Files", "BarChart3", "Settings"];
const cats = [
    "Equipment",
    "Meals",
    "Travel",
    "Rent",
    "Other",
    "Professional services",
    "Payroll",
    "Utilities",
    "Income",
  ],
  categoryIcon = [
    "Laptop",
    "Coffee",
    "Car",
    "Home",
    "Tag",
    "Briefcase",
    "Briefcase",
    "Home",
    "Briefcase",
  ];
const initial = () => ({
  card: false,

  host: 0,
  reminders: true,
  extra: [],
  rows: [
    {
      name: "Amazon",
      value: 4999,
      day: 21,
      cat: 0,
      card: true,
      need: true,
      source: "Card alert",
    },
    {
      name: "UPI payment",
      value: 1200,
      day: 20,
      cat: 4,
      unknown: true,
      source: "Statement import",
    },
    {
      name: "Flipkart",
      value: 1299,
      day: 19,
      cat: 0,
      card: true,
      doc: "USB hub invoice",
      source: "Order email",
    },
    {
      name: "Blue Tokai",
      value: 820,
      day: 17,
      cat: 1,
      card: true,
      doc: "Café receipt",
      source: "Card alert",
    },
    {
      name: "Uber",
      value: 650,
      day: 15,
      cat: 2,
      doc: "Ride receipt",
      source: "Statement import",
    },
    {
      name: "Studio rent",
      value: 18000,
      day: 9,
      cat: 3,
      doc: "Rent receipt",
      source: "Statement import",
    },
    {
      name: "Studio North",
      value: -80000,
      day: 3,
      cat: cats.length - 1,
      source: "Client payment",
    },
  ],
});
let state = initial(),
  page = 0,
  filter = 0,
  timer;
const cash = (n) =>
    "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const posted = (r) => !r.card || state.card,
  total = (fn) =>
    Math.round(state.rows.filter(fn).reduce((a, r) => a + r.value, 0) * 100) /
    100;
const spent = () => total((r) => posted(r) && r.value > 0),
  earned = () => -total((r) => r.value < 0),
  balance = () => (client ? client.opening : 32000) - total((r) => !r.card);
const docs = () => [
  ...(client ? clientFiles() : []),
  ...state.rows.flatMap((r, i) => (r.doc ? [{ name: r.doc, id: i }] : [])),
  ...state.extra,
  ...(state.card ? [{ name: "December card statement", statement: true }] : []),
];
const tasks = () =>
  client
    ? clientRequests(client)
    : state.rows
        .flatMap((r, i) =>
          r.need || r.unknown
            ? [
                {
                  name: r.name,
                  sub: r.meal
                    ? r.reading
                      ? "Reading receipt…"
                      : "Scan restaurant bill"
                    : r.rejected && r.need
                      ? "Invoice differs by ₹500"
                      : r.need
                        ? "Add missing receipt"
                        : "Identify this payment",
                  action: "detail(" + i + ")",
                  amount: cash(r.value),
                  icon: r.need ? "Receipt" : "Tag",
                },
              ]
            : [],
        )
        .concat(
          state.card || (run && !run.manualDue)
            ? []
            : [
                {
                  name: "HDFC card •• 4521",
                  sub: "Review December statement",
                  action: "statement()",
                  amount: "3 entries",
                  icon: "CreditCard",
                },
              ],
        );
const btn = (label, action, soft = false) =>
  `<button class="btn ${soft ? "soft" : ""}" onclick="${esc(action)}">${label}</button>`;
const link = (label, action) =>
  `<button class="link" onclick="${esc(action)}">${label}</button>`;
const heading = (label, right = "") =>
  `<div class="between"><h2>${label}</h2>${right}</div>`;
const row = (name, sub, action, amt = "", icon = "FileText", tone = "") =>
  `<button class="row" onclick="${esc(action)}"><span class="tile ${tone}">${I(icon)}</span><span class="grow"><b>${esc(name)}</b><small>${esc(sub)}</small></span><b class="${tone === "green" ? "positive" : ""}">${amt}</b>${I("ChevronRight")}</button>`;
function go(p, f = 0) {
  if (view === "solo" && client === books[2]) return solo.render();
  modal.close();
  modal.replaceChildren();
  page = p;
  filter = f;
  render();
  window.scrollTo(0, 0);
}
function notify(msg) {
  clearTimeout(timer);
  $("#notice").textContent = msg;
  timer = setTimeout(
    () => $("#notice") && ($("#notice").textContent = ""),
    2600,
  );
}
function done(msg) {
  modal.close();
  render();
  notify(msg);
}
function openBox(title, body) {
  modal.innerHTML =
    heading(
      title,
      '<button aria-label="Close" class="close" onclick="modal.close()">' +
        I("X") +
        "</button>",
    ) + body;
  modal.querySelector("h2").id = "title";
  modal.scrollTop = 0;
  if (!modal.open) modal.showModal();
}
function activity(limit = Infinity) {
  return (
    state.rows
      .map((r, i) =>
        i >= limit ||
        (page === 1 &&
          ![true, !r.card, r.card, !posted(r), r.value < 0][filter])
          ? ""
          : row(
              r.merchant || r.name,
              r.day +
                " Dec · " +
                (r.unknown ? "Needs a name" : cats[r.cat]) +
                (r.live
                  ? r.need
                    ? " · Check receipt"
                    : posted(r)
                      ? " · Reconciled"
                      : r.doc
                        ? " · Receipt linked"
                        : " · Pending"
                  : posted(r)
                    ? ""
                    : " · Pending"),
              "detail(" + i + ")",
              (r.value < 0 ? "+" : "−") + cash(r.value),
              categoryIcon[r.cat],
              r.value < 0 ? "green" : "",
            ),
      )
      .join("") || "<p>No matching entries.</p>"
  );
}
function inbox() {
  return (
    tasks()
      .map((t) => row(t.name, t.sub, t.action, t.amount, t.icon, "amber"))
      .join("") ||
    '<p class="positive">' +
      I("CheckCircle2") +
      " All caught up. No decisions waiting.</p>"
  );
}
function chart() {
  const values = [1, 8, 15, 22].map((day) =>
    total((r) => posted(r) && r.value > 0 && r.day >= day && r.day < day + 7),
  );
  return `<div class="card chartcard">${heading("Spending this month", page === 0 ? link("Insights", "go(4)") : cash(spent()))}<div class="chart">${values.map((v, i) => `<div>${cash(v)}<i style="height:${Math.max(2, (86 * v) / Math.max(1, ...values))}px"></i>${["1–7", "8–14", "15–21", "22–24"][i]}</div>`).join("")}</div></div>`;
}
function home() {
  if (client) return clientHome();
  return `<section class="grid home"><div class="hero"><div><p>Recorded balance</p><div class="big">${cash(balance())}</div><small>HDFC •• 0182 · From your records</small></div><div class="pair"><div><small>${I("ArrowDownLeft")} Received</small><b>${cash(earned())}</b></div><div><small>${I("ArrowUpRight")} Spent</small><b>${cash(spent())}</b></div></div></div>${chart()}</section>

${livePanel()}
${tasks().length ? `<section class="card section">${heading("Needs attention", link("Inbox (" + tasks().length + ")", "go(2)"))}${inbox()}</section>` : ""}
<section class="card section">${heading("Recent activity", link("See all", "go(1)"))}${activity(4)}</section>`;
}
function money() {
  if (client) return clientMoney();
  return `<div class="card">${heading("Accounts", link("Import statement", "statement()"))}${row("HDFC savings", "•• 0182 · Recorded balance", "go(1,1)", cash(balance()), "Landmark")}${row("HDFC credit card", state.card ? "•• 4521 · Amount due" : "•• 4521 · Pending statement", "go(1,2)", cash(total((r) => r.card)), "CreditCard")}</div>
<div class="section">${heading("Activity", link("Export CSV", "csv()"))}<div class="chips">${["All", "Bank", "Card", "Pending", "Income"].map((v, i) => `<button class="chip ${filter === i ? "active" : ""}" onclick="go(1,${i})">${v}</button>`).join("")}</div><div class="card">${activity()}</div></div>`;
}
function documentList(q = "") {
  return (
    docs()
      .map((d, i) => {
        let sub =
          d.signed != null
            ? "Signed · Mehta & Co."
            : d.statement
              ? client
                ? client.account
                : "HDFC •• 4521 · 3 entries"
              : d.id != null
                ? state.rows[d.id].name + " · " + cash(state.rows[d.id].value)
                : "Choose a transaction";
        return (d.name + " " + sub).toLowerCase().includes(q.toLowerCase())
          ? row(d.name, sub, "documentView(" + i + ")", "", "FileText")
          : "";
      })
      .join("") || "<p>No matching documents.</p>"
  );
}
function insights() {
  if (client) return clientInsights();
  const grouped = cats
    .slice(0, -1)
    .map((c, i) => [c, total((r) => posted(r) && r.cat === i), i])
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1]);
  return `<section class="grid">${chart()}<div class="card"><h2>Income left after spending</h2><div class="big">${earned() < spent() ? "−" : ""}${cash(earned() - spent())}</div><p>Received ${cash(earned())} less ${cash(spent())} posted expenses.</p>${state.card ? link("Review card entries", "go(1,2)") : link(cash(total((r) => r.card)) + " pending", "go(1,2)")}</div></section><div class="card section">${heading("Where it went")}<p>${grouped[0][0]} accounts for ${Math.round((grouped[0][1] / spent()) * 100)}% of posted spending.</p>${grouped.map(([c, v, i]) => `<button class="between" style="width:100%" onclick="category(${i})"><b>${c} ${I("ChevronRight")}</b>${cash(v)}</button><div class="bar"><div style="width:${(100 * v) / spent()}%"></div></div>`).join("")}</div>`;
}
function category(c) {
  openBox(
    cats[c],
    state.rows
      .map((r, i) =>
        posted(r) && r.cat === c
          ? row(
              r.merchant || r.name,
              r.day + " December",
              "detail(" + i + ")",
              cash(r.value),
            )
          : "",
      )
      .join(""),
  );
}
const hosts = ["This phone", "Personal server", "Managed cloud"];
function settings() {
  if (client) return clientSettings();
  return `<div class="card">${heading("Preferences")}${row("Receipt reminders", state.reminders ? "On · Daily digest" : "Off", "state.reminders=!state.reminders;render()", "", "Inbox")}${row("Advanced automation", hosts[state.host] + " · AI off", "advanced()", "", "ShieldCheck")}</div><div class="section card">${heading("Demo controls")}<p>This sample book lives in memory. Reloading or switching demos resets your changes.</p>${row("Open manual demo", "Start with three unresolved decisions", "resetBook()", "", "RefreshCw")}<a class="row" href="${mobile ? "web" : "mobile"}.html">${I(mobile ? "Monitor" : "Smartphone")} Open ${mobile ? "web" : "mobile"} demo</a></div>`;
}
function render() {
  const nav = (i) =>
    `<button class="${page === i ? "active" : ""}" onclick="go(${i})">${I(glyph[i])}${pages[i]}${i === 2 && tasks().length ? '<span class="count">' + tasks().length + "</span>" : ""}</button>`;
  const logo = '<div class="brand">' + suvaraLogo + "</div>",
    avatar =
      '<button class="avatar" aria-label="Settings" onclick="go(5)">' +
      (client
        ? client.name
            .split(" ")
            .slice(0, 2)
            .map((v) => v[0])
            .join("")
        : "AM") +
      "</button>";
  const january = client?.janActive;
  const content = january
    ? januaryClient()
    : [
        home,
        money,
        () =>
          '<div class="card">' +
          heading(
            client ? "Inbox requests" : "Decisions waiting",
            tasks().length,
          ) +
          inbox() +
          (client ? clientHistory() : "") +
          "</div>",
        () =>
          '<div class="card">' +
          heading("Your files", link("Upload", "upload()")) +
          '<label>Search documents<input type="search" placeholder="Merchant or file name" oninput="searchDocs(this.value)"></label><div id="files">' +
          documentList() +
          "</div></div>",
        insights,
        settings,
      ][page]();
  $("#app").innerHTML =
    `<aside>${logo}<nav>${[0, 1, 2, 3, 4].map(nav).join("")}</nav><footer><nav>${nav(5)}</nav><a class="flex" href="mobile.html">${I("Smartphone")} Mobile demo</a><small>Sample book · No bank feed</small></footer></aside>
 <main><div class="wrap"><div class="phone between">${logo}${avatar}</div>${switcher()}${client ? monthPicker() : ""}<header class="between"><div><small>${january ? "January 2027" : "1–24 December 2026"} · Demo</small><h1>${page ? pages[page] : client ? client.name : "Hello, Anika"}</h1></div><div class="wide flex">${btn(I("Plus") + " Add", "add()")}${avatar}</div></header>${content}</div></main>
 <nav class="bottom">${nav(0)}${nav(1)}${btn(I("Plus") + "Add", "add()")}${nav(2)}<button class="${page > 2 ? "active" : ""}" onclick="more()">${I("Layers")}More</button></nav><div id="notice" role="status"></div>`;
}
function searchDocs(q) {
  $("#files").innerHTML = documentList(q);
}
function more() {
  openBox(
    "More",
    [3, 4, 5]
      .map((i) =>
        row(
          pages[i],
          [
            "Receipts and statements",
            "Spending by category",
            "Preferences and demo controls",
          ][i - 3],
          "go(" + i + ")",
          "",
          glyph[i],
        ),
      )
      .join(""),
  );
}
function detail(i) {
  if (client) return clientDetail(i);
  const r = state.rows[i];
  if (r.meal && r.need) return scanMeal();
  if (r.live && !r.need && !state.card)
    return openBox(
      esc(r.name),
      '<div id="log">' +
        historyCard() +
        "</div>" +
        btn("Back", "modal.close()"),
    );
  openBox(
    esc(r.name),
    `<div class="big">${cash(r.value)}</div><p>${r.day} Dec · ${r.source} · ${r.card ? "Card •• 4521" : "Bank •• 0182"}</p>
 <small>${posted(r) ? "Posted · Included in totals" : "Pending · Excluded from spending until posted"}</small>
 ${r.live ? historyCard() : ""}
 <form onsubmit="edit(event,${i})"><label>Merchant or payer<input name="merchant" required maxlength="44" pattern=".*\\S.*" value="${r.unknown ? "" : esc(r.name)}" placeholder="Who did you pay?"></label>
 ${r.value > 0 ? categories(r.cat) : ""}<button class="btn">Save changes</button></form>
 ${r.doc ? row(r.doc, "View linked document", "documentView(" + docs().findIndex((d) => d.id === i) + ")") : row("Add receipt", r.rejected ? "Use the corrected ₹4,999 receipt" : r.need ? "Suggested Amazon invoice" : "Scan or choose a document", "upload(" + i + ")", "", "Receipt")}
 ${!posted(r) && (!run || run.manualDue) ? btn("Review statement", "statement()", true) : ""}`,
  );
}
function categories(selected) {
  return (
    '<label>Category<select name="cat">' +
    cats
      .slice(0, -1)
      .map(
        (c, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === selected ? "selected" : "") +
          ">" +
          c +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function edit(e, i) {
  e.preventDefault();
  let f = e.target.elements,
    r = state.rows[i];
  r.name = f.merchant.value.trim();
  r.unknown = false;
  if (f.cat) r.cat = +f.cat.value;
  done("Changes saved");
}
function add() {
  if (client?.janActive && client.january.closed)
    return openBox("January closed", "<p>This month is read-only.</p>");
  if (client?.janActive)
    return openBox(
      "January statements",
      btn("Import bank", "previewJan(index,'bank')") +
        btn("Import credit card", "previewJan(index,'card')", true),
    );
  if (client?.closed)
    return openBox(
      "Closed period",
      "<p>December is closed. Your records remain available to export.</p>",
    );
  openBox(
    "Add to your book",
    [
      ["Scan receipt", "Try a sample camera capture", "scan()", "Camera"],
      ["Upload document", "Choose a sample PDF", "upload()", "Upload"],
      [
        "Add transaction",
        "Record a bank payment or income",
        "manual()",
        "Plus",
      ],
      ["Import statement", "Review card entries", "statement()", "FileText"],
    ]
      .map(([a, b, c, d]) => row(a, b, c, "", d))
      .join(""),
  );
}
function manual() {
  openBox(
    "Add transaction",
    `<p>24 Dec · ${client ? client.account : "HDFC savings"} · Sample data only</p><form onsubmit="record(event)"><label>Type<select name="kind" onchange="this.form.elements.cat.parentElement.hidden=this.value==='Income'"><option>Expense</option><option>Income</option></select></label><label>Name<input name="merchant" maxlength="44" required pattern=".*\\S.*"></label><label>Amount in ₹<input name="amount" type="number" inputmode="decimal" min=".01" max="999999" required step=".01"></label>${categories(4)}<button class="btn">Save transaction</button></form>`,
  );
}
function record(e) {
  e.preventDefault();
  const f = e.target.elements,
    income = f.kind.value === "Income";
  state.rows.unshift({
    name: f.merchant.value.trim(),
    value: +f.amount.value * (income ? -1 : 1),
    day: 24,
    cat: income ? cats.length - 1 : +f.cat.value,
    source: "Manual",
  });
  go(1);
  notify("Transaction added");
}
function upload(i) {
  if (client?.closed)
    return openBox(
      "Closed period",
      "<p>December is closed. Your records remain available to export.</p>",
    );
  const a = state.rows.findIndex((r) => r.need && !r.meal);
  if (i == null)
    return openBox(
      "Choose a sample file",
      (a < 0
        ? ""
        : row(
            "Amazon invoice.pdf",
            "₹4,999 · Suggested match",
            "upload(" + a + ")",
          )) +
        row("Stationery receipt.pdf", "Save first, link later", "saveFile()") +
        row("December card.csv", "Detected a card statement", "statement()"),
    );
  const r = state.rows[i];
  openBox(
    "Confirm receipt",
    `<div class="preview">${I("Receipt")} Sample receipt · ${r.day} Dec<h2>${esc(r.name)}</h2><div class="big">${cash(r.value)}</div>${r.need ? "External SSD · Invoice A-401" : "Sample supporting document"}</div><p>Attach to ${esc(r.name)}? This leaves your balance unchanged.</p>${btn("Attach receipt", "attach(" + i + ")")}`,
  );
}
function attach(i) {
  const r = state.rows[i];
  r.doc = r.rejected
    ? "Corrected Amazon invoice A-401"
    : r.need
      ? "Amazon invoice A-401"
      : r.name + " receipt";
  r.need = false;
  if (r.live) {
    clearBanner();
    recordStep("Review", "Corrected receipt linked");
  }
  done("Receipt attached");
}
function saveFile() {
  if (
    !state.extra.length &&
    !state.rows.some((r) => r.doc === "Stationery receipt")
  )
    state.extra.push({ name: "Stationery receipt" });
  go(3);
  documentView(docs().findIndex((d) => d.name === "Stationery receipt"));
}
function documentView(index) {
  const d = docs()[index],
    r = state.rows[d.id];
  if (d.signed != null) return clientDocument(d.signed);
  if (d.statement) return statement();
  if (r?.meal)
    return openBox(
      "Scanned bill",
      mealBill() + btn("View transaction", "detail(" + d.id + ")"),
    );
  openBox(
    esc(d.name),
    r
      ? `<div class="preview">Sample document · ${r.day} Dec<h2>${esc(r.name)}</h2><div class="big">${cash(r.value)}</div></div>${btn("View transaction", "detail(" + d.id + ")")}`
      : `<p>Sample document · Select the matching purchase after reviewing it.</p>${state.rows.map((x, i) => (!x.doc && !x.live && x.value > 0 ? row(x.name, "Link receipt", "linkFile(" + i + ")", cash(x.value)) : "")).join("") || "No unlinked purchases."}`,
  );
}
function linkFile(i) {
  if (client?.closed)
    return openBox(
      "Closed period",
      "<p>December is closed. Your records remain available to export.</p>",
    );
  state.rows[i].doc = state.extra.pop().name;
  state.rows[i].need = false;
  done("Document linked");
}
function scan() {
  if (state.rows.some((r) => r.meal && r.need)) return scanMeal();
  const existing = state.rows.findIndex((r) => r.source === "Camera");
  openBox(
    "Scan receipt",
    '<div class="preview">Sample camera capture<h2>Paper House</h2>24 December · Stationery<div class="big">₹360</div></div>' +
      (existing >= 0
        ? btn("Already recorded · View entry", "detail(" + existing + ")")
        : btn("Confirm ₹360 bank expense", "capture()")),
  );
}
function capture() {
  state.rows.unshift({
    name: "Paper House",
    day: 24,
    value: 360,
    cat: 4,
    doc: "Paper House receipt",
    source: "Camera",
  });
  go(1);
  notify("Receipt and expense saved");
}
function statement() {
  if (client) return clientStatement();
  if (run && !state.card && !run.manualDue)
    return openBox(
      "December statement",
      "<p>This sample file has not arrived yet. The card alerts remain pending.</p>" +
        btn("Back", "modal.close()"),
    );

  openBox(
    state.card ? "Statement already posted" : "Review statement",
    `<p>${run && run.route !== "upload" ? "Email attachment · " : ""}December card.csv · HDFC •• 4521<br>Sample statement · Opening due ₹0</p><div class="preview">${state.rows
      .filter((r) => r.card)
      .map(
        (r) =>
          `<div class="between"><span class="grow">${esc(r.name)}</span><b>${cash(r.value)}</b></div>`,
      )
      .join(
        "",
      )}<hr>${heading("Closing due", cash(total((r) => r.card)))}</div>${state.card ? "<p>All three entries are already in your book. No duplicates added.</p>" + btn("View card activity", "go(1,2)") : "<p>Three matching payments. Spending increases by " + cash(total((r) => r.card)) + ". Your bank balance stays the same.</p>" + btn("Confirm 3 matches", 'state.card=true;clearBanner();if(run)recordStep("24 Dec","Statement imported by hand · 3 payments matched");done("Statement posted")')}`,
  );
}
function advanced() {
  openBox(
    "Where automation runs",
    "<p>Preview only. No data leaves this demo. External hosts would need separate permission.</p>" +
      hosts
        .map((h, i) =>
          row(
            h,
            [
              "Check when the app opens",
              "Use your own machine",
              "Delegate selected sources",
            ][i],
            "state.host=" + i + ';done("Preference saved")',
            state.host === i ? I("Check") : "",
            glyph[5],
          ),
        )
        .join(""),
  );
}
function resetBook() {
  openBox(
    "Open manual demo?",
    "<p>Discard all changes in this demo.</p>" +
      btn("Open manual demo", "startLive('manualBook')"),
  );
}
function csv() {
  const a = document.createElement("a"),
    quote = (x) => '"' + String(x).replaceAll('"', '""') + '"';
  const lines = state.rows
    .filter((r) => [true, !r.card, r.card, !posted(r), r.value < 0][filter])
    .map((r) =>
      [
        "2026-12-" + String(r.day).padStart(2, "0"),
        r.name.replace(/^[=+@-]/, "'$&"),
        cats[r.cat],
        -r.value,
        posted(r) ? "Posted" : "Pending",
        r.doc ? "Attached" : "None",
        csvText(r.merchant),
        csvText(r.note),
      ]
        .map(quote)
        .join(","),
    );
  a.href =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      ["Date,Name,Category,Net INR,Status,Proof,Merchant,Note", ...lines].join(
        "\r\n",
      ),
    );
  a.download = "suvarabooks-demo.csv";
  a.click();
}
// Replay the existing sample purchase without inserting another ledger row.
let run, bannerTimer;
const banner = document.createElement("div");
banner.id = "alerts";
banner.setAttribute("aria-live", "polite");
document.body.append(banner);
function clearBanner() {
  clearTimeout(bannerTimer);
  banner.replaceChildren();
}
function alertUser(problem = false) {
  clearBanner();
  banner.innerHTML = `<div class="push"><span class="tile ${problem ? "amber" : "green"}">${I(problem ? "Layers" : "Smartphone")}</span><div class="grow"><small>${problem ? suvaraWordmark : "MESSAGES · BANK SMS"} · now · simulated</small><b>${problem === "file" ? "Card statement needed" : problem ? "Check your Amazon invoice" : "HDFC Bank"}</b><div>${problem === "file" ? "No statement email found. Import your December file." : problem ? "The receipt is ₹500 higher than the card payment." : run.route === "restaurant" ? "₹1,260 spent on HDFC card •• 4521 at TAMARIND TABLE. Ref 8317." : "₹4,999 spent on HDFC card •• 4521 at AMAZON. Ref 8142."}</div>${problem ? link("Review in Inbox", "clearBanner();go(2)") : ""}</div><button class="close" aria-label="Dismiss notification" onclick="clearBanner()">${I("X")}</button></div>`;
  bannerTimer = setTimeout(clearBanner, problem ? 8000 : 5000);
}
function livePanel() {
  const last = run?.events.at(-1);
  return `<section class="stream">
 <div class="between"><b>${run && !run.finished ? '<span class="pulse"></span> Background activity' : run ? "Activity history" : "Automation demo"}</b>${link("Scenarios", "scenarios()")}</div>
 ${run ? `<button class="flex" onclick="showLog()"><span class="grow" aria-live="polite">${last?.text || "Listening for a sample bank SMS…"}<small>${last?.time || "21 Dec"} · Accelerated demo</small></span>${I("ChevronRight")}</button>` : "<small>Choose a scenario to simulate a bank SMS.</small>"}</section>`;
}
function historyCard() {
  return (
    '<div class="trail">' +
    run.events
      .map((e) => "<div><small>" + e.time + "</small>" + e.text + "</div>")
      .join("") +
    "</div>"
  );
}
function showLog() {
  openBox(
    "Activity history",
    '<div id="log">' +
      historyCard() +
      "</div><small>Sample messages and files · No bank connection</small>",
  );
}
function scenarios() {
  openBox(
    "Demo scenarios",
    "<p>Start a fresh sample book. This replaces your demo changes.</p>" +
      [
        [
          "restaurant",
          "Restaurant payment",
          "Scan the dinner bill after a card SMS",
        ],
        [
          "email",
          "Email invoice",
          "Receipt and card statement arrive by email",
        ],
        [
          "amazon",
          "Amazon Orders",
          "Order email first, simulated download after dispatch",
        ],
        [
          "mismatch",
          "Invoice mismatch",
          "Only the incorrect receipt needs you",
        ],
        [
          "upload",
          "Manual statement",
          "No statement email. Use Add → Import statement.",
        ],
        [
          "manualBook",
          "Manual walkthrough",
          "Start with three unresolved decisions",
        ],
      ]
        .map(([key, name, sub]) => row(name, sub, "startLive('" + key + "')"))
        .join(""),
  );
}
function recordStep(time, text) {
  run.events.push({ time, text });
}
function redraw() {
  const search = $("#files") && $("input[type=search]"),
    focus = search && document.activeElement === search;
  const value = search?.value,
    pos = search?.selectionStart;
  render();
  if (search) {
    const next = $("input[type=search]");
    next.value = value;
    searchDocs(value);
    if (focus) {
      next.focus({ preventScroll: true });
      next.setSelectionRange(pos, pos);
    }
  }
  if ($("#log")) $("#log").innerHTML = historyCard();
}
function startLive(route) {
  client = null;
  root.className = "";
  if (run) run.timers.forEach(clearTimeout);
  clearBanner();
  state = initial();
  run = null;
  if (route === "manualBook") return go(0);
  const purchase = state.rows.shift();
  Object.assign(purchase, {
    live: true,
    need: false,
    source: "Bank SMS",
    ref: "8142",
  });
  Object.assign(
    state.rows.find((r) => r.unknown),
    { name: "Kiran", unknown: false, cat: 1 },
  );
  run = { route, events: [], timers: [], finished: false };
  go(0);
  const current = run;
  function at(ms, fn) {
    function tick() {
      if (current !== run) return;
      if (client || root.classList.contains("practice")) {
        current.timers.push(setTimeout(tick, 500));
        return;
      }
      // Do not change row indices during a form edit.
      if (modal.open && !$("#log")) {
        current.timers.push(setTimeout(tick, 400));
        return;
      }
      fn();
      redraw();
    }
    current.timers.push(setTimeout(tick, ms));
  }
  const meal = route === "restaurant";
  at(800, () => alertUser());
  if (meal) {
    Object.assign(purchase, {
      meal: true,
      name: "Tamarind Table",
      value: 1260,
      cat: 1,
      ref: "8317",
    });
    at(2600, () => {
      state.rows.unshift(purchase);
      recordStep(
        "21 Dec · 20:14",
        "Tamarind Table · ₹1,260 pending from card SMS",
      );
    });
    at(5200, () => {
      purchase.need = true;
      recordStep(
        "21 Dec · 20:15",
        "Restaurant payment detected · Scan the paper bill",
      );
      mealPrompt();
    });
  } else {
    at(2600, () => {
      state.rows.unshift(purchase);
      recordStep("21 Dec · 10:30", "Amazon · ₹4,999 pending from card SMS");
    });
    at(5900, () =>
      recordStep(
        "21 Dec · 10:31",
        route === "amazon"
          ? "Order AM-401 found by email · Waiting for dispatch"
          : "Order AM-401 found · Reading email attachment",
      ),
    );
    at(9300, () => {
      const pdf = {
        amount: route === "mismatch" ? 5499 : 4999,
        order: "AM-401",
      };
      const source = route === "amazon" ? "Amazon Orders" : "email";
      if (pdf.amount !== purchase.value || pdf.order !== "AM-401") {
        purchase.need = purchase.rejected = true;
        recordStep(
          "22 Dec · 09:00",
          "₹5,499 invoice set aside · ₹500 difference",
        );
        alertUser(true);
      } else {
        purchase.doc = "Amazon invoice A-401";
        recordStep(
          "22 Dec · 09:00",
          "Invoice linked from " + source + " · ₹4,999",
        );
      }
    });
  }
  at(14200, () => {
    if (route === "upload") {
      run.manualDue = run.finished = true;
      alertUser("file");
      recordStep("24 Dec · 08:00", "Statement missing · Import the card file");
    } else
      recordStep(
        "24 Dec · 08:00",
        "December card statement found in email · 3 entries",
      );
  });
  at(17800, () => {
    if (route === "upload") return;
    const due = meal ? 3379 : 7118,
      entries = [meal ? 1260 : 4999, 1299, 820],
      card = state.rows.filter((r) => r.card);
    const valid =
      card.length === entries.length &&
      entries.every((v) => card.filter((r) => r.value === v).length === 1) &&
      total((r) => r.card) === due &&
      purchase.ref === (meal ? "8317" : "8142");
    run.finished = true;
    if (!valid) {
      run.manualDue = true;
      recordStep("24 Dec · 08:01", "Statement needs review");
      return;
    }
    state.card = true;
    recordStep(
      "24 Dec · 08:01",
      purchase.need
        ? meal
          ? "3 payments posted · Dinner receipt missing"
          : "3 payments posted · Invoice still needs review"
        : "3 payments reconciled · " + cash(due) + " posted once",
    );
  });
}
function mealBill() {
  return `<div class="paper"><b>Tamarind Table</b><small>21 Dec 2026 · 20:14 · Bill TT-308</small><hr>
 <div>2 × Dinner thali <span>₹960</span></div><div>2 × Lime soda <span>₹240</span></div><hr>
 <div>Subtotal <span>₹1,200</span></div><div>CGST 2.5% <span>₹30</span></div><div>SGST 2.5% <span>₹30</span></div><hr>
 <div><b>Total</b><b>₹1,260</b></div><small>Paid by card · •• 4521</small></div>`;
}
function mealPrompt() {
  clearBanner();
  banner.innerHTML = `<div class="push"><span class="tile">${I("Camera")}</span><div class="grow"><small>${suvaraWordmark} · now · simulated</small><b>Still at Tamarind Table?</b><div>Scan the ₹1,260 bill before you leave.</div>${link("Scan receipt", "scanMeal()")}</div><button class="close" aria-label="Dismiss notification" onclick="clearBanner()">${I("X")}</button></div>`;
  bannerTimer = setTimeout(clearBanner, 9500);
}
function scanMeal() {
  clearBanner();
  const r = state.rows.find((x) => x.meal);
  if (!r || r.doc || r.reading) return;
  openBox(
    "Scan restaurant bill",
    `<div class="lens">${mealBill()}</div><small>Simulated camera · Sample receipt</small>${btn(I("Camera") + " Capture receipt", "readMeal()")}${btn("Later", "modal.close()", true)}`,
  );
}
function readMeal() {
  const r = state.rows.find((x) => x.meal);
  if (!r || r.doc || r.reading) return;
  r.reading = true;
  openBox(
    "Reading receipt",
    `<div class="lens reading">${mealBill()}</div><small>Extracting merchant, date, items, taxes and total…</small>`,
  );
  run.timers.push(
    setTimeout(() => {
      r.reading = false;
      const bill = {
        number: "TT-308",
        merchant: "Tamarind Table",
        day: 21,
        subtotal: 1200,
        tax: 60,
      };
      if (
        bill.subtotal + bill.tax !== r.value ||
        r.day !== bill.day ||
        r.name !== bill.merchant
      )
        return;
      r.doc = bill.merchant + " · " + bill.number;
      r.need = false;
      recordStep(
        "Receipt scan",
        "TT-308 · ₹1,200 + ₹60 tax · Meals · " +
          (state.card
            ? "Reconciled with posted payment"
            : "Linked to pending payment"),
      );
      redraw();
      if ($(".reading")) {
        openBox(
          "Receipt matched",
          `<div id="mealResult"><p class="positive">${I("CheckCircle2")} Linked to the existing ₹1,260 payment</p>${mealBill()}<small>Meals · ${state.card ? "Statement already matched" : "Waiting for the emailed statement"}</small></div>`,
        );
        run.timers.push(
          setTimeout(() => {
            if ($("#mealResult")) modal.close();
          }, 3200),
        );
      }
    }, 2100),
  );
}
