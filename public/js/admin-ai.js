
const V = "https://www.gstatic.com/firebasejs/10.12.2/";
const cfg = window.FIREBASE_CONFIG;
const root = document.querySelector("#ai-root");

if (!cfg?.projectId || !root) throw new Error("AI panel unavailable");

const [
  { initializeApp, getApps },
  { getAuth, onAuthStateChanged },
  F,
  { getFunctions, httpsCallable }
] = await Promise.all([
  import(V + "firebase-app.js"),
  import(V + "firebase-auth.js"),
  import(V + "firebase-firestore.js"),
  import(V + "firebase-functions.js")
]);

const app = getApps().find(a => a.name === "[DEFAULT]") || initializeApp(cfg);
const auth = getAuth(app);
const db = F.getFirestore(app);
const fns = getFunctions(app, "asia-south1");

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const nameIn = el("input", {
  placeholder: "Public professional name",
  maxLength: 120
});

const contextIn = el("textarea", {
  rows: 2,
  placeholder: "Profession, country or public work context",
  maxLength: 1000
});

const sourceIn = el("textarea", {
  rows: 8,
  placeholder: "Paste public source excerpts and HTTPS URLs here",
  maxLength: 12000
});

const runBtn = el("button", {
  className: "go",
  textContent: "Analyze with OpenRouter"
});

const message = el("p", { role: "status" });
const list = el("div", { id: "ai-requests" });

root.replaceChildren(
  el("div", { className: "panel" },
    el("h3", { textContent: "OpenRouter Free AI Research" }),
    el("p", {
      textContent: "Paste public source excerpts and links. AI cannot browse or open URLs in this version."
    }),
    el("label", {}, "Person name", nameIn),
    el("label", {}, "Identity context", contextIn),
    el("label", {}, "Source excerpts and HTTPS URLs", sourceIn),
    runBtn,
    message
  ),
  el("h3", { textContent: "Research requests" }),
  list
);

runBtn.onclick = async () => {
  const name = nameIn.value.trim();
  const context = contextIn.value.trim();
  const sourceMaterial = sourceIn.value.trim();

  if (name.length < 2 || sourceMaterial.length < 30) {
    message.textContent = "Enter a name and source material.";
    return;
  }

  runBtn.disabled = true;
  message.textContent = "Analyzing sources...";

  try {
    await httpsCallable(fns, "researchPerson", {
      timeout: 100000
    })({ name, context, sourceMaterial });

    message.textContent = "AI draft saved as pending. Verify all sources.";
    nameIn.value = "";
    contextIn.value = "";
    sourceIn.value = "";
  } catch (e) {
    message.textContent = "Error: " + (e.message || e.code);
  } finally {
    runBtn.disabled = false;
  }
};

const isHttps = url => {
  try { return new URL(url).protocol === "https:"; }
  catch (_) { return false; }
};

let unsubscribe;

onAuthStateChanged(auth, user => {
  if (unsubscribe) unsubscribe();

  if (!user) {
    list.textContent = "Admin login required.";
    return;
  }

  unsubscribe = F.onSnapshot(
    F.collection(db, "researchRequests"),
    snapshot => {
      const requests = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      list.replaceChildren(
        ...(requests.length
          ? requests.map(renderRequest)
          : [el("p", { textContent: "No requests yet." })])
      );
    },
    error => {
      list.textContent = "Unable to load requests: " + error.message;
    }
  );
});

function renderRequest(r) {
  const pending = r.status === "pending";

  const name = el("input", {
    value: r.name || "",
    maxLength: 120
  });

  const draft = el("textarea", {
    rows: 10,
    value: r.researchText || "",
    readOnly: !pending
  });

  const note = el("textarea", {
    rows: 2,
    placeholder: "Admin verification notes"
  });

  const sourceLinks = el("div", { className: "sources" });

  (r.sources || []).filter(s => isHttps(s.url)).forEach(s => {
    sourceLinks.append(el("a", {
      textContent: s.title + " — " + s.url,
      href: s.url,
      target: "_blank",
      rel: "noopener noreferrer"
    }));
  });

  const check = el("input", { type: "checkbox" });
  const approve = el("button", {
    className: "go",
    textContent: "Approve & publish",
    disabled: true
  });
  const reject = el("button", { textContent: "Reject" });
  const status = el("p", { role: "status" });

  check.onchange = () => {
    approve.disabled = !check.checked;
  };

  approve.onclick = async () => {
    approve.disabled = true;

    try {
      const personName = name.value.trim();
      const body = draft.value.trim();

      if (!personName || !body || !(r.sources || []).some(s => isHttps(s.url))) {
        throw Error("Name, profile and HTTPS source required.");
      }

      const personId = encodeURIComponent(personName)
        .replace(/%/g, "_").slice(0, 150);

      const personRef = F.doc(db, "people", personId);

      const batch = F.writeBatch(db);

      batch.set(personRef, {
        name: personName,
        summaryText: body,
        intro: "Admin-reviewed public professional information.",
        sources: r.sources.filter(s => isHttps(s.url)),
        verified: true,
        verificationStatus: "verified",
        verificationNote: note.value.trim(),
        publishedAt: Date.now(),
        researchRequestId: r.id
      }, { merge: true });

      batch.update(F.doc(db, "researchRequests", r.id), {
        status: "approved",
        adminNotes: note.value.trim(),
        reviewedAt: Date.now(),
        publishedPersonId: personId
      });

      await batch.commit();

      status.textContent =
        "Published. Page: person.html?id=" + encodeURIComponent(personId);

    } catch (e) {
      status.textContent = "Publish failed: " + e.message;
      approve.disabled = !check.checked;
    }
  };

  reject.onclick = async () => {
    if (!confirm("Reject this research request?")) return;

    reject.disabled = true;

    try {
      await F.updateDoc(
        F.doc(db, "researchRequests", r.id),
        {
          status: "rejected",
          adminNotes: note.value.trim(),
          reviewedAt: Date.now()
        }
      );
    } catch (e) {
      status.textContent = e.message;
      reject.disabled = false;
    }
  };

  const card = el("article", { className: "panel" },
    el("h3", { textContent: r.name || "Unknown" }),
    el("p", { textContent: "Status: " + (r.status || "pending") }),
    el("label", {}, "Name", name),
    el("h4", { textContent: "AI draft — verify before publishing" }),
    draft,
    el("h4", { textContent: "Sources" }),
    sourceLinks
  );

  if (pending) {
    card.append(
      el("label", {}, "Admin notes", note),
      el("label", {}, check, "I checked every source and claim"),
      approve,
      reject
    );
  }

  card.append(status);
  return card;
}
