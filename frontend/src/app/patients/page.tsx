"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";

const API = "http://localhost:8000";

// Wrapper component to satisfy Next.js Suspense requirement for useSearchParams
export default function PatientsPage() {
  return (
    <Suspense fallback={<div className="animate-fade-in" style={{ padding: "2rem", textAlign: "center", color: "var(--text-secondary)" }}><div className="loading-spinner" style={{ margin: "0 auto 1rem" }}></div>Loading...</div>}>
      <Patients />
    </Suspense>
  );
}

function Patients() {
  const searchParams = useSearchParams();
  const [patients, setPatients] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [genderFilter, setGenderFilter] = useState("All");
  const [bloodGroupFilter, setBloodGroupFilter] = useState("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientPrescriptions, setPatientPrescriptions] = useState<any[]>([]);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    mrn: "",
    date_of_birth: "",
    gender: "Male",
    blood_group: "",
    address: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  });

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPatients = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (genderFilter !== "All") params.set("gender", genderFilter);

    fetch(`${API}/api/patients?${params}`)
      .then((r) => r.json())
      .then((data) => {
        const filtered = bloodGroupFilter === "All" ? data : data.filter((p: any) => p.blood_group === bloodGroupFilter);
        setPatients(filtered);
        setTotalCount(data.length);
        setLoading(false);
      })
      .catch(() => {
        setPatients([]);
        setLoading(false);
        showToast("error", "Failed to connect to backend. Is the server running?");
      });
  }, [search, genderFilter, bloodGroupFilter]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/patients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!res.ok) {
        const err = await res.json();
        showToast("error", err.detail || "Failed to register patient.");
        return;
      }
      setShowCreateModal(false);
      setFormData({ first_name: "", last_name: "", email: "", phone: "", mrn: "", date_of_birth: "", gender: "Male", blood_group: "", address: "", emergency_contact_name: "", emergency_contact_phone: "" });
      showToast("success", "Patient registered successfully!");
      fetchPatients();
    } catch {
      showToast("error", "Network error. Check backend connection.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this patient?")) return;
    try {
      await fetch(`${API}/api/patients/${id}`, { method: "DELETE" });
      showToast("success", "Patient deleted.");
      fetchPatients();
      setShowDetailModal(false);
    } catch {
      showToast("error", "Failed to delete patient.");
    }
  };

  const openDetail = async (patient: any) => {
    setSelectedPatient(patient);
    setShowDetailModal(true);
    try {
      const res = await fetch(`${API}/api/patients/${patient.id}/prescriptions`);
      const data = await res.json();
      setPatientPrescriptions(data);
    } catch {
      setPatientPrescriptions([]);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h1 style={{ fontSize: "1.875rem" }}>Patient Management</h1>
          <p style={{ color: "var(--text-secondary)" }}>
            {loading ? "Loading..." : `Showing ${patients.length} of ${totalCount} patients`}
          </p>
        </div>
        <div className="tooltip-wrapper">
          <button className="btn-primary" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }} onClick={() => setShowCreateModal(true)}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Register New Patient
          </button>
          <span className="tooltip-text">Add a new patient to the system</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="glass-card" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div className="header-search" style={{ margin: 0, width: "400px", backgroundColor: "var(--secondary-bg)" }}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20" style={{ color: "var(--text-secondary)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <input type="text" placeholder="Search by name or MRN..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: "1rem" }}>
            <select
              className="form-select"
              style={{ width: "auto" }}
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
            >
              <option>All</option>
              <option>Male</option>
              <option>Female</option>
            </select>
            <select
              className="form-select"
              style={{ width: "auto" }}
              value={bloodGroupFilter}
              onChange={(e) => setBloodGroupFilter(e.target.value)}
            >
              <option value="All">All Blood Groups</option>
              <option>A+</option><option>A-</option>
              <option>B+</option><option>B-</option>
              <option>O+</option><option>O-</option>
              <option>AB+</option><option>AB-</option>
            </select>
          </div>
        </div>

        {/* Patients Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ backgroundColor: "rgba(0,0,0,0.02)", borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)" }}>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Patient Name</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>MRN</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Date of Birth</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Gender</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Blood Group</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: "2rem", textAlign: "center", color: "var(--text-secondary)" }}>
                    <div className="loading-spinner" style={{ margin: "0 auto 1rem" }}></div>
                    Loading patients...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "3rem 2rem", textAlign: "center" }}>
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="48" height="48" style={{ color: "var(--text-secondary)", opacity: 0.4, margin: "0 auto 1rem", display: "block" }}>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
                    </svg>
                    <p style={{ fontWeight: 500, marginBottom: "0.5rem", color: "var(--text-primary)" }}>No patients found</p>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginBottom: "1rem" }}>Try adjusting your search or filters, or register a new patient.</p>
                    <button className="btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>Register Your First Patient</button>
                  </td>
                </tr>
              ) : (
                patients.map((patient: any) => (
                  <tr
                    key={patient.id}
                    style={{ borderBottom: "1px solid var(--border-color)", transition: "background-color 0.2s ease", cursor: "pointer" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(59, 130, 246, 0.05)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    onClick={() => openDetail(patient)}
                  >
                    <td style={{ padding: "1rem 1.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                        <div style={{ width: "40px", height: "40px", borderRadius: "50%", backgroundColor: "var(--accent-color)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "0.85rem" }}>
                          {patient.first_name?.[0]}{patient.last_name?.[0]}
                        </div>
                        <div style={{ fontWeight: 500 }}>{patient.first_name} {patient.last_name}</div>
                      </div>
                    </td>
                    <td style={{ padding: "1rem 1.5rem", color: "var(--text-secondary)" }}>{patient.mrn}</td>
                    <td style={{ padding: "1rem 1.5rem", color: "var(--text-secondary)" }}>{patient.date_of_birth}</td>
                    <td style={{ padding: "1rem 1.5rem" }}>
                      <span className="badge badge-neutral">{patient.gender}</span>
                    </td>
                    <td style={{ padding: "1rem 1.5rem", color: "var(--text-secondary)" }}>{patient.blood_group || "—"}</td>
                    <td style={{ padding: "1rem 1.5rem", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <button className="btn-icon" style={{ display: "inline-flex", width: "32px", height: "32px" }} onClick={() => openDetail(patient)} title="View Details">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                        </svg>
                      </button>
                      <button className="btn-icon" style={{ display: "inline-flex", width: "32px", height: "32px", marginLeft: "0.5rem" }} onClick={() => handleDelete(patient.id)} title="Delete Patient">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16" style={{ color: "var(--danger-color)" }}>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Patient Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content modal-content-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Register New Patient</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input className="form-input" required value={formData.first_name} onChange={(e) => setFormData({ ...formData, first_name: e.target.value })} placeholder="John" />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input className="form-input" required value={formData.last_name} onChange={(e) => setFormData({ ...formData, last_name: e.target.value })} placeholder="Doe" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">MRN (Medical Record Number) *</label>
                  <input className="form-input" required value={formData.mrn} onChange={(e) => setFormData({ ...formData, mrn: e.target.value })} placeholder="MRN-011" />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input className="form-input" type="date" required value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <select className="form-select" value={formData.blood_group} onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}>
                    <option value="">Select...</option>
                    <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
                    <option>O+</option><option>O-</option><option>AB+</option><option>AB-</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="john@example.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="+91-98765-00000" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="123 Main St, City" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={formData.emergency_contact_name} onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={formData.emergency_contact_phone} onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Register Patient</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Patient Detail Modal */}
      {showDetailModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal-content modal-content-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Patient Details</h2>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>

            {/* Patient Header */}
            <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", marginBottom: "1.5rem" }}>
              <div style={{ width: "56px", height: "56px", borderRadius: "50%", backgroundColor: "var(--accent-color)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "1.1rem" }}>
                {selectedPatient.first_name?.[0]}{selectedPatient.last_name?.[0]}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.25rem" }}>{selectedPatient.first_name} {selectedPatient.last_name}</h3>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.875rem" }}>
                  MRN: {selectedPatient.mrn} &bull; {selectedPatient.gender} &bull; DOB: {selectedPatient.date_of_birth}
                </p>
              </div>
            </div>

            {/* Info Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
              {[
                { label: "Blood Group", value: selectedPatient.blood_group || "—" },
                { label: "Phone", value: selectedPatient.phone || "—" },
                { label: "Email", value: selectedPatient.email || "—" },
                { label: "Address", value: selectedPatient.address || "—" },
                { label: "Emergency Contact", value: selectedPatient.emergency_contact_name || "—" },
                { label: "Emergency Phone", value: selectedPatient.emergency_contact_phone || "—" },
              ].map((field, i) => (
                <div key={i} style={{ padding: "0.75rem", backgroundColor: "var(--primary-bg)", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 500, marginBottom: "0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{field.label}</div>
                  <div style={{ fontWeight: 500, fontSize: "0.9rem" }}>{field.value}</div>
                </div>
              ))}
            </div>

            {/* Active Prescriptions */}
            <div style={{ marginBottom: "1rem" }}>
              <h4 style={{ fontSize: "1rem", marginBottom: "0.75rem" }}>Active Prescriptions</h4>
              {patientPrescriptions.length === 0 ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No prescriptions found.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {patientPrescriptions.map((rx: any) => (
                    <div key={rx.id} style={{ padding: "0.75rem 1rem", backgroundColor: "var(--primary-bg)", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{rx.medication_name}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{rx.dosage_instructions} &bull; {rx.duration_days} days</div>
                      </div>
                      <span className={`badge ${rx.status === "ACTIVE" ? "badge-success" : "badge-neutral"}`}>{rx.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn-danger btn-sm" onClick={() => handleDelete(selectedPatient.id)}>Delete Patient</button>
              <button className="btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
