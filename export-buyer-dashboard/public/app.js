const leadTable = document.getElementById("leadTable");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const dialog = document.getElementById("leadDialog");
const leadForm = document.getElementById("leadForm");
const formMessage = document.getElementById("formMessage");

let currentLeads = [];

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function buyerPill(category) {
  const isB2B = category.toLowerCase().includes("b2b");
  return `<span class="pill ${isB2B ? "b2b" : "review"}">${escapeHtml(category)}</span>`;
}

function renderRows(leads) {
  if (!leads.length) {
    leadTable.innerHTML = '<tr><td colspan="6" class="empty-state">No matching leads. Try another search or add a prospect.</td></tr>';
    return;
  }

  leadTable.innerHTML = leads.map(lead => `
    <tr>
      <td><span class="company-name">${escapeHtml(lead.company)}</span><span class="contact-name">${escapeHtml(lead.contactName || "Contact not added")} · ${escapeHtml(lead.role || "Role unknown")}</span></td>
      <td><span class="location">${escapeHtml([lead.city, lead.state, lead.country].filter(Boolean).join(", ") || "Location not added")}</span></td>
      <td>${buyerPill(lead.category)}</td>
      <td><span class="pill demo">${escapeHtml(lead.emailStatus)}</span></td>
      <td>
        <select class="status-select" data-status-id="${escapeHtml(lead.id)}" aria-label="Outreach status for ${escapeHtml(lead.company)}">
          ${["Not contacted","Email drafted","Replied","Interested","Not interested"].map(status => `<option ${lead.outreachStatus === status ? "selected" : ""}>${status}</option>`).join("")}
        </select>
      </td>
      <td><div class="row-actions"><button class="icon-btn" data-email-id="${escapeHtml(lead.id)}" title="Prepare email draft" aria-label="Prepare email draft">↗</button><button class="icon-btn" data-delete-id="${escapeHtml(lead.id)}" title="Delete lead" aria-label="Delete lead">×</button></div></td>
    </tr>
  `).join("");
}

async function loadLeads() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
  if (statusFilter.value) params.set("status", statusFilter.value);
  const result = await api(`/api/leads?${params.toString()}`);
  currentLeads = result.leads;
  renderRows(currentLeads);
  document.getElementById("resultCount").textContent = `${result.total} matching lead(s)`;
}

async function loadStats() {
  const stats = await api("/api/stats");
  document.getElementById("totalStat").textContent = stats.total;
  document.getElementById("b2bStat").textContent = stats.b2b;
  document.getElementById("verifiedStat").textContent = stats.reviewed;
  document.getElementById("contactedStat").textContent = stats.contacted;
}

async function refresh() {
  try {
    await Promise.all([loadLeads(), loadStats()]);
  } catch (error) {
    leadTable.innerHTML = `<tr><td colspan="6" class="empty-state">${escapeHtml(error.message)} Start the server and refresh.</td></tr>`;
  }
}

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadLeads, 180);
});
statusFilter.addEventListener("change", loadLeads);

document.getElementById("addLeadBtn").addEventListener("click", () => {
  formMessage.textContent = "";
  dialog.showModal();
});
document.getElementById("closeDialog").addEventListener("click", () => dialog.close());
document.getElementById("cancelDialog").addEventListener("click", () => dialog.close());

leadForm.addEventListener("submit", async event => {
  event.preventDefault();
  formMessage.textContent = "";
  const formData = Object.fromEntries(new FormData(leadForm).entries());
  try {
    await api("/api/leads", { method: "POST", body: JSON.stringify(formData) });
    leadForm.reset();
    dialog.close();
    await refresh();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

leadTable.addEventListener("change", async event => {
  const select = event.target.closest("[data-status-id]");
  if (!select) return;
  try {
    await api(`/api/leads/${encodeURIComponent(select.dataset.statusId)}/outreach`, {
      method: "PATCH",
      body: JSON.stringify({ status: select.value })
    });
    await refresh();
  } catch (error) {
    alert(error.message);
  }
});

leadTable.addEventListener("click", async event => {
  const emailButton = event.target.closest("[data-email-id]");
  const deleteButton = event.target.closest("[data-delete-id]");

  if (emailButton) {
    const lead = currentLeads.find(item => item.id === emailButton.dataset.emailId);
    if (!lead) return;
    const subject = encodeURIComponent("Product enquiry — singing bowls");
    const body = encodeURIComponent(
      `Hello ${lead.contactName || "there"},\n\nI am reaching out to introduce our singing bowl collection. I noticed your business works in the wellness / home decor space and thought this may be relevant to your product range.\n\nWould you be open to reviewing our product catalogue and discussing whether there may be a fit?\n\nBest regards,\n[Your name]\n[Your company]`
    );
    try {
      await api(`/api/leads/${encodeURIComponent(lead.id)}/outreach`, {
        method: "PATCH", body: JSON.stringify({ status: "Email drafted" })
      });
      await refresh();
      window.location.href = `mailto:${encodeURIComponent(lead.email)}?subject=${subject}&body=${body}`;
    } catch (error) {
      alert(error.message);
    }
  }

  if (deleteButton) {
    const lead = currentLeads.find(item => item.id === deleteButton.dataset.deleteId);
    if (!lead || !confirm(`Delete the lead for ${lead.company}?`)) return;
    try {
      await api(`/api/leads/${encodeURIComponent(lead.id)}`, { method: "DELETE" });
      await refresh();
    } catch (error) {
      alert(error.message);
    }
  }
});

document.getElementById("exportBtn").addEventListener("click", () => {
  const columns = ["company","contactName","role","email","phone","website","city","state","country","source","product","category","emailStatus","outreachStatus","notes"];
  const quote = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [columns.join(","), ...currentLeads.map(lead => columns.map(key => quote(lead[key])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "export-buyer-leads.csv";
  link.click();
  URL.revokeObjectURL(url);
});

refresh();
