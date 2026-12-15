// Admin "AI requests" tab: run public-source research (admin only), review drafts, publish after human verification.
const V = "https://www.gstatic.com/firebasejs/10.12.2/";
const cfg = window.FIREBASE_CONFIG, root = document.querySelector("#ai-root");
if (!cfg?.projectId || !root) throw new Error("AI admin panel unavailable");

const [{ initializeApp, getApps }, { getAuth, onAuthStateChanged }, F, { getFunctions, httpsCallable }] = await Promise.all([
  import(V + "firebase-app.js"), import(V + "firebase-auth.js"),
  import(V + "firebase-firestore.js"), import(V + "firebase-functions.js")
]);

// Use the DEFAULT app by name (reporter.js creates a second app called "reporter").
const app = getApps().find(a => a.name === "[DEFAULT]") || initializeApp(cfg);
const auth = getAuth(app), db = F.getFirestore(app), fns = getFunctions(app, "asia-south1");
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
// Same id format as admin.js, so the same person never gets two documents.
const pid = n => encodeURIComponent(n).replace(/%/g, "_").slice(0, 150);
const https = u => typeof u === "string" && /^https:\/\//i.test(u);
const DEFAULT_INTRO = "Admin-reviewed public professional information. See cited sources below.";

// ---------- research form ----------
const nameIn = el("input", { type: "text", maxLength: 120, placeholder: "Public / professional name" });
const ctxIn = el("textarea", { rows: 3, maxLength: 1000, placeholder: "Context to tell same-name people apart (profession, country, known public work)" });
const runBtn = el("button", { className: "go", type: "button", textContent: "Research public sources" });
const runMsg = el("p", { role: "status" });
const latest = el("div");
const form = el("div", { className: "panel" },
  el("h3", { textContent: "New research" }),
  el("p", { textContent: "Public figures only. No private addresses, phone numbers, private accounts, health, family or financial details. Results are drafts, never proof." }),
  el("label", {}, "Name", nameIn), el("label", {}, "Context (optional)", ctxIn),
  el("div", { className: "ab" }, runBtn), runMsg, latest);
const list = el("div", { id: "ai-requests" }, el("p", { textContent: "Loading requests…" }));
root.replaceChildren(
  el("p", { className: "panel warning", textContent: "Check every claim and open every source before publishing. Nothing is public until you approve it." }),
  form, el("h3", { textContent: "Requests" }), list);

// Google requires the Search suggestions to be shown as returned. A sandboxed iframe keeps that HTML away from this page.
function suggestionsFrame(html) {
  if (!html) return el("p", { className: "muted", textContent: "No Google Search suggestions were returned." });
  const f = el("iframe", { title: "Google Search suggestions", referrerPolicy: "no-referrer" });
  f.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
  f.srcdoc = '<base target="_blank">' + html;
  return f;
}

runBtn.onclick = async () => {
  const name = nameIn.value.trim(), context = ctxIn.value.trim();
  if (name.length < 2) { runMsg.textContent = "Enter a name first."; return; }
  runBtn.disabled = true; runBtn.textContent = "Researching…"; runMsg.textContent = "Searching public sources. This can take up to a minute.";
  try {
    const res = (await httpsCallable(fns, "researchPerson", { timeout: 100000 })({ name, context })).data || {};
    latest.replaceChildren(el("h4", { textContent: "Google Search suggestions" }), suggestionsFrame(res.searchSuggestionsHtml));
    runMsg.textContent = "Draft saved as a pending request below. Nothing is published.";
    nameIn.value = ""; ctxIn.value = "";
  } catch (e) {
    console.error(e);
    runMsg.textContent = "Research failed: " + (e.message || e.code || "unknown error");
  } finally { runBtn.disabled = false; runBtn.textContent = "Research public sources"; }
};

// ---------- request list ----------
let stop = null;
onAuthStateChanged(auth, user => {
  if (stop) { stop(); stop = null; }
  runBtn.disabled = !user;
  if (!user) { list.replaceChildren(el("p", { textContent: "Sign in to review research requests." })); return; }
  stop = F.onSnapshot(F.collection(db, "researchRequests"), snap => {
    const order = { pending: 0, approved: 1, unpublished: 2, rejected: 3 };
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || (b.createdAt || 0) - (a.createdAt || 0));
    list.replaceChildren(...(docs.length ? docs.map(render) : [el("p", { textContent: "No research requests yet." })]));
  }, err => { list.replaceChildren(el("p", { textContent: "Could not load requests: " + err.message })); });
});

