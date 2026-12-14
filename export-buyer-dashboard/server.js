const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "leads.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const demoLeads = [
  {
    id: "demo-001",
    company: "Demo Wellness Imports",
    contactName: "Alex Morgan",
    role: "Purchasing Manager",
    email: "alex@demo-wellness.example",
    phone: "+1 000 555 0101",
    website: "https://demo-wellness.example",
    city: "Houston",
    state: "Texas",
    country: "United States",
    source: "Demo dataset",
    product: "Singing bowls",
    category: "B2B buyer",
    emailStatus: "Demo only — not verified",
    outreachStatus: "Not contacted",
    notes: "Fictional sample record. Replace with a researched business."
  },
  {
    id: "demo-002",
    company: "Sample Harmony Retail",
    contactName: "Taylor Reed",
    role: "Store Manager",
    email: "hello@harmony-retail.example",
    phone: "+1 000 555 0102",
    website: "https://harmony-retail.example",
    city: "Houston",
    state: "Texas",
    country: "United States",
    source: "Demo dataset",
    product: "Meditation accessories",
    category: "Potential B2B buyer",
    emailStatus: "Demo only — not verified",
    outreachStatus: "Not contacted",
    notes: "Fictional sample record for UI demonstration."
  },
  {
    id: "demo-003",
    company: "Example Sound & Wellness",
    contactName: "Jordan Lee",
    role: "Owner",
    email: "contact@sound-wellness.example",
    phone: "+1 000 555 0103",
    website: "https://sound-wellness.example",
    city: "Austin",
    state: "Texas",
    country: "United States",
    source: "Demo dataset",
    product: "Sound healing products",
    category: "Potential B2B buyer",
    emailStatus: "Demo only — not verified",
    outreachStatus: "Not contacted",
    notes: "Fictional sample record. City differs from target to demonstrate filtering."
  },
  {
    id: "demo-004",
    company: "Demo Global Trading",
    contactName: "Casey Patel",
    role: "Import Coordinator",
    email: "buyers@demo-global.example",
    phone: "+1 000 555 0104",
    website: "https://demo-global.example",
    city: "Houston",
    state: "Texas",
    country: "United States",
    source: "Demo dataset",
    product: "Home decor and gifts",
    category: "B2B buyer",
    emailStatus: "Demo only — not verified",
    outreachStatus: "Not contacted",
    notes: "Fictional sample record for import-buyer workflow."
  },
  {
    id: "demo-005",
    company: "Sample Mindful Living",
    contactName: "Riley Chen",
    role: "Category Buyer",
    email: "riley@mindful-living.example",
    phone: "+1 000 555 0105",
    website: "https://mindful-living.example",
    city: "Dallas",
    state: "Texas",
    country: "United States",
    source: "Demo dataset",
    product: "Meditation and wellness",
    category: "Potential B2B buyer",
    emailStatus: "Demo only — not verified",
    outreachStatus: "Not contacted",
    notes: "Fictional sample record. Use as a filtering example."
  },
  {
    id: "demo-006",
    company: "Example Personal Shopper",
    contactName: "Sam Example",
    role: "Individual",
    email: "sam@individual-example.example",
    phone: "",
    website: "",
    city: "Houston",
    state: "Texas",
    country: "United States",
    source: "Demo dataset",
    product: "Personal purchase",
    category: "Not a business buyer",
    emailStatus: "Demo only — not verified",
    outreachStatus: "Not contacted",
    notes: "Fictional individual record to demonstrate lead classification."
  }
];

function ensureDataFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(demoLeads, null, 2));
  }
}

function readLeads() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeLeads(leads) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(leads, null, 2));
}

function normalizeDomain(website) {
  if (!website) return "";
  try {
    return new URL(website.startsWith("http") ? website : `https://${website}`)
      .hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return website.toLowerCase().trim().replace(/^www\./, "");
  }
}

function classifyLead(company, role, website, notes) {
  const text = [company, role, website, notes].join(" ").toLowerCase();
  const businessTerms = [
    "import", "wholesale", "distribut", "retail", "buyer",
    "purchas", "trading", "store", "shop", "business"
  ];
  return businessTerms.some(term => text.includes(term))
    ? "Potential B2B buyer"
    : "Needs manual review";
}

