"use client";
import { useState, useEffect } from "react";

const API = "http://localhost:8000";

export default function EMR() {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loadingPatients, setLoadingPatients] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/patients`)
      .then((r) => r.json())
      .then((data) => {
        setPatients(data);
        setLoadingPatients(false);
      })
      .catch(() => setLoadingPatients(false));
  }, []);

  const handleSelectPatient = async (patientId: string) => {
    setSelectedPatientId(patientId);
    setAiInsights(null);

    if (!patientId) {
      setSelectedPatient(null);
      return;
    }

    try {
      const res = await fetch(`${API}/api/patients/${patientId}`);
      const data = await res.json();
      setSelectedPatient(data);
    } catch {
      setSelectedPatient(null);
    }
  };

  const handleSummarize = async () => {
    if (!selectedPatientId) return;
    setLoadingAI(true);
    setAiInsights(null);
    try {
      const recordText = selectedPatient
        ? `Patient: ${selectedPatient.first_name} ${selectedPatient.last_name}, ${selectedPatient.gender}
          DOB: ${selectedPatient.date_of_birth}
          Blood Group: ${selectedPatient.blood_group || "Unknown"}
          Address: ${selectedPatient.address || "N/A"}`
        : "";

      const response = await fetch(`${API}/api/ai/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: selectedPatientId,
          record_text: recordText,
        }),
      });
      const data = await response.json();
      setAiInsights(data);
    } catch (error) {
      console.error("Failed to fetch AI summary", error);
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontSize: "1.875rem" }}>Electronic Medical Records (EMR)</h1>
          <p style={{ color: "var(--text-secondary)" }}>Select a patient and generate AI-powered clinical insights.</p>
        </div>
        {/* Patient Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <select
            className="form-select"
            style={{ width: "280px" }}
            value={selectedPatientId}
            onChange={(e) => handleSelectPatient(e.target.value)}
          >
            <option value="">-- Select Patient --</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.first_name} {p.last_name} ({p.mrn})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!selectedPatient ? (
        <div className="glass-card" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="56" height="56" style={{ opacity: 0.3, color: "var(--accent-color)", marginBottom: "1.5rem" }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          <h2 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Get Started with EMR</h2>
          <p style={{ color: "var(--text-secondary)", maxWidth: "400px", marginBottom: "2rem" }}>Follow these steps to generate AI-powered clinical insights for any patient.</p>
          
          {/* Step-by-step guide */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", width: "100%", maxWidth: "420px", textAlign: "left" }}>
            {[
              { step: 1, title: "Select a Patient", desc: "Choose a patient from the dropdown above to load their records." },
              { step: 2, title: "Review Patient Info", desc: "Check demographics, contact details, and prescription history." },
              { step: 3, title: "Generate AI Summary", desc: "Click the button to get instant clinical insights and recommendations." },
            ].map((s) => (
              <div key={s.step} style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "rgba(59, 130, 246, 0.1)", color: "var(--accent-color)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "0.9rem", flexShrink: 0 }}>
                  {s.step}
                </div>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: "0.15rem" }}>{s.title}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: "2rem", flex: 1, minHeight: 0 }}>
          {/* Left Pane: Patient Info */}
          <div className="glass-card-static" style={{ flex: 1, display: "flex", flexDirection: "column", overflowY: "auto" }}>
            {/* Patient Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <div style={{ width: "48px", height: "48px", borderRadius: "50%", backgroundColor: "var(--accent-color)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.15rem", fontWeight: "bold" }}>
                  {selectedPatient.first_name?.[0]}{selectedPatient.last_name?.[0]}
                </div>
                <div>
                  <h2 style={{ fontSize: "1.25rem", margin: 0 }}>{selectedPatient.first_name} {selectedPatient.last_name}</h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: 0 }}>
                    MRN: {selectedPatient.mrn} &bull; {selectedPatient.gender} &bull; DOB: {selectedPatient.date_of_birth}
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {aiInsights && (
                  <button className="btn-secondary btn-sm" onClick={() => window.print()} style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                    Print
                  </button>
                )}
                <button className="btn-primary" onClick={handleSummarize} disabled={loadingAI} style={{ opacity: loadingAI ? 0.7 : 1 }}>
                  {loadingAI ? "Analyzing..." : "Generate AI Summary"}
                </button>
              </div>
            </div>

            {/* Patient Info Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "1.5rem" }}>
              {[
                { label: "Blood Group", value: selectedPatient.blood_group || "—" },
                { label: "Phone", value: selectedPatient.phone || "—" },
                { label: "Email", value: selectedPatient.email || "—" },
                { label: "Address", value: selectedPatient.address || "—" },
                { label: "Emergency Contact", value: selectedPatient.emergency_contact_name || "—" },
                { label: "Emergency Phone", value: selectedPatient.emergency_contact_phone || "—" },
              ].map((field, i) => (
                <div key={i} style={{ padding: "0.75rem", backgroundColor: "var(--primary-bg)", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.2rem" }}>{field.label}</div>
                  <div style={{ fontWeight: 500, fontSize: "0.875rem" }}>{field.value}</div>
                </div>
              ))}
            </div>

            {/* Timeline */}
            <h3 style={{ marginTop: "0.5rem", marginBottom: "0.75rem" }}>Patient Timeline</h3>
            <div style={{ position: "relative", paddingLeft: "1.5rem", borderLeft: "2px solid var(--border-color)", marginLeft: "0.5rem" }}>
              <div style={{ position: "relative", marginBottom: "1.5rem" }}>
                <div style={{ position: "absolute", left: "-2rem", width: "1rem", height: "1rem", borderRadius: "50%", backgroundColor: "var(--accent-color)", top: "0.25rem" }}></div>
                <div style={{ fontWeight: 600 }}>Records Loaded</div>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Just now &bull; Patient data retrieved from database</div>
              </div>
              <div style={{ position: "relative", marginBottom: "1.5rem" }}>
                <div style={{ position: "absolute", left: "-2rem", width: "1rem", height: "1rem", borderRadius: "50%", backgroundColor: "var(--success-color)", top: "0.25rem" }}></div>
                <div style={{ fontWeight: 600 }}>Patient Registered</div>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Date of Birth: {selectedPatient.date_of_birth}</div>
              </div>
            </div>
          </div>

          {/* Right Pane: AI Assistant */}
          <div className="glass-card-static" style={{ flex: 1, backgroundColor: "rgba(59, 130, 246, 0.02)", border: "1px solid rgba(59, 130, 246, 0.2)", display: "flex", flexDirection: "column", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem", borderBottom: "1px solid rgba(59, 130, 246, 0.2)", paddingBottom: "1rem" }}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24" style={{ color: "var(--accent-color)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
              </svg>
              <h2 style={{ fontSize: "1.25rem", margin: 0, color: "var(--accent-color)" }}>AI Medical Assistant</h2>
            </div>

            {loadingAI ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)" }}>
                <div className="loading-spinner" style={{ marginBottom: "1rem" }}></div>
                <p>Analyzing patient history and records...</p>
              </div>
            ) : aiInsights ? (
              <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                {/* Risk level badge */}
                {(() => {
                  const hasHigh = aiInsights.recommendations.some((r: any) => r.urgency === "HIGH");
                  const hasMedium = aiInsights.recommendations.some((r: any) => r.urgency === "MEDIUM");
                  const riskLevel = hasHigh ? "High" : hasMedium ? "Medium" : "Low";
                  const riskColor = hasHigh ? "var(--danger-color)" : hasMedium ? "var(--warning-color)" : "var(--success-color)";
                  const riskBg = hasHigh ? "rgba(239, 68, 68, 0.1)" : hasMedium ? "rgba(245, 158, 11, 0.1)" : "rgba(16, 185, 129, 0.1)";
                  return (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 1rem", borderRadius: "10px", background: riskBg, border: `1px solid ${riskColor}30` }}>
                      <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: riskColor, flexShrink: 0 }}></div>
                      <div>
                        <span style={{ fontWeight: 600, color: riskColor }}>Overall Risk: {riskLevel}</span>
                        <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginLeft: "0.5rem" }}>
                          Based on {aiInsights.recommendations.length} recommendation(s)
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div>
                  <h3 style={{ fontSize: "1rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>AI Summary</h3>
                  <p style={{ lineHeight: 1.6 }}>{aiInsights.raw_summary}</p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div style={{ backgroundColor: "var(--secondary-bg)", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                    <h4 style={{ color: "var(--danger-color)", marginBottom: "0.5rem" }}>Major Diseases</h4>
                    <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--text-primary)" }}>
                      {aiInsights.major_diseases.map((d: string, i: number) => <li key={i}>{d}</li>)}
                    </ul>
                  </div>
                  <div style={{ backgroundColor: "var(--secondary-bg)", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                    <h4 style={{ color: "var(--success-color)", marginBottom: "0.5rem" }}>Current Medications</h4>
                    <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--text-primary)" }}>
                      {aiInsights.current_medications.map((m: string, i: number) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: "1rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>Actionable Recommendations</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {aiInsights.recommendations.map((rec: any, i: number) => (
                      <div key={i} style={{ padding: "1rem", borderRadius: "8px", borderLeft: `4px solid ${rec.urgency === "HIGH" ? "var(--danger-color)" : "var(--warning-color)"}`, backgroundColor: "var(--secondary-bg)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                          <span style={{ fontWeight: 600 }}>{rec.title}</span>
                          <span className={`badge ${rec.urgency === "HIGH" ? "badge-danger" : "badge-warning"}`} style={{ fontSize: "0.7rem" }}>{rec.urgency}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-secondary)" }}>{rec.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ flex: 1 }}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="48" height="48">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                </svg>
                <p>Click &quot;Generate AI Summary&quot; to get<br/>instant clinical insights for this patient.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
