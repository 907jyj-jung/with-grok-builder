const state = {
  sessionId: null,
  selectedCandidateId: null,
  recommendation: null,
  mediaRecorder: null,
  chunks: [],
};

const els = {
  mockToggle: document.getElementById("mockToggle"),
  micBtn: document.getElementById("micBtn"),
  audioInput: document.getElementById("audioInput"),
  fileInput: document.getElementById("fileInput"),
  transcript: document.getElementById("transcript"),
  fileList: document.getElementById("fileList"),
  recommendBtn: document.getElementById("recommendBtn"),
  status: document.getElementById("status"),
  goalBox: document.getElementById("goalBox"),
  cards: document.getElementById("cards"),
  toolBox: document.getElementById("toolBox"),
  feedback: document.getElementById("feedback"),
  approveBtn: document.getElementById("approveBtn"),
  rejectBtn: document.getElementById("rejectBtn"),
  generateBtn: document.getElementById("generateBtn"),
  result: document.getElementById("result"),
};

function setStatus(message) {
  els.status.textContent = message;
}

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

async function ensureSession() {
  if (state.sessionId) return state.sessionId;
  const data = await api("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mock: els.mockToggle.checked }),
  });
  state.sessionId = data.session.id;
  setStatus(`Session ${state.sessionId.slice(0, 8)}… ready (mock=${data.session.mock})`);
  return state.sessionId;
}

els.mockToggle.addEventListener("change", () => {
  state.sessionId = null;
  state.selectedCandidateId = null;
  state.recommendation = null;
  els.cards.innerHTML = "";
  els.goalBox.classList.add("hidden");
  els.toolBox.innerHTML = `<p class="muted">Select a recommendation to inspect permissions.</p>`;
  els.approveBtn.disabled = true;
  els.rejectBtn.disabled = true;
  els.generateBtn.disabled = true;
  els.result.classList.add("hidden");
  setStatus("Mock toggle changed — next action starts a fresh session.");
});

els.micBtn.addEventListener("click", async () => {
  try {
    if (state.mediaRecorder?.state === "recording") {
      state.mediaRecorder.stop();
      els.micBtn.textContent = "Start microphone";
      return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.chunks = [];
    state.mediaRecorder = new MediaRecorder(stream);
    state.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) state.chunks.push(event.data);
    };
    state.mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(state.chunks, { type: "audio/webm" });
      await uploadAudio(blob, "microphone.webm", "microphone");
    };
    state.mediaRecorder.start();
    els.micBtn.textContent = "Stop & transcribe";
    setStatus("Recording… click again to stop.");
  } catch (error) {
    setStatus(error.message);
  }
});

els.audioInput.addEventListener("change", async () => {
  const file = els.audioInput.files?.[0];
  if (!file) return;
  await uploadAudio(file, file.name, "upload");
});

async function uploadAudio(fileOrBlob, filename, source) {
  try {
    const id = await ensureSession();
    const body = new FormData();
    body.append("audio", fileOrBlob, filename);
    body.append("source", source);
    const data = await api(`/api/sessions/${id}/transcript`, {
      method: "POST",
      body,
    });
    els.transcript.value = data.session.transcript?.text || "";
    setStatus(`Transcript ready via ${data.session.transcript?.provider || "unknown"} STT.`);
  } catch (error) {
    setStatus(error.message);
  }
}

els.fileInput.addEventListener("change", async () => {
  try {
    const files = [...(els.fileInput.files || [])];
    if (!files.length) return;
    const id = await ensureSession();
    const body = new FormData();
    for (const file of files) body.append("files", file);
    const data = await api(`/api/sessions/${id}/files`, { method: "POST", body });
    els.fileList.innerHTML = data.session.files
      .map((file) => `<li>${escapeHtml(file.originalName)}</li>`)
      .join("");
    setStatus(`Attached ${data.session.files.length} file(s).`);
  } catch (error) {
    setStatus(error.message);
  }
});