function isValidEmailFormat(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "Export Buyer Discovery Dashboard" });
});

app.get("/api/leads", (req, res) => {
  const leads = readLeads();
  const search = String(req.query.search || "").toLowerCase();
  const status = String(req.query.status || "").toLowerCase();

  const filtered = leads.filter(lead => {
    const searchable = [
      lead.company, lead.contactName, lead.role, lead.email,
      lead.city, lead.state, lead.country, lead.product, lead.category
    ].join(" ").toLowerCase();

    const matchesSearch = !search || searchable.includes(search);
    const matchesStatus = !status || lead.outreachStatus.toLowerCase() === status;
    return matchesSearch && matchesStatus;
  });

  res.json({ total: filtered.length, leads: filtered });
});

app.get("/api/stats", (_req, res) => {
  const leads = readLeads();
  res.json({
    total: leads.length,
    b2b: leads.filter(lead => lead.category.toLowerCase().includes("b2b")).length,
    reviewed: leads.filter(lead => lead.emailStatus === "Format looks valid").length,
    contacted: leads.filter(lead => lead.outreachStatus === "Email drafted").length
  });
});

app.post("/api/leads", (req, res) => {
  const body = req.body || {};
  const required = ["company", "email", "country"];

  for (const field of required) {
    if (!String(body[field] || "").trim()) {
      return res.status(400).json({ error: `${field} is required.` });
    }
  }

  const email = String(body.email).trim().toLowerCase();
  if (!isValidEmailFormat(email)) {
    return res.status(400).json({ error: "Enter an email address with a valid-looking format." });
  }

  const leads = readLeads();
  const domain = normalizeDomain(body.website);
  const duplicate = leads.find(lead =>
    lead.email.toLowerCase() === email ||
    (domain && normalizeDomain(lead.website) === domain)
  );

  if (duplicate) {
    return res.status(409).json({
      error: "Possible duplicate found. The email address or website domain already exists.",
      duplicateCompany: duplicate.company
    });
  }

  const lead = {
    id: crypto.randomUUID(),
    company: String(body.company).trim(),
    contactName: String(body.contactName || "").trim(),
    role: String(body.role || "").trim(),
    email,
    phone: String(body.phone || "").trim(),
    website: String(body.website || "").trim(),
    city: String(body.city || "").trim(),
    state: String(body.state || "").trim(),
    country: String(body.country).trim(),
    source: String(body.source || "Manually added").trim(),
    product: String(body.product || "Singing bowls").trim(),
    category: classifyLead(body.company, body.role, body.website, body.notes),
    emailStatus: "Format looks valid",
    outreachStatus: "Not contacted",
    notes: String(body.notes || "").trim()
  };

  leads.unshift(lead);
  writeLeads(leads);
  res.status(201).json({ message: "Lead added.", lead });
});

app.patch("/api/leads/:id/outreach", (req, res) => {
  const allowed = ["Not contacted", "Email drafted", "Replied", "Interested", "Not interested"];
  const nextStatus = String((req.body || {}).status || "");
  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({ error: "Unsupported outreach status." });
  }

  const leads = readLeads();
  const lead = leads.find(item => item.id === req.params.id);
  if (!lead) return res.status(404).json({ error: "Lead not found." });

  lead.outreachStatus = nextStatus;
  writeLeads(leads);
  res.json({ message: "Outreach status updated.", lead });
});

app.delete("/api/leads/:id", (req, res) => {
  const leads = readLeads();
  const nextLeads = leads.filter(lead => lead.id !== req.params.id);
  if (nextLeads.length === leads.length) {
    return res.status(404).json({ error: "Lead not found." });
  }
  writeLeads(nextLeads);
  res.json({ message: "Lead deleted." });
});

app.listen(PORT, () => {
  ensureDataFile();
  console.log(`Export Buyer Dashboard running at http://localhost:${PORT}`);
});