function render(r) {
  const status = r.status || "pending";
  const nameBox = el("input", { type: "text", value: r.name || "", maxLength: 120 });
  const text = el("textarea", { rows: 10, value: r.researchText || "" });
  text.setAttribute("aria-label", "Edit and verify profile text");
  const note = el("textarea", { rows: 2, placeholder: "Admin notes / corrections (optional)", value: r.adminNotes || "" });
  const links = el("div", { className: "sources" }, ...(Array.isArray(r.sources) ? r.sources : []).filter(s => s && https(s.url)).map(s => {
    const a = el("a", { textContent: (s.title || "Source") + " - " + s.url, href: s.url, target: "_blank", rel: "noopener noreferrer" });
    return a;
  }));
  const ok = el("input", { type: "checkbox" });
  const okLabel = el("label", { className: "chk" }, ok, "I opened every source and checked every claim");
  const approve = el("button", { className: "go", type: "button", textContent: "Approve & publish", disabled: true });
  const reject = el("button", { type: "button", textContent: "Reject" });
  const unpub = el("button", { type: "button", textContent: "Unpublish" });
  const fb = el("p", { role: "status" });
  ok.onchange = () => { approve.disabled = !ok.checked; };

  approve.onclick = async () => {
    approve.disabled = true;
    try {
      const name = nameBox.value.trim(), body = text.value.trim().slice(0, 12000);
      const sources = (r.sources || []).filter(s => s && https(s.url)).slice(0, 20).map(s => ({ title: String(s.title || "Source").slice(0, 200), url: s.url }));
      if (name.length < 2) throw Error("Enter the person's name.");
      if (!body) throw Error("Add verified profile text first.");
      if (!sources.length) throw Error("At least one https source is required.");

      // Reuse the existing person document (same name) so we never create a duplicate or wipe their article.
      const found = await F.getDocs(F.query(F.collection(db, "people"), F.where("name", "==", name)));
      const existing = found.docs[0] || (await F.getDoc(F.doc(db, "people", pid(name)))); // fall back to the standard id
      const ref = existing && existing.exists() ? existing.ref : F.doc(db, "people", pid(name));
      const old = existing && existing.exists() ? existing.data() : null;

      const data = { name, sources, verified: true, verificationStatus: "verified",
        verificationNote: note.value.trim().slice(0, 1000), publishedAt: Date.now(), researchRequestId: r.id };
      let summaryApplied = true;
      if (old && String(old.summaryText || "").trim() && old.summaryText !== body) {
        summaryApplied = confirm("This person already has a summary. Replace it with the AI text?\nOK = replace, Cancel = keep the old summary.");
      }
      if (summaryApplied) data.summaryText = body;
      if (!old || !String(old.intro || "").trim()) data.intro = DEFAULT_INTRO;

      const batch = F.writeBatch(db); // both writes succeed or neither does
      batch.set(ref, data, { mergeFields: Object.keys(data) });
      batch.update(F.doc(db, "researchRequests", r.id), { status: "approved", adminNotes: note.value.trim(), reviewedAt: Date.now(),
        publishedPersonId: ref.id, summaryApplied, introApplied: !!data.intro });
      await batch.commit();
      fb.textContent = "Published: person.html?id=" + encodeURIComponent(ref.id);
    } catch (e) { fb.textContent = "Publish failed: " + e.message; approve.disabled = !ok.checked; }
  };

  reject.onclick = async () => {
    if (!confirm("Reject this request?")) return;
    reject.disabled = true;
    try { await F.updateDoc(F.doc(db, "researchRequests", r.id), { status: "rejected", adminNotes: note.value.trim(), reviewedAt: Date.now() }); }
    catch (e) { fb.textContent = "Could not reject: " + e.message; reject.disabled = false; }
  };

  unpub.onclick = async () => {
    if (!confirm("Unpublish this profile? Sources are removed, and the AI summary too if it was applied.")) return;
    unpub.disabled = true;
    try {
      const batch = F.writeBatch(db), pref = F.doc(db, "people", r.publishedPersonId);
      const upd = { verified: false, verificationStatus: "unpublished", sources: F.deleteField() };
      if (r.summaryApplied) upd.summaryText = F.deleteField();
      if (r.introApplied) upd.intro = F.deleteField();
      batch.update(pref, upd);
      batch.update(F.doc(db, "researchRequests", r.id), { status: "unpublished", reviewedAt: Date.now() });
      await batch.commit();
    } catch (e) { fb.textContent = "Could not unpublish: " + e.message; unpub.disabled = false; }
  };

  const open = status === "pending";
  const actions = el("div", { className: "ab" });
  if (open) actions.append(approve, reject);
  if (status === "approved" && r.publishedPersonId) {
    actions.append(el("a", { href: "person.html?id=" + encodeURIComponent(r.publishedPersonId), target: "_blank", rel: "noopener", textContent: "Open public page" }), unpub);
  }
  return el("article", { className: "panel" },
    el("h3", { textContent: r.name || "Unnamed person" }),
    el("p", {}, el("span", { className: "st st-" + status, textContent: status }), " ", r.createdBy ? "by " + r.createdBy : ""),
    el("p", { textContent: r.notes || "No distinguishing context supplied." }),
    ...(open ? [el("label", {}, "Name to publish", nameBox)] : []),
    el("h4", { textContent: open ? "Edit the public profile text" : "Profile text" }),
    Object.assign(text, { readOnly: !open }),
    el("h4", { textContent: "Sources - open and verify each one" }), links,
    ...(open ? [el("label", {}, "Admin notes", note), okLabel] : []),
    actions, fb);
}
