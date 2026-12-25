// Invitations are simulated inside this tab. Book ownership stays with the client.
const firmName = "Mehta & Co.";
const seeds = structuredClone(books);
const linked = (x) => x.access === "active";
const personalBook = (x) => x.type.startsWith("Individual");
function makeBook(name, business) {
  const book = structuredClone(seeds[business ? 1 : 0]);
  book.name = name;
  book.type = business
    ? "Business · Private limited"
    : "Individual · Professional";
  book.access = "private";
  book.ledger = { rows: [], extra: [], card: false, reminders: true, host: 0 };
  for (const x of book.items) x.ref += "-" + (books.length + 1);
  return book;
}
for (const book of books) book.access = "active";
books.push(makeBook("Nisha Sen", false));
const scopes =
  "<p>Mehta & Co. can see this book’s transactions and files, import statements, ask questions, prepare documents, request signatures, reconcile and export. The owner can revoke access. Other books stay private.</p>";
function inviteForm(fromFirm) {
  const available = books
    .map((x, i) =>
      x.access === "private" && x.created !== false
        ? `<option value="${i}">Existing · ${esc(x.name)}</option>`
        : "",
    )
    .join("");
  openBox(
    fromFirm ? "Invite client" : "Invite your CA",
    `<form onsubmit="sendAccess(event,${fromFirm})">
 ${
   fromFirm
     ? `<label>Client<select name="target" onchange="toggleNew(this.form)"><option value="individual">New individual</option><option value="business">New business</option>${available}</select></label>
 <label id="nameField">Client name<input name="person" maxlength="44" required value="Arun Das" pattern="[A-Za-z0-9 &amp;.'-]+"></label>`
     : `<p>Share <b>${client.name}</b> with the sample CA practice.</p><label>CA firm<select><option>Mehta & Co.</option></select></label>`
 }
 <label>Send by<select name="channel" onchange="destination(this.form)"><option>Email</option><option>WhatsApp</option></select></label>
 <label>Recipient<input name="recipient" required type="email" value="${fromFirm ? "client" : "office"}@example.invalid" maxlength="90"></label>
 <small>Use fictional details. Nothing leaves this tab.</small>${scopes}
 <button class="btn">Send invitation</button></form>`,
  );
}
function toggleNew(f) {
  const v = f.elements.target.value;
  const field = f.elements.person;
  field.disabled = !isNaN(Number(v));
  $("#nameField").hidden = field.disabled;
  field.value = v === "business" ? "Maple Studio" : "Arun Das";
  field.setCustomValidity("");
}
function destination(f) {
  const x = f.elements.recipient,
    phone = f.elements.channel.value === "WhatsApp";
  x.type = phone ? "tel" : "email";
  x.value = phone
    ? "+91 00000 00000"
    : (f.elements.person ? "client" : "office") + "@example.invalid";
  if (phone) x.pattern = "[+0-9 ]{8,20}";
  else x.removeAttribute("pattern");
}
function sendAccess(e, fromFirm) {
  e.preventDefault();
  const f = e.target.elements;
  let x = client;
  if (fromFirm) {
    const v = f.target.value;
    if (isNaN(Number(v))) {
      const name = f.person.value.trim();
      if (
        !name ||
        books.some(
          (y) =>
            y.created !== false && y.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        f.person.setCustomValidity(
          "Choose a unique name or select the existing book.",
        );
        f.person.oninput = () => f.person.setCustomValidity("");
        f.person.reportValidity();
        return;
      }
      x = makeBook(name, v === "business");
      x.created = false;
      books.push(x);
    } else x = books[Number(v)];
  }
  if (x.access !== "private") return;
  x.invitation = { fromFirm, channel: f.channel.value, to: f.recipient.value };
  x.access = "pending";
  if (fromFirm) practiceGo("firm");
  else go(0);
  invitationStatus(books.indexOf(x));
}
function invitationStatus(i) {
  const x = books[i],
    inv = x.invitation;
  if (x.access !== "pending") return;
  openBox(
    "Invitation pending",
    `<p>${x.name} · ${inv.channel} to ${esc(inv.to)}</p><p>No access until the recipient accepts.</p>${btn("Open as " + (inv.fromFirm ? "client" : "CA"), "reviewAccess(" + i + ")")}${btn("Cancel invitation", "endInvite(" + i + ',"cancelled")', true)}`,
  );
}
function reviewAccess(i) {
  const x = books[i],
    inv = x.invitation;
  if (x.access !== "pending") return;
  openBox(
    inv.channel + " invitation",
    `<div class="${inv.channel === "WhatsApp" ? "chat" : "mail"}"><div class="bubble"><small>Simulated · ${esc(inv.to)}</small><b>${inv.fromFirm ? firmName : x.name}</b><p>${inv.fromFirm ? "Please join " + suvaraWordmark + " and authorize our firm to manage " + x.name + "." : "Please manage my book, " + x.name + ", on " + suvaraWordmark + "."}</p></div></div>
 ${line("Book", x.name)}${line("Account", x.created === false ? "Create new" : "Use existing")}
 ${scopes}<form onsubmit="acceptAccess(event,${i})"><label class="check"><input type="checkbox" required>I agree to this book’s access terms as ${inv.fromFirm ? "the client" : "the CA"}.</label><button class="btn">${x.created === false ? "Create book and accept" : "Accept invitation"}</button></form>
 ${btn("Decline", "endInvite(" + i + ',"declined")', true)}`,
  );
}
function acceptAccess(e, i) {
  e.preventDefault();
  const x = books[i];
  if (x.access !== "pending") return;
  x.created = true;
  x.access = "active";
  if (view === "solo" && i === 2) return solo.open(true);
  if (x.invitation.fromFirm) openBook(i);
  else practiceGo("ca", i, 0);
  openBox(
    "Book connected",
    `<p>${firmName} can now manage ${x.name}. ${x.imported ? "Existing records are ready for review." : "Import a sample statement to begin."}</p>${btn(x.invitation.fromFirm ? "Open my book" : "Open client book", "modal.close()")}`,
  );
}
function endInvite(i, result) {
  const x = books[i];
  if (x.access !== "pending") return;
  x.access = "private";
  if (client) go(0);
  else practiceGo("firm");
  openBox(
    "Invitation " + result,
    "<p>No book access was granted.</p>" + btn("Done", "modal.close()"),
  );
}
function pendingList() {
  const rows = books
    .map((x, i) =>
      x.access === "pending"
        ? row(
            x.name,
            (x.invitation.fromFirm
              ? "Sent · Awaiting client"
              : "Received · Review request") +
              " · " +
              x.invitation.channel,
            x.invitation.fromFirm
              ? "invitationStatus(" + i + ")"
              : "reviewAccess(" + i + ")",
            "",
            "Inbox",
          )
        : "",
    )
    .join("");
  return rows ? '<div class="card"><h2>Invitations</h2>' + rows + "</div>" : "";
}
function accessPanel() {
  if (client.access === "pending") {
    const inbound = client.invitation.fromFirm;
    return row(
      firmName,
      inbound ? "Review invitation" : "Invitation pending",
      inbound
        ? "reviewAccess(" + index + ")"
        : "invitationStatus(" + index + ")",
      "",
      "Inbox",
    );
  }
  if (!linked(client))
    return row(
      "Invite your CA",
      "Share only this book with your accountant",
      "inviteForm(false)",
      "",
      "Briefcase",
    );
  return row(firmName, "Manage access", "manageAccess()", "", "Briefcase");
}
function manageAccess() {
  openBox(
    "Accountant access",
    `<b>${client.name}</b>${scopes}<small>Removing the firm preserves your records. Previously exported files cannot be recalled.</small>${btn("Revoke access", "revokeAccess()")}`,
  );
}
function revokeAccess() {
  if (client.february) {
    client.february.question = "";
    client.february.response = "";
  }
  client.access = "private";
  for (const j of periodJobs(index)) j.archived = true;
  for (const m of staff)
    if (m.grants.delete(index))
      auditTeam(m, "Client revoked access · " + client.name);
  for (const x of client.items) {
    if ([1, 4].includes(x.stage)) {
      x.stage = x.stage === 1 ? 0 : 7;
      x.reason = "Engagement ended. Review before reissuing.";
      x.log.push("Access revoked. Pending request cancelled.");
    }
  }
  go(0);
  notify("Accountant access removed");
}
