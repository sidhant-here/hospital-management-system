"use client";
import { useState, useEffect, useCallback } from "react";

const API = "http://localhost:8000";

export default function Appointments() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState("today");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);

  const [formData, setFormData] = useState({
    patient_id: "",
    doctor_id: "",
    appointment_date: "",
    appointment_time: "",
    reason_for_visit: "",
  });

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAppointments = useCallback(() => {
    const params = new URLSearchParams();
    if (dateFilter) params.set("date_filter", dateFilter);
    if (statusFilter !== "All") params.set("status", statusFilter);

    fetch(`${API}/api/appointments?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setAppointments(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        showToast("error", "Failed to load appointments.");
      });
  }, [dateFilter, statusFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Load patients and doctors for the create form
  useEffect(() => {
    fetch(`${API}/api/patients`).then((r) => r.json()).then(setPatients).catch(() => {});
    fetch(`${API}/api/appointments/doctors`).then((r) => r.json()).then(setDoctors).catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const dateTime = `${formData.appointment_date}T${formData.appointment_time}:00`;
    try {
      const res = await fetch(`${API}/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: formData.patient_id,
          doctor_id: formData.doctor_id,
          appointment_date: dateTime,
          reason_for_visit: formData.reason_for_visit,
        }),
      });
      if (res.ok) {
        showToast("success", "Appointment scheduled successfully!");
        setShowCreateModal(false);
        setFormData({ patient_id: "", doctor_id: "", appointment_date: "", appointment_time: "", reason_for_visit: "" });
        fetchAppointments();
      } else {
        const err = await res.json();
        showToast("error", err.detail || "Failed to create appointment.");
      }
    } catch {
      showToast("error", "Network error.");
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await fetch(`${API}/api/appointments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      showToast("success", `Appointment marked as ${newStatus.toLowerCase()}.`);
      fetchAppointments();
    } catch {
      showToast("error", "Failed to update appointment.");
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Cancel this appointment?")) return;
    try {
      await fetch(`${API}/api/appointments/${id}`, { method: "DELETE" });
      showToast("success", "Appointment cancelled.");
      fetchAppointments();
    } catch {
      showToast("error", "Failed to cancel appointment.");
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { cls: string; label: string }> = {
      SCHEDULED: { cls: "badge-neutral", label: "Scheduled" },
      WAITING: { cls: "badge-warning", label: "Waiting" },
      IN_PROGRESS: { cls: "badge-primary", label: "In Progress" },
      COMPLETED: { cls: "badge-success", label: "Completed" },
      CANCELLED: { cls: "badge-danger", label: "Cancelled" },
    };
    const s = map[status] || { cls: "badge-neutral", label: status };
    return <span className={`badge ${s.cls}`}>{s.label}</span>;
  };

  return (
    <div className="animate-fade-in">
      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h1 style={{ fontSize: "1.875rem" }}>Appointments</h1>
          <p style={{ color: "var(--text-secondary)" }}>
            {loading ? "Loading..." : `${appointments.length} appointment(s) found`}
          </p>
        </div>
        <button className="btn-primary" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }} onClick={() => setShowCreateModal(true)}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
          </svg>
          New Appointment
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        {["today", "upcoming", ""].map((filter) => {
          const label = filter === "today" ? "Today" : filter === "upcoming" ? "Upcoming" : "All";
          return (
            <button
              key={filter}
              className={dateFilter === filter ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
              onClick={() => setDateFilter(filter)}
            >
              {label}
            </button>
          );
        })}
        <select
          className="form-select"
          style={{ width: "auto", padding: "0.4rem 0.85rem", fontSize: "0.8rem" }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option>All</option>
          <option>SCHEDULED</option>
          <option>WAITING</option>
          <option>IN_PROGRESS</option>
          <option>COMPLETED</option>
          <option>CANCELLED</option>
        </select>
      </div>

      {/* Appointments List */}
      <div className="glass-card-static" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ backgroundColor: "rgba(0,0,0,0.02)", borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)" }}>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Patient</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Doctor</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Date & Time</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Reason</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600 }}>Status</th>
                <th style={{ padding: "1rem 1.5rem", fontWeight: 600, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: "2rem", textAlign: "center", color: "var(--text-secondary)" }}>
                    <div className="loading-spinner" style={{ margin: "0 auto 1rem" }}></div>
                    Loading appointments...
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "3rem 2rem", textAlign: "center" }}>
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="48" height="48" style={{ color: "var(--text-secondary)", opacity: 0.4, margin: "0 auto 1rem", display: "block" }}>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                    </svg>
                    <p style={{ fontWeight: 500, marginBottom: "0.5rem", color: "var(--text-primary)" }}>No appointments found</p>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginBottom: "1rem" }}>Try a different filter, or schedule a new appointment.</p>
                    <button className="btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>Schedule an Appointment</button>
                  </td>
                </tr>
              ) : (
                appointments.map((apt: any) => (
                  <tr
                    key={apt.id}
                    style={{ borderBottom: "1px solid var(--border-color)", transition: "background-color 0.2s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(59, 130, 246, 0.05)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <td style={{ padding: "1rem 1.5rem" }}>
                      <div style={{ fontWeight: 500 }}>{apt.patient_name}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{apt.patient_mrn}</div>
                    </td>
                    <td style={{ padding: "1rem 1.5rem" }}>
                      <div style={{ fontWeight: 500 }}>{apt.doctor_name}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{apt.doctor_specialization}</div>
                    </td>
                    <td style={{ padding: "1rem 1.5rem" }}>
                      <div style={{ fontWeight: 500 }}>{apt.time_display}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        {apt.appointment_date ? new Date(apt.appointment_date).toLocaleDateString() : ""}
                      </div>
                    </td>
                    <td style={{ padding: "1rem 1.5rem", color: "var(--text-secondary)", maxWidth: "200px" }}>
                      {apt.reason_for_visit || "—"}
                    </td>
                    <td style={{ padding: "1rem 1.5rem" }}>
                      <div style={{ marginBottom: "0.25rem" }}>{getStatusBadge(apt.status)}</div>
                      {/* Mini progress indicator */}
                      <div style={{ display: "flex", gap: "3px", marginTop: "0.4rem" }}>
                        {["SCHEDULED", "WAITING", "IN_PROGRESS", "COMPLETED"].map((s, si) => {
                          const statusOrder = ["SCHEDULED", "WAITING", "IN_PROGRESS", "COMPLETED"];
                          const currentIndex = statusOrder.indexOf(apt.status);
                          const isCompleted = si <= currentIndex && apt.status !== "CANCELLED";
                          return (
                            <div
                              key={s}
                              style={{
                                flex: 1,
                                height: "3px",
                                borderRadius: "2px",
                                backgroundColor: isCompleted ? "var(--success-color)" : "var(--border-color)",
                                transition: "background-color 0.3s ease",
                              }}
                            />
                          );
                        })}
                      </div>
                    </td>
                    <td style={{ padding: "1rem 1.5rem", textAlign: "right" }}>
                      {apt.status === "SCHEDULED" && (
                        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                          <button className="btn-success btn-sm" onClick={() => handleUpdateStatus(apt.id, "WAITING")}>
                            Check In
                          </button>
                          <button className="btn-danger btn-sm" onClick={() => handleCancel(apt.id)}>
                            Cancel
                          </button>
                        </div>
                      )}
                      {apt.status === "WAITING" && (
                        <button className="btn-primary btn-sm" onClick={() => handleUpdateStatus(apt.id, "IN_PROGRESS")}>
                          Start
                        </button>
                      )}
                      {apt.status === "IN_PROGRESS" && (
                        <button className="btn-success btn-sm" onClick={() => handleUpdateStatus(apt.id, "COMPLETED")}>
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Appointment Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Schedule New Appointment</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Patient *</label>
                <select className="form-select" required value={formData.patient_id} onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}>
                  <option value="">-- Select Patient --</option>
                  {patients.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Doctor *</label>
                <select className="form-select" required value={formData.doctor_id} onChange={(e) => setFormData({ ...formData, doctor_id: e.target.value })}>
                  <option value="">-- Select Doctor --</option>
                  {doctors.map((d: any) => (
                    <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input className="form-input" type="date" required value={formData.appointment_date} onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Time *</label>
                  <input className="form-input" type="time" required value={formData.appointment_time} onChange={(e) => setFormData({ ...formData, appointment_time: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Visit</label>
                <input className="form-input" value={formData.reason_for_visit} onChange={(e) => setFormData({ ...formData, reason_for_visit: e.target.value })} placeholder="e.g., Follow-up, Annual checkup..." />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Schedule Appointment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