els.recommendBtn.addEventListener("click", async () => {
  try {
    const id = await ensureSession();
    if (els.transcript.value.trim()) {
      await api(`/api/sessions/${id}/transcript`, {
        method: "POST",
        body: (() => {
          const body = new FormData();
          body.append("text", els.transcript.value.trim());
          return body;
        })(),
      });
    }
    setStatus("Asking Grok for bot recommendations…");
    const data = await api(`/api/sessions/${id}/recommend`, { method: "POST" });
    renderRecommendation(data.session.recommendation);
    els.approveBtn.disabled = false;
    els.rejectBtn.disabled = false;
    els.generateBtn.disabled = true;
    setStatus("Recommendations ready. Review permissions before approving.");
  } catch (error) {
    setStatus(error.message);
  }
});

function renderRecommendation(recommendation) {
  state.recommendation = recommendation;
  state.selectedCandidateId = recommendation.candidates[0]?.id || null;
  els.goalBox.classList.remove("hidden");
  els.goalBox.innerHTML = `<strong>Goal:</strong> ${escapeHtml(recommendation.userGoal)}<br/><span class="muted">${escapeHtml(recommendation.contextNotes)}</span>`;
  els.cards.innerHTML = recommendation.candidates
    .map((candidate) => {
      const selected = candidate.id === state.selectedCandidateId ? "selected" : "";
      return `<button class="card ${selected}" type="button" data-id="${escapeHtml(candidate.id)}">
        <h3>${escapeHtml(candidate.name)}</h3>
        <div class="role">${escapeHtml(candidate.role)}</div>
        <p>${escapeHtml(candidate.summary)}</p>
      </button>`;
    })
    .join("");
  [...els.cards.querySelectorAll(".card")].forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedCandidateId = card.dataset.id;
      renderRecommendation(recommendation);
    });
  });
  renderTools();
}

function renderTools() {
  const candidate = state.recommendation?.candidates.find(
    (item) => item.id === state.selectedCandidateId,
  );
  if (!candidate) return;
  els.toolBox.innerHTML = `
    <p><strong>${escapeHtml(candidate.name)}</strong> permissions</p>
    ${candidate.requiredTools
      .map(
        (tool) => `<label>
          <input type="checkbox" data-tool-id="${escapeHtml(tool.id)}" checked />
          <span><strong>${escapeHtml(tool.label)}</strong> <span class="risk">${escapeHtml(tool.risk)}</span><br/>${escapeHtml(tool.description)}</span>
        </label>`,
      )
      .join("")}
    <p class="muted">Risks: ${candidate.risks.map(escapeHtml).join(" · ")}</p>
  `;
}

els.approveBtn.addEventListener("click", async () => {
  try {
    const id = await ensureSession();
    const acceptedToolIds = [...els.toolBox.querySelectorAll("input[type=checkbox]:checked")].map(
      (input) => input.dataset.toolId,
    );
    await api(`/api/sessions/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidateId: state.selectedCandidateId,
        acceptedToolIds,
        explicitApproval: true,
      }),
    });
    els.generateBtn.disabled = false;
    setStatus("Approved. You can now generate the scaffold.");
  } catch (error) {
    setStatus(error.message);
  }
});

els.rejectBtn.addEventListener("click", async () => {
  try {
    const id = await ensureSession();
    const feedback = els.feedback.value.trim();
    await api(`/api/sessions/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback }),
    });
    els.generateBtn.disabled = true;
    if (feedback) {
      setStatus("Revision requested. Click analyze again for a new recommendation.");
    } else {
      setStatus("Rejected. Generation remains locked.");
    }
  } catch (error) {
    setStatus(error.message);
  }
});

els.generateBtn.addEventListener("click", async () => {
  try {
    const id = await ensureSession();
    const data = await api(`/api/sessions/${id}/generate`, { method: "POST" });
    els.result.classList.remove("hidden");
    els.result.textContent = JSON.stringify(data.result, null, 2);
    setStatus(`Scaffold written to ${data.result.outputDir}`);
  } catch (error) {
    setStatus(error.message);
  }
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

setStatus("Ready. Mock mode is on by default for key-free demos.");
