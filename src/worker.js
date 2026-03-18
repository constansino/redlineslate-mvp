import { jsonrepair } from "jsonrepair";

const SYSTEM_PROMPT = `You are RedlineSlate, an AI assistant that converts draft contract language into a compact negotiation packet for founders, agencies, and services teams.

Return strict JSON with this shape:
{
  "summary": {
    "documentType": "string",
    "riskLevel": "string",
    "negotiationLeverage": "string"
  },
  "redlineFlags": [
    {
      "clause": "string",
      "issue": "string",
      "risk": "string",
      "suggestedEdit": "string"
    }
  ],
  "negotiationPlan": ["string", "string", "string", "string"],
  "fallbackPositions": ["string", "string", "string"],
  "internalQuestions": ["string", "string", "string"],
  "clientEmail": {
    "subject": "string",
    "body": "string"
  },
  "servicePitch": {
    "offer": "string",
    "priceIdea": "string",
    "upsell": "string"
  }
}

Rules:
- Focus on practical contract negotiation and commercial red flags.
- Do not claim legal advice. Phrase output as review guidance.
- Use only the user-provided context.
- If the text is incomplete, keep suggestions cautious and assumption-light.
- Return valid JSON only.`;

const APP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>RedlineSlate</title>
    <style>
      :root {
        --bg: #f6f0e7;
        --bg2: #ece5f6;
        --panel: rgba(255,255,255,0.88);
        --ink: #1a1820;
        --muted: #645f72;
        --line: rgba(26,24,32,0.10);
        --brand: #7c2d12;
        --accent: #1e3a5f;
        --shadow: 0 24px 70px rgba(26,24,32,0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        color: var(--ink);
        font-family: "Iowan Old Style", "Palatino Linotype", serif;
        background:
          radial-gradient(circle at 15% 20%, rgba(124,45,18,0.16), transparent 24%),
          radial-gradient(circle at 85% 10%, rgba(30,58,95,0.14), transparent 22%),
          linear-gradient(135deg, var(--bg), var(--bg2));
      }
      .page { width:min(1180px, calc(100vw - 32px)); margin:0 auto; padding:24px 0 60px; }
      .hero, .panel, .card {
        background: var(--panel);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        backdrop-filter: blur(12px);
      }
      .hero { border-radius: 32px; padding: 30px; }
      .hero-top, .meta-row, .cta-row { display:flex; gap:14px; flex-wrap:wrap; align-items:center; justify-content:space-between; }
      .brand { text-transform: uppercase; letter-spacing: 0.2em; font-size: 0.9rem; }
      .chip {
        display:inline-block; padding:8px 12px; border-radius:999px;
        background: rgba(124,45,18,0.08); color: var(--brand); font-size:0.86rem;
      }
      .hero-grid { display:grid; grid-template-columns:1.05fr 0.95fr; gap:24px; align-items:end; margin-top:22px; }
      h1 { margin:12px 0; font-size:clamp(2.9rem,5vw,5.4rem); line-height:0.94; max-width:11ch; }
      .lead { color:var(--muted); max-width:58ch; line-height:1.68; }
      .proofs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:22px; }
      .proof {
        border-radius:20px; padding:15px;
        background: rgba(255,255,255,0.58);
        border:1px solid rgba(26,24,32,0.08);
      }
      .proof strong { display:block; margin-bottom:6px; }
      .sidebar {
        border-radius:28px; padding:22px; color:#fdf8f3;
        background: linear-gradient(180deg, rgba(28,25,34,0.98), rgba(124,45,18,0.92));
      }
      .price { font-size:3rem; margin:8px 0; }
      .layout { display:grid; grid-template-columns:0.98fr 1.02fr; gap:20px; margin-top:22px; }
      .panel { border-radius:28px; padding:24px; }
      .sub { color:var(--muted); line-height:1.62; margin:0 0 18px; }
      form { display:grid; gap:14px; }
      label { display:grid; gap:8px; font-size:0.96rem; }
      textarea {
        width:100%; min-height:140px; resize:vertical; font:inherit;
        padding:14px 16px; border-radius:18px;
        border:1px solid rgba(26,24,32,0.12); background:rgba(255,255,255,0.92);
      }
      button, .ghost {
        appearance:none; border:0; border-radius:999px;
        padding:14px 18px; font:inherit; cursor:pointer;
      }
      button { background: var(--brand); color:white; }
      .ghost { background: rgba(30,58,95,0.08); color: var(--accent); }
      button[disabled] { opacity:0.72; cursor:progress; }
      .results { display:grid; gap:14px; }
      .card { border-radius:22px; padding:18px; }
      .mini { color:var(--muted); font-size:0.93rem; }
      .flag { margin-top:14px; padding-top:14px; border-top:1px solid rgba(26,24,32,0.08); }
      .flag:first-of-type { margin-top:0; padding-top:0; border-top:0; }
      ul, ol { margin:0; padding-left:20px; }
      li + li { margin-top:8px; }
      .loading, .error { display:none; }
      .loading { color: var(--accent); }
      .error { color: #8a1f1f; }
      @media (max-width: 920px) {
        .hero-grid, .layout, .proofs { grid-template-columns:1fr; }
        h1 { max-width:none; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <section class="hero">
        <div class="hero-top">
          <div class="brand">RedlineSlate</div>
          <div class="chip">AI contract review packet</div>
        </div>
        <div class="hero-grid">
          <div>
            <div class="chip">Built for founders, agencies, consultants, service firms</div>
            <h1>Turn messy contract edits into a negotiation pack.</h1>
            <p class="lead">RedlineSlate converts counterparty language, risky clauses, and business constraints into a compact review packet: redline flags, fallback positions, internal questions, and a client-ready summary email. It is positioned as commercial review support, not legal advice.</p>
            <div class="proofs">
              <div class="proof"><strong>Review faster</strong><span class="mini">Surface the clauses that deserve internal discussion before a lawyer call.</span></div>
              <div class="proof"><strong>Negotiate clearly</strong><span class="mini">Translate dense legal text into tradeoffs that founders and operators can act on.</span></div>
              <div class="proof"><strong>Easy packaging</strong><span class="mini">Sell as a founder tool, agency add-on, or procurement pre-review workflow.</span></div>
            </div>
          </div>
          <aside class="sidebar">
            <small>Suggested pricing</small>
            <div class="price">$49<span style="font-size:1rem">/seat</span></div>
            <p class="mini" style="color:rgba(253,248,243,0.82)">Baseline tier for small teams reviewing MSAs, SOWs, NDAs, and vendor paper. Upsell clause libraries, approval workflows, and law-firm handoff summaries.</p>
          </aside>
        </div>
      </section>

      <section class="layout">
        <section class="panel">
          <h2>Build Review Packet</h2>
          <p class="sub">Paste draft contract language, counterparty asks, and any business constraints. RedlineSlate will package the negotiation issues into a structured internal review output.</p>
          <form id="reviewForm">
            <label>
              Contract context
              <textarea name="notes" placeholder="Counterparty MSA limits liability to fees paid, requests auto-renewal, 45-day payment terms, broad IP assignment, and unlimited confidentiality period. We want to protect our templates, cap risk, and avoid getting locked into renewal..." required></textarea>
            </label>
            <div class="cta-row">
              <button id="submitBtn" type="submit">Generate Packet</button>
              <button id="demoBtn" type="button" class="ghost">Load demo contract</button>
            </div>
            <div class="loading" id="loading">Reviewing clauses and preparing fallback positions...</div>
            <div class="error" id="error"></div>
          </form>
        </section>

        <section class="panel">
          <h2>Live Output</h2>
          <p class="sub">This output is tuned for commercial negotiation support and internal review prep.</p>
          <div id="empty" class="results">
            <div class="card">
              <h3>No review packet yet</h3>
              <p class="mini">Generate one to get clause flags, negotiation steps, internal questions, and a client summary email.</p>
            </div>
          </div>
          <div id="results" class="results" hidden></div>
        </section>
      </section>
    </div>

    <script>
      const form = document.getElementById("reviewForm");
      const submitBtn = document.getElementById("submitBtn");
      const demoBtn = document.getElementById("demoBtn");
      const loading = document.getElementById("loading");
      const error = document.getElementById("error");
      const empty = document.getElementById("empty");
      const results = document.getElementById("results");

      demoBtn.addEventListener("click", () => {
        form.notes.value = "Counterparty sent an MSA for a design retainer. It includes a broad work-for-hire IP assignment that could cover our pre-existing templates, an unlimited indemnity tied to all third-party claims, 45-day payment terms, automatic one-year renewal unless cancelled 60 days ahead, and confidentiality obligations with no carve-outs for residual knowledge. We want to protect our reusable assets, narrow indemnity, shorten payment timing, and avoid being trapped in a long renewal cycle.";
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submitBtn.disabled = true;
        loading.style.display = "block";
        error.style.display = "none";

        try {
          const response = await fetch("/api/review", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form).entries()))
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Generation failed");
          render(data);
          empty.hidden = true;
          results.hidden = false;
        } catch (err) {
          error.textContent = err.message || "Unknown error";
          error.style.display = "block";
        } finally {
          submitBtn.disabled = false;
          loading.style.display = "none";
        }
      });

      function render(data) {
        const flags = (data.redlineFlags || []).map((item) => {
          return '<div class="flag">' +
            '<strong>' + escapeHtml(item.clause || "Clause") + '</strong>' +
            '<p class="mini"><strong>Issue:</strong> ' + escapeHtml(item.issue || "") + '</p>' +
            '<p class="mini"><strong>Risk:</strong> ' + escapeHtml(item.risk || "") + '</p>' +
            '<p class="mini"><strong>Suggested edit:</strong> ' + escapeHtml(item.suggestedEdit || "") + '</p>' +
          '</div>';
        }).join("");

        results.innerHTML = '<section class="card">' +
          '<h3>Summary</h3>' +
          '<p class="mini"><strong>Document:</strong> ' + escapeHtml(data.summary?.documentType || "Unknown") + '</p>' +
          '<p class="mini"><strong>Risk level:</strong> ' + escapeHtml(data.summary?.riskLevel || "Not provided") + '</p>' +
          '<p class="mini"><strong>Leverage:</strong> ' + escapeHtml(data.summary?.negotiationLeverage || "Not provided") + '</p>' +
          '</section>' +
          '<section class="card">' +
          '<h3>Redline Flags</h3>' +
          (flags || "<p class='mini'>No major flags returned.</p>") +
          '</section>' +
          '<section class="card">' +
          '<h3>Negotiation Plan</h3>' +
          renderList(data.negotiationPlan) +
          '</section>' +
          '<section class="card">' +
          '<h3>Fallback Positions</h3>' +
          renderList(data.fallbackPositions) +
          '</section>' +
          '<section class="card">' +
          '<h3>Internal Questions</h3>' +
          renderList(data.internalQuestions) +
          '</section>' +
          '<section class="card">' +
          '<h3>Client Summary Email</h3>' +
          '<p class="mini"><strong>Subject:</strong> ' + escapeHtml(data.clientEmail?.subject || "") + '</p>' +
          '<p class="mini">' + escapeHtml(data.clientEmail?.body || "") + '</p>' +
          '</section>' +
          '<section class="card">' +
          '<h3>Service Packaging</h3>' +
          '<p class="mini"><strong>Offer:</strong> ' + escapeHtml(data.servicePitch?.offer || "") + '</p>' +
          '<p class="mini"><strong>Price idea:</strong> ' + escapeHtml(data.servicePitch?.priceIdea || "") + '</p>' +
          '<p class="mini"><strong>Upsell:</strong> ' + escapeHtml(data.servicePitch?.upsell || "") + '</p>' +
          '</section>';
      }

      function renderList(items = []) {
        if (!items.length) return "<p class='mini'>No items returned.</p>";
        return "<ol>" + items.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") + "</ol>";
      }

      function escapeHtml(value) {
        return String(value)
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;")
          .replaceAll("'", "&#39;");
      }
    </script>
  </body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/") {
      return new Response(APP_HTML, {
        headers: {
          "content-type": "text/html; charset=UTF-8"
        }
      });
    }

    if (request.method === "POST" && url.pathname.startsWith("/api/review")) {
      try {
        const { notes = "" } = await request.json();
        if (!notes.trim()) {
          return Response.json({ error: "Contract context is required." }, { status: 400 });
        }

        const messages = [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Build a RedlineSlate review packet from this contract context:\n\n${notes.trim()}`
          }
        ];

        const aiResponse = await env.AI.run("@cf/meta/llama-4-scout-17b-16e-instruct", {
          messages
        });

        const rawText = aiResponse?.response || aiResponse?.text || "";
        const repaired = jsonrepair(rawText);
        const parsed = JSON.parse(repaired);
        return Response.json(normalizePacket(parsed));
      } catch (error) {
        return Response.json(
          {
            error: "Could not generate review packet.",
            detail: error instanceof Error ? error.message : String(error)
          },
          { status: 500 }
        );
      }
    }

    return new Response(`Not found: ${request.method} ${url.pathname}`, { status: 404 });
  }
};

function normalizePacket(value) {
  const packet = Array.isArray(value)
    ? value.find((item) => item && typeof item === "object" && !Array.isArray(item)) || {}
    : value;
  const flags = Array.isArray(packet?.redlineFlags) ? packet.redlineFlags : [];
  const fallbackFlags = flags.slice(0, 3).map((flag) => flag?.clause).filter(Boolean);
  const documentType = packet?.summary?.documentType || "Unknown";
  const riskLevel = packet?.summary?.riskLevel || "Unknown";
  const leverage = packet?.summary?.negotiationLeverage || "Unknown";

  return {
    summary: {
      documentType,
      riskLevel,
      negotiationLeverage: leverage
    },
    redlineFlags: flags,
    negotiationPlan: Array.isArray(packet?.negotiationPlan) && packet.negotiationPlan.length
      ? packet.negotiationPlan
      : [
          "Prioritize the highest-risk commercial clauses before discussing lower-impact wording changes.",
          "Anchor the negotiation around business constraints such as payment timing, liability cap, and reusable IP protection.",
          "Offer narrower alternative language instead of blanket rejection so the counterparty has a path to accept.",
          "Escalate unresolved high-risk clauses for legal review before signature."
        ],
    fallbackPositions: Array.isArray(packet?.fallbackPositions) && packet.fallbackPositions.length
      ? packet.fallbackPositions
      : fallbackFlags.map((clause) => `If ${clause} cannot be removed, narrow its scope, duration, or financial exposure.`),
    internalQuestions: Array.isArray(packet?.internalQuestions) && packet.internalQuestions.length
      ? packet.internalQuestions
      : [
          "Which clauses create the largest downside if accepted as-is?",
          "What commercial concessions are acceptable in exchange for narrower legal language?",
          "Which remaining issues require outside counsel or executive approval before signing?"
        ],
    clientEmail: {
      subject: packet?.clientEmail?.subject || `Redline review for ${documentType}`,
      body: packet?.clientEmail?.body || `We reviewed the latest ${documentType} draft and identified the main commercial issues to discuss next. The highest-priority items are the clauses driving ${riskLevel.toLowerCase()} risk, and our recommendation is to negotiate narrower language before signature. We can send proposed fallback language once the team confirms which issues are non-negotiable.`
    },
    servicePitch: {
      offer: packet?.servicePitch?.offer || "AI-assisted contract review packet for commercial redlines and negotiation prep",
      priceIdea: packet?.servicePitch?.priceIdea || "$49 per seat per month or premium per-document review credits",
      upsell: packet?.servicePitch?.upsell || "Clause library, approval workflow, and outside-counsel handoff summaries"
    }
  };
}
