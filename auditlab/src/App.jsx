import { useState } from "react";

const SECTIONS = ["overview", "website", "opportunities", "seo", "competitors", "pitch"];

const SECTION_META = {
  overview:      { label: "Business Intel",     icon: "◈", color: "#f59e0b" },
  website:       { label: "Site Analysis",      icon: "⬡", color: "#3b82f6" },
  opportunities: { label: "Revenue Gaps",       icon: "◆", color: "#10b981" },
  seo:           { label: "SEO Audit",          icon: "◎", color: "#8b5cf6" },
  competitors:   { label: "Competitor Intel",   icon: "◉", color: "#ef4444" },
  pitch:         { label: "Your Opening Pitch", icon: "▸", color: "#f59e0b" },
};

function ScoreRing({ score, color }) {
  const r = 28, c = 2 * Math.PI * r;
  const fill = (score / 100) * c;
  return (
    <svg width="72" height="72" style={{ transform: "rotate(-90deg)" }}>
      <circle cx="36" cy="36" r={r} fill="none" stroke="#1e1e2e" strokeWidth="6" />
      <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="6"
        strokeDasharray={`${fill} ${c}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 1s ease" }} />
      <text x="36" y="36" textAnchor="middle" dominantBaseline="middle"
        style={{ transform: "rotate(90deg) translate(0,-72px)", fill: "#e2e8f0", fontSize: "14px", fontWeight: 700, fontFamily: "monospace" }}>
        {score}
      </text>
    </svg>
  );
}

export default function AuditTool() {
  const [url, setUrl]         = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport]   = useState(null);
  const [error, setError]     = useState(null);
  const [active, setActive]   = useState("overview");
  const [phase, setPhase]     = useState("");
  const [copied, setCopied]   = useState(false);

  const phases = [
    "Fetching website content...",
    "Identifying business & contact person...",
    "Analysing site gaps & missing features...",
    "Scanning revenue opportunities...",
    "Running SEO audit...",
    "Researching competitors...",
    "Building your pitch...",
  ];

  function extractJSON(text) {
    // Try direct parse first
    try { return JSON.parse(text.trim()); } catch {}
    // Find first { and last } to extract JSON blob
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      try { return JSON.parse(text.slice(start, end + 1)); } catch {}
    }
    // Strip markdown fences
    const clean = text.replace(/```json|```/gi, "").trim();
    try { return JSON.parse(clean); } catch {}
    throw new Error("Could not parse JSON from response");
  }

  async function runAudit() {
    if (!url.trim()) return;
    setLoading(true); setReport(null); setError(null); setActive("overview");
    let pi = 0;
    setPhase(phases[0]);
    const interval = setInterval(() => { pi = Math.min(pi + 1, phases.length - 1); setPhase(phases[pi]); }, 3500);

    const prompt = `You are a sharp South African digital agency consultant doing deep intelligence research on a business before a sales conversation.

The URL provided is: ${url.trim()}

IMPORTANT: This URL might be a Linktree, social media profile, or minimal landing page — that's fine. Use it as a starting point, then search for the actual business by name to find their real website, Facebook page, Google listing, and any other online presence.

Use multiple web searches to:
1. Visit the URL and extract the business name, contact info, and any linked pages
2. Search Google for the business name to find their real website and Google Business profile
3. Find who runs the business (owner/manager name, phone, WhatsApp, email, Instagram)
4. Search for 3-4 direct competitors in the same city/area and industry
5. Assess their SEO visibility — do they appear for their main keywords?
6. Identify revenue streams they are NOT using but should be (courses, gift vouchers, online booking, product sales, loyalty programs, etc.)

Return ONLY a valid JSON object. Start your response with { and end with }. No markdown fences, no explanation before or after the JSON:

{
  "business": {
    "name": "Business name",
    "industry": "Industry type",
    "location": "City, Province, SA",
    "established": "Year or 'Unknown'",
    "contact": {
      "name": "Owner/manager name if findable, else 'Not publicly listed'",
      "role": "Their role",
      "email": "email if found",
      "phone": "phone if found",
      "whatsapp": "whatsapp number if found",
      "instagram": "@handle if found",
      "facebook": "page name if found"
    },
    "summary": "2-3 sentence honest overview of what this business is and how they currently operate online"
  },
  "website": {
    "score": 42,
    "positives": ["What works well on current site (2-4 items)"],
    "gaps": ["What is missing or broken (3-6 items)"],
    "missing_features": ["Specific features they should have: online booking, WhatsApp integration, portfolio gallery, blog, etc (4-6 items)"],
    "tech_notes": "Notes on what platform/tech they seem to be using"
  },
  "opportunities": [
    {
      "title": "Short punchy name for the opportunity",
      "description": "What it is and why it matters for THIS specific business",
      "estimated_value": "Realistic rand value this could add monthly e.g. R3,000–R8,000/mo",
      "effort": "low",
      "kicker": "The one sentence that makes them lean forward when you say this"
    }
  ],
  "seo": {
    "score": 28,
    "quick_wins": ["3-5 specific SEO improvements they can make"],
    "critical_issues": ["2-4 critical SEO problems hurting their visibility"],
    "keyword_gaps": ["5-8 keywords they should rank for but probably don't"],
    "google_presence": "Assessment of their Google Business, Maps, reviews situation"
  },
  "competitors": [
    {
      "name": "Competitor business name",
      "url": "their URL if found",
      "location": "area",
      "what_they_do_better": "honest assessment",
      "their_weakness": "where they fall short — our opening"
    }
  ],
  "pitch": {
    "contact_approach": "WhatsApp / Email / DM — which works best for this person",
    "opening_line": "The exact first sentence to say — specific to THEIR business, not generic",
    "subject_line": "If emailing, the subject line",
    "key_points": ["3 points to make in the conversation"],
    "what_not_to_say": "What to avoid saying to this type of business owner",
    "closing_offer": "A low-risk first offer to get them to say yes"
  }
}

Make it specific to this actual business. Do real research. Do not make up generic answers. The quality of this audit is what wins the client.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(import.meta.env.VITE_ANTHROPIC_KEY ? {
            "x-api-key": import.meta.env.VITE_ANTHROPIC_KEY,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-calls": "true",
          } : {}),
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 5000,
          tools: [{ type: "web_search_20250305", name: "web_search" }],
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const raw = await res.json();

      if (!raw.content || raw.error) {
        throw new Error(raw.error?.message || "API error");
      }

      // Collect all text blocks — web_search responses interleave tool_use and text
      const allText = (raw.content || [])
        .filter(b => b.type === "text")
        .map(b => b.text)
        .join("\n");

      if (!allText.trim()) throw new Error("Empty response");

      const parsed = extractJSON(allText);
      setReport(parsed);
    } catch (e) {
      setError(`Audit failed: ${e.message}. Try a direct business website URL instead of Linktree.`);
    } finally {
      clearInterval(interval);
      setLoading(false);
      setPhase("");
    }
  }

  function copyPitch() {
    if (!report?.pitch) return;
    const text = `Opening: ${report.pitch.opening_line}\n\nKey Points:\n${report.pitch.key_points.map((p,i) => `${i+1}. ${p}`).join("\n")}\n\nClosing Offer: ${report.pitch.closing_offer}`;
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  const s = {
    wrap: { minHeight: "100vh", background: "#07070f", fontFamily: "'DM Mono', 'Fira Code', monospace", color: "#e2e8f0", display: "flex", flexDirection: "column" },
    header: { borderBottom: "1px solid #1e1e2e", padding: "20px 32px", display: "flex", alignItems: "center", gap: "16px" },
    logo: { fontSize: "11px", letterSpacing: "0.3em", textTransform: "uppercase", color: "#f59e0b", fontWeight: 700 },
    inputRow: { padding: "32px", display: "flex", gap: "12px", alignItems: "stretch" },
    input: { flex: 1, background: "#0d0d1a", border: "1px solid #1e1e2e", color: "#e2e8f0", padding: "14px 20px", fontSize: "14px", fontFamily: "inherit", outline: "none", borderRadius: "4px", transition: "border-color 0.2s" },
    btn: { background: "#f59e0b", color: "#07070f", border: "none", padding: "14px 32px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", fontFamily: "inherit", borderRadius: "4px", whiteSpace: "nowrap" },
    loading: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "24px" },
    phaseText: { fontSize: "12px", color: "#f59e0b", letterSpacing: "0.1em", animation: "pulse 1.5s ease-in-out infinite" },
    main: { display: "flex", flex: 1, overflow: "hidden" },
    sidebar: { width: "200px", borderRight: "1px solid #1e1e2e", padding: "16px 0", flexShrink: 0 },
    navItem: (active, color) => ({ display: "flex", alignItems: "center", gap: "10px", padding: "12px 20px", cursor: "pointer", fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase", borderLeft: active ? `3px solid ${color}` : "3px solid transparent", color: active ? color : "#555a68", background: active ? "#0d0d1a" : "transparent", transition: "all 0.15s" }),
    content: { flex: 1, padding: "32px", overflowY: "auto" },
    card: (color) => ({ background: "#0d0d1a", border: `1px solid ${color}22`, borderRadius: "8px", padding: "24px", marginBottom: "16px" }),
    tag: (color) => ({ display: "inline-block", background: `${color}22`, color: color, border: `1px solid ${color}44`, borderRadius: "3px", padding: "2px 8px", fontSize: "10px", letterSpacing: "0.1em", textTransform: "uppercase", marginRight: "6px", marginBottom: "6px" }),
    sectionHead: (color) => ({ color: color, fontSize: "10px", letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }),
    h2: { color: "#e2e8f0", fontSize: "20px", fontWeight: 700, marginBottom: "8px", fontFamily: "inherit" },
    p: { color: "#64748b", fontSize: "13px", lineHeight: 1.7 },
    listItem: (color) => ({ display: "flex", gap: "10px", padding: "10px 0", borderBottom: "1px solid #1e1e2e", fontSize: "13px", color: "#94a3b8", lineHeight: 1.5 }),
    dot: (color) => ({ width: "6px", height: "6px", borderRadius: "50%", background: color, flexShrink: 0, marginTop: "6px" }),
    kicker: { background: "#f59e0b11", border: "1px solid #f59e0b33", borderRadius: "4px", padding: "10px 14px", fontSize: "12px", color: "#f59e0b", marginTop: "10px", fontStyle: "italic" },
    effortBadge: (e) => ({ display: "inline-block", background: e === "low" ? "#10b98122" : e === "medium" ? "#f59e0b22" : "#ef444422", color: e === "low" ? "#10b981" : e === "medium" ? "#f59e0b" : "#ef4444", border: `1px solid ${e === "low" ? "#10b98144" : e === "medium" ? "#f59e0b44" : "#ef444444"}`, borderRadius: "3px", padding: "2px 8px", fontSize: "10px", letterSpacing: "0.1em", textTransform: "uppercase" }),
    scoreRow: { display: "flex", gap: "24px", marginBottom: "24px", flexWrap: "wrap" },
    scoreBox: { display: "flex", alignItems: "center", gap: "12px" },
    scoreLabel: { fontSize: "11px", color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase" },
    scoreVal: (c) => ({ fontSize: "24px", fontWeight: 700, color: c }),
    pitchBox: { background: "#0a0a14", border: "1px solid #f59e0b44", borderRadius: "6px", padding: "20px", marginBottom: "16px" },
    pitchLabel: { fontSize: "10px", color: "#f59e0b", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: "8px" },
    pitchText: { fontSize: "14px", color: "#e2e8f0", lineHeight: 1.6 },
    copyBtn: { background: copied ? "#10b981" : "transparent", color: copied ? "#07070f" : "#f59e0b", border: "1px solid #f59e0b44", padding: "10px 20px", fontSize: "10px", letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", fontFamily: "inherit", borderRadius: "4px", marginTop: "8px", transition: "all 0.2s" },
  };

  const r = report;

  return (
    <div style={s.wrap}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes spin { to{transform:rotate(360deg)} }
        input:focus { border-color: #f59e0b !important; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #1e1e2e; border-radius: 2px; }
      `}</style>

      <div style={s.header}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b", flexShrink: 0 }} />
        <div style={s.logo}>AUDITLAB — Business Intelligence Tool</div>
        {report && <div style={{ marginLeft: "auto", fontSize: "11px", color: "#10b981" }}>✓ Audit complete — {report.business?.name}</div>}
      </div>

      <div style={s.inputRow}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
          <input
            style={s.input}
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") runAudit(); }}
            placeholder="Paste any URL — website, Linktree, Facebook page, Google Maps link..."
          />
          {url.includes("linktr.ee") && (
            <div style={{ fontSize: "11px", color: "#f59e0b", letterSpacing: "0.05em" }}>
              ⚡ Linktree detected — we'll search for their real business automatically
            </div>
          )}
        </div>
        <button style={{ ...s.btn, opacity: loading ? 0.5 : 1 }} onClick={runAudit} disabled={loading}>
          {loading ? "Researching..." : "Run Audit →"}
        </button>
      </div>

      {!loading && !report && !error && (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "16px", padding: "40px" }}>
          <div style={{ fontSize: "10px", color: "#1e1e2e", letterSpacing: "0.3em", textTransform: "uppercase" }}>◈ ◆ ◉ ◎ ▸</div>
          <div style={{ fontSize: "13px", color: "#334155", textAlign: "center", lineHeight: 1.7, maxWidth: "480px" }}>
            Paste a client's URL above. This tool will research their business in real time — finding contact details, site gaps, missing revenue streams, SEO issues, competitors, and building you an opening pitch.
          </div>
          <div style={{ display: "flex", gap: "12px", marginTop: "8px", flexWrap: "wrap", justifyContent: "center" }}>
            {["Contact Person", "Site Gaps", "Revenue Opportunities", "SEO Audit", "Competitors", "Your Pitch"].map(t => (
              <span key={t} style={s.tag("#f59e0b")}>{t}</span>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div style={s.loading}>
          <div style={{ width: 48, height: 48, border: "2px solid #1e1e2e", borderTop: "2px solid #f59e0b", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
          <div style={s.phaseText}>{phase}</div>
          <div style={{ fontSize: "11px", color: "#334155", letterSpacing: "0.1em" }}>Researching the web in real time...</div>
        </div>
      )}

      {error && (
        <div style={{ padding: "32px" }}>
          <div style={{ color: "#ef4444", fontSize: "13px", marginBottom: "12px" }}>⚠ {error}</div>
          <div style={{ fontSize: "12px", color: "#334155", lineHeight: 1.7 }}>
            Tips: Try their actual business website, Google Maps URL, or Facebook page. The tool searches around any URL to find the business.
          </div>
        </div>
      )}

      {report && (
        <div style={s.main}>
          {/* SIDEBAR */}
          <div style={s.sidebar}>
            {SECTIONS.map(sec => {
              const m = SECTION_META[sec];
              return (
                <div key={sec} style={s.navItem(active === sec, m.color)} onClick={() => setActive(sec)}>
                  <span>{m.icon}</span>
                  <span>{m.label}</span>
                </div>
              );
            })}
          </div>

          {/* CONTENT */}
          <div style={s.content}>

            {/* OVERVIEW */}
            {active === "overview" && r.business && (
              <div>
                <div style={s.sectionHead("#f59e0b")}><span>◈</span> Business Intelligence</div>
                <div style={s.h2}>{r.business.name}</div>
                <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
                  <span style={s.tag("#f59e0b")}>{r.business.industry}</span>
                  <span style={s.tag("#64748b")}>{r.business.location}</span>
                  {r.business.established !== "Unknown" && <span style={s.tag("#64748b")}>Est. {r.business.established}</span>}
                </div>
                <p style={{ ...s.p, marginBottom: "24px" }}>{r.business.summary}</p>

                <div style={s.card("#f59e0b")}>
                  <div style={{ fontSize: "10px", color: "#f59e0b", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: "16px" }}>◈ Contact — Who to Reach</div>
                  <div style={{ fontSize: "18px", color: "#e2e8f0", fontWeight: 700, marginBottom: "4px" }}>{r.business.contact.name}</div>
                  <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "16px" }}>{r.business.contact.role}</div>
                  {[
                    ["📱 WhatsApp", r.business.contact.whatsapp],
                    ["📞 Phone", r.business.contact.phone],
                    ["✉️ Email", r.business.contact.email],
                    ["📸 Instagram", r.business.contact.instagram],
                    ["👥 Facebook", r.business.contact.facebook],
                  ].filter(([,v]) => v && v !== "Not found" && v !== "Unknown").map(([l, v]) => (
                    <div key={l} style={{ display: "flex", gap: "12px", padding: "8px 0", borderTop: "1px solid #1e1e2e", fontSize: "13px" }}>
                      <span style={{ color: "#64748b", minWidth: "100px" }}>{l}</span>
                      <span style={{ color: "#e2e8f0" }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WEBSITE */}
            {active === "website" && r.website && (
              <div>
                <div style={s.sectionHead("#3b82f6")}><span>⬡</span> Website Analysis</div>
                <div style={s.scoreRow}>
                  <div style={s.scoreBox}>
                    <ScoreRing score={r.website.score} color="#3b82f6" />
                    <div><div style={s.scoreLabel}>Site Score</div><div style={s.scoreVal("#3b82f6")}>{r.website.score}/100</div></div>
                  </div>
                </div>
                {r.website.tech_notes && <p style={{ ...s.p, marginBottom: "20px", fontSize: "12px", background: "#0d0d1a", padding: "12px", borderRadius: "4px" }}>🛠 {r.website.tech_notes}</p>}

                <div style={s.card("#10b981")}>
                  <div style={{ fontSize: "10px", color: "#10b981", letterSpacing: "0.2em", marginBottom: "12px" }}>✓ What Works</div>
                  {(r.website.positives || []).map((item, i) => (
                    <div key={i} style={s.listItem("#10b981")}><div style={s.dot("#10b981")} />{item}</div>
                  ))}
                </div>

                <div style={s.card("#ef4444")}>
                  <div style={{ fontSize: "10px", color: "#ef4444", letterSpacing: "0.2em", marginBottom: "12px" }}>✗ Gaps & Problems</div>
                  {(r.website.gaps || []).map((item, i) => (
                    <div key={i} style={s.listItem("#ef4444")}><div style={s.dot("#ef4444")} />{item}</div>
                  ))}
                </div>

                <div style={s.card("#3b82f6")}>
                  <div style={{ fontSize: "10px", color: "#3b82f6", letterSpacing: "0.2em", marginBottom: "12px" }}>+ Missing Features to Build</div>
                  {(r.website.missing_features || []).map((item, i) => (
                    <div key={i} style={s.listItem("#3b82f6")}><div style={s.dot("#3b82f6")} />{item}</div>
                  ))}
                </div>
              </div>
            )}

            {/* OPPORTUNITIES */}
            {active === "opportunities" && r.opportunities && (
              <div>
                <div style={s.sectionHead("#10b981")}><span>◆</span> Revenue Gaps — Money They're Leaving Behind</div>
                {r.opportunities.map((opp, i) => (
                  <div key={i} style={s.card("#10b981")}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
                      <div style={{ fontSize: "15px", color: "#e2e8f0", fontWeight: 700 }}>{opp.title}</div>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <span style={s.effortBadge(opp.effort)}>{opp.effort} effort</span>
                        <span style={{ fontSize: "13px", color: "#10b981", fontWeight: 600 }}>{opp.estimated_value}</span>
                      </div>
                    </div>
                    <p style={s.p}>{opp.description}</p>
                    {opp.kicker && <div style={s.kicker}>💬 "{opp.kicker}"</div>}
                  </div>
                ))}
              </div>
            )}

            {/* SEO */}
            {active === "seo" && r.seo && (
              <div>
                <div style={s.sectionHead("#8b5cf6")}><span>◎</span> SEO Audit</div>
                <div style={s.scoreRow}>
                  <div style={s.scoreBox}>
                    <ScoreRing score={r.seo.score} color="#8b5cf6" />
                    <div><div style={s.scoreLabel}>SEO Score</div><div style={s.scoreVal("#8b5cf6")}>{r.seo.score}/100</div></div>
                  </div>
                </div>

                {r.seo.google_presence && (
                  <div style={{ ...s.card("#8b5cf6"), marginBottom: "16px" }}>
                    <div style={{ fontSize: "10px", color: "#8b5cf6", letterSpacing: "0.2em", marginBottom: "10px" }}>Google Presence</div>
                    <p style={s.p}>{r.seo.google_presence}</p>
                  </div>
                )}

                <div style={s.card("#ef4444")}>
                  <div style={{ fontSize: "10px", color: "#ef4444", letterSpacing: "0.2em", marginBottom: "12px" }}>✗ Critical Issues</div>
                  {(r.seo.critical_issues || []).map((item, i) => (
                    <div key={i} style={s.listItem("#ef4444")}><div style={s.dot("#ef4444")} />{item}</div>
                  ))}
                </div>

                <div style={s.card("#10b981")}>
                  <div style={{ fontSize: "10px", color: "#10b981", letterSpacing: "0.2em", marginBottom: "12px" }}>⚡ Quick Wins</div>
                  {(r.seo.quick_wins || []).map((item, i) => (
                    <div key={i} style={s.listItem("#10b981")}><div style={s.dot("#10b981")} />{item}</div>
                  ))}
                </div>

                <div style={s.card("#8b5cf6")}>
                  <div style={{ fontSize: "10px", color: "#8b5cf6", letterSpacing: "0.2em", marginBottom: "12px" }}>Keywords They Should Own</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", paddingTop: "4px" }}>
                    {(r.seo.keyword_gaps || []).map((kw, i) => (
                      <span key={i} style={s.tag("#8b5cf6")}>{kw}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* COMPETITORS */}
            {active === "competitors" && r.competitors && (
              <div>
                <div style={s.sectionHead("#ef4444")}><span>◉</span> Competitor Intelligence</div>
                {r.competitors.map((comp, i) => (
                  <div key={i} style={s.card("#ef4444")}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
                      <div>
                        <div style={{ fontSize: "16px", color: "#e2e8f0", fontWeight: 700 }}>{comp.name}</div>
                        <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>{comp.location}</div>
                      </div>
                      {comp.url && <a href={comp.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: "11px", color: "#64748b", textDecoration: "none" }}>{comp.url}</a>}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                      <div style={{ background: "#07070f", borderRadius: "4px", padding: "12px" }}>
                        <div style={{ fontSize: "10px", color: "#ef4444", letterSpacing: "0.15em", marginBottom: "8px" }}>They Do Better</div>
                        <p style={{ ...s.p, fontSize: "12px" }}>{comp.what_they_do_better}</p>
                      </div>
                      <div style={{ background: "#07070f", borderRadius: "4px", padding: "12px" }}>
                        <div style={{ fontSize: "10px", color: "#10b981", letterSpacing: "0.15em", marginBottom: "8px" }}>Their Weakness</div>
                        <p style={{ ...s.p, fontSize: "12px" }}>{comp.their_weakness}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PITCH */}
            {active === "pitch" && r.pitch && (
              <div>
                <div style={s.sectionHead("#f59e0b")}><span>▸</span> Your Opening Pitch</div>
                <div style={{ ...s.card("#f59e0b"), marginBottom: "16px" }}>
                  <div style={{ fontSize: "10px", color: "#f59e0b", letterSpacing: "0.2em", marginBottom: "8px" }}>Approach via</div>
                  <div style={{ fontSize: "14px", color: "#e2e8f0", fontWeight: 600 }}>{r.pitch.contact_approach}</div>
                </div>

                <div style={s.pitchBox}>
                  <div style={s.pitchLabel}>📱 Opening Line — send this first</div>
                  <div style={s.pitchText}>"{r.pitch.opening_line}"</div>
                </div>

                {r.pitch.subject_line && (
                  <div style={s.pitchBox}>
                    <div style={s.pitchLabel}>✉️ Email Subject Line</div>
                    <div style={s.pitchText}>{r.pitch.subject_line}</div>
                  </div>
                )}

                <div style={s.card("#f59e0b")}>
                  <div style={{ fontSize: "10px", color: "#f59e0b", letterSpacing: "0.2em", marginBottom: "12px" }}>3 Points to Make in the Conversation</div>
                  {(r.pitch.key_points || []).map((pt, i) => (
                    <div key={i} style={s.listItem("#f59e0b")}>
                      <span style={{ color: "#f59e0b", fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                      {pt}
                    </div>
                  ))}
                </div>

                {r.pitch.what_not_to_say && (
                  <div style={{ ...s.card("#ef4444"), marginBottom: "16px" }}>
                    <div style={{ fontSize: "10px", color: "#ef4444", letterSpacing: "0.2em", marginBottom: "8px" }}>⚠ Don't Say This</div>
                    <p style={s.p}>{r.pitch.what_not_to_say}</p>
                  </div>
                )}

                <div style={s.pitchBox}>
                  <div style={s.pitchLabel}>🎯 Low-Risk First Offer</div>
                  <div style={s.pitchText}>{r.pitch.closing_offer}</div>
                </div>

                <button style={s.copyBtn} onClick={copyPitch}>
                  {copied ? "✓ Copied!" : "Copy Full Pitch"}
                </button>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
