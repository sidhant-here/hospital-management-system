"use client";
import { useState, useEffect } from "react";

const API = "http://localhost:8000";

export default function Pharmacy() {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchMed, setSearchMed] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [reorderingMed, setReorderingMed] = useState<string | null>(null);

  const [addForm, setAddForm] = useState({
    medication_name: "",
    category: "Analgesic",
    batch_number: "",
    quantity: 100,
    expiry_date: "",
    supplier: "",
  });

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDashboard = () => {
    fetch(`${API}/api/pharmacy/dashboard`)
      .then((r) => r.json())
      .then((data) => {
        setDashboardData(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        showToast("error", "Failed to load pharmacy data. Is the backend running?");
      });
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleReorder = async (medicationName: string) => {
    setReorderingMed(medicationName);
    try {
      const res = await fetch(`${API}/api/pharmacy/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medication_name: medicationName, quantity: 500 }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("success", data.message);
        fetchDashboard();
      } else {
        showToast("error", "Reorder failed.");
      }
    } catch {
      showToast("error", "Network error during reorder.");
    } finally {
      setReorderingMed(null);
    }
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/pharmacy/add-stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      if (res.ok) {
        showToast("success", "New stock added successfully!");
        setShowAddModal(false);
        setAddForm({ medication_name: "", category: "Analgesic", batch_number: "", quantity: 100, expiry_date: "", supplier: "" });
        fetchDashboard();
      } else {
        const err = await res.json();
        showToast("error", err.detail || "Failed to add stock.");
      }
    } catch {
      showToast("error", "Network error.");
    }
  };

  if (loading) {
    return (
      <div className="animate-fade-in" style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
        <div style={{ textAlign: "center", color: "var(--text-secondary)" }}>
          <div className="loading-spinner" style={{ margin: "0 auto 1rem" }}></div>
          <p>Loading pharmacy inventory and AI predictions...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div style={{ color: "var(--danger-color)", display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
        Failed to load pharmacy data. Ensure the FastAPI backend is running.
      </div>
    );
  }

  const filteredInventory = dashboardData.inventory.filter((item: any) =>
    item.name.toLowerCase().includes(searchMed.toLowerCase()) ||
    item.category.toLowerCase().includes(searchMed.toLowerCase())
  );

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
          <h1 style={{ fontSize: "1.875rem" }}>Pharmacy & Inventory</h1>
          <p style={{ color: "var(--text-secondary)" }}>Manage stock levels and review AI shortage predictions.</p>
        </div>
        <button className="btn-primary" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }} onClick={() => setShowAddModal(true)}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Add New Stock
        </button>
      </div>

      {/* Quick Stats */}
      <div className="dashboard-grid" style={{ marginBottom: "2rem" }}>
        <div className="glass-card col-span-4 stat-card">
          <span className="stat-label">Total Medication Types</span>
          <span className="stat-value">{dashboardData.total_items}</span>
        </div>
        <div className="glass-card col-span-4 stat-card">
          <span className="stat-label">Low Stock Alerts</span>
          <span className="stat-value" style={{ color: "var(--warning-color)" }}>{dashboardData.low_stock_count}</span>
        </div>
        <div className="glass-card col-span-4 stat-card">
          <span className="stat-label">Expiring Soon (30 days)</span>
          <span className="stat-value" style={{ color: "var(--danger-color)" }}>{dashboardData.expiring_soon_count}</span>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* AI Predictions */}
        <div className="glass-card-static col-span-4" style={{ backgroundColor: "rgba(245, 158, 11, 0.02)", border: "1px solid rgba(245, 158, 11, 0.2)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem", paddingBottom: "0.5rem", borderBottom: "1px solid var(--border-color)" }}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24" style={{ color: "var(--warning-color)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
            <h2 style={{ fontSize: "1.25rem", margin: 0, color: "var(--warning-color)" }}>AI Shortage Predictions</h2>
          </div>

          {dashboardData.ai_predictions.length === 0 ? (
            <div className="empty-state" style={{ padding: "1.5rem" }}>
              <p style={{ color: "var(--success-color)", fontWeight: 500 }}>All stocks are at optimal levels!</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {dashboardData.ai_predictions.map((pred: any, i: number) => (
                <div key={i} style={{ padding: "1rem", backgroundColor: "var(--primary-bg)", borderRadius: "8px", borderLeft: `4px solid ${pred.urgency === "CRITICAL" ? "var(--danger-color)" : "var(--warning-color)"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: 600 }}>{pred.medication_name}</span>
                    <span className={`badge ${pred.urgency === "CRITICAL" ? "badge-danger" : "badge-warning"}`}>
                      {pred.predicted_depletion_days} Days Left
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>{pred.recommendation}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>AI Confidence: {(pred.confidence_score * 100).toFixed(0)}%</span>
                    <button
                      className="btn-success btn-sm"
                      disabled={reorderingMed === pred.medication_name}
                      onClick={() => handleReorder(pred.medication_name)}
                    >
                      {reorderingMed === pred.medication_name ? "Ordering..." : "Auto-Reorder"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Inventory Table */}
        <div className="glass-card-static col-span-8">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h2 style={{ fontSize: "1.25rem", margin: 0 }}>Current Inventory</h2>
            <div className="header-search" style={{ margin: 0, width: "250px", backgroundColor: "var(--primary-bg)" }}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16" style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
              <input
                type="text"
                placeholder="Search medications..."
                value={searchMed}
                onChange={(e) => setSearchMed(e.target.value)}
              />
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)" }}>
                  <th style={{ padding: "1rem", fontWeight: 600 }}>Medication</th>
                  <th style={{ padding: "1rem", fontWeight: 600 }}>Category</th>
                  <th style={{ padding: "1rem", fontWeight: 600 }}>Current Stock</th>
                  <th style={{ padding: "1rem", fontWeight: 600 }}>Status</th>
                  <th style={{ padding: "1rem", fontWeight: 600 }}>Expiry</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "2rem", textAlign: "center", color: "var(--text-secondary)" }}>No medications found.</td>
                  </tr>
                ) : (
                  filteredInventory.map((item: any) => {
                    const isLow = item.current_stock <= item.reorder_level;
                    return (
                      <tr key={item.id} style={{ borderBottom: "1px solid var(--border-color)", transition: "background-color 0.2s ease" }} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(59, 130, 246, 0.05)")} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}>
                        <td style={{ padding: "1rem", fontWeight: 500 }}>{item.name}</td>
                        <td style={{ padding: "1rem", color: "var(--text-secondary)" }}>{item.category}</td>
                        <td style={{ padding: "1rem" }}>
                          {item.current_stock}
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginLeft: "0.5rem" }}>(Min: {item.reorder_level})</span>
                        </td>
                        <td style={{ padding: "1rem" }}>
                          {isLow ? (
                            <span className="badge badge-danger">Low Stock</span>
                          ) : (
                            <span className="badge badge-success">Optimal</span>
                          )}
                        </td>
                        <td style={{ padding: "1rem", color: "var(--text-secondary)" }}>{item.expiry_date}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Stock Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New Stock</h2>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            <form onSubmit={handleAddStock}>
              <div className="form-group">
                <label className="form-label">Medication Name *</label>
                <input className="form-input" required value={addForm.medication_name} onChange={(e) => setAddForm({ ...addForm, medication_name: e.target.value })} placeholder="e.g. Ibuprofen 400mg" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-select" value={addForm.category} onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}>
                    <option>Analgesic</option>
                    <option>Antibiotic</option>
                    <option>Antidiabetic</option>
                    <option>Antihypertensive</option>
                    <option>Antihistamine</option>
                    <option>Antacid</option>
                    <option>Statin</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Batch Number *</label>
                  <input className="form-input" required value={addForm.batch_number} onChange={(e) => setAddForm({ ...addForm, batch_number: e.target.value })} placeholder="BATCH-XXX" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Quantity *</label>
                  <input className="form-input" type="number" required min="1" value={addForm.quantity} onChange={(e) => setAddForm({ ...addForm, quantity: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Expiry Date *</label>
                  <input className="form-input" type="date" required value={addForm.expiry_date} onChange={(e) => setAddForm({ ...addForm, expiry_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Supplier</label>
                <input className="form-input" value={addForm.supplier} onChange={(e) => setAddForm({ ...addForm, supplier: e.target.value })} placeholder="Supplier name" />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Add Stock</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
