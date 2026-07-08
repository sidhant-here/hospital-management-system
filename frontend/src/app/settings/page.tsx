"use client";
import { useState, useEffect } from "react";

type SettingsTab = "profile" | "appearance" | "notifications" | "about";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [pushNotifs, setPushNotifs] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [appointmentReminders, setAppointmentReminders] = useState(true);

  // Load saved theme
  useEffect(() => {
    const saved = localStorage.getItem("aihms_theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    }
  }, []);

  // Apply theme
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove("light", "dark");
    if (theme === "light" || theme === "dark") {
      html.classList.add(theme);
      localStorage.setItem("aihms_theme", theme);
    } else {
      localStorage.removeItem("aihms_theme");
    }
  }, [theme]);

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "profile",
      label: "Profile",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
        </svg>
      ),
    },
    {
      id: "appearance",
      label: "Appearance",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path>
        </svg>
      ),
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
        </svg>
      ),
    },
    {
      id: "about",
      label: "About",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      ),
    },
  ];

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.875rem" }}>Settings</h1>
        <p style={{ color: "var(--text-secondary)" }}>Manage your preferences and account settings.</p>
      </div>

      <div className="settings-grid">
        {/* Sidebar Nav */}
        <div className="glass-card-static" style={{ padding: "1rem", height: "fit-content" }}>
          <div className="settings-nav">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`settings-nav-item ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="glass-card-static">
          {/* Profile */}
          {activeTab === "profile" && (
            <div className="settings-section" key="profile">
              <h2>Profile</h2>
              <p>Manage your doctor profile information.</p>

              <div className="settings-card">
                <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", marginBottom: "1.5rem" }}>
                  <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "linear-gradient(135deg, var(--accent-color), var(--accent-hover))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", fontWeight: 700 }}>
                    Dr
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.15rem" }}>Dr. Rajesh Smith</h3>
                    <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.875rem" }}>Cardiologist • General Medicine</p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" defaultValue="Rajesh" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" defaultValue="Smith" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" defaultValue="dr.smith@aihms.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" defaultValue="+91-98765-00001" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialization</label>
                    <input className="form-input" defaultValue="Cardiology" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input className="form-input" defaultValue="LIC-10001" readOnly style={{ opacity: 0.6 }} />
                  </div>
                </div>
                <div style={{ marginTop: "1rem" }}>
                  <button className="btn-primary">Save Changes</button>
                </div>
              </div>
            </div>
          )}

          {/* Appearance */}
          {activeTab === "appearance" && (
            <div className="settings-section" key="appearance">
              <h2>Appearance</h2>
              <p>Customize how AI-HMS looks and feels.</p>

              <div className="settings-card">
                <h4 style={{ marginBottom: "1rem", fontSize: "0.95rem" }}>Theme</h4>
                <div style={{ display: "flex", gap: "1rem" }}>
                  {(["system", "light", "dark"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      style={{
                        flex: 1,
                        padding: "1.25rem 1rem",
                        borderRadius: "12px",
                        border: `2px solid ${theme === t ? "var(--accent-color)" : "var(--border-color)"}`,
                        background: theme === t ? "rgba(59, 130, 246, 0.05)" : "var(--primary-bg)",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                        textAlign: "center",
                      }}
                    >
                      <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>
                        {t === "system" ? "🖥️" : t === "light" ? "☀️" : "🌙"}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: "0.85rem", textTransform: "capitalize", color: theme === t ? "var(--accent-color)" : "var(--text-primary)" }}>
                        {t}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                        {t === "system" ? "Follow OS" : t === "light" ? "Always light" : "Always dark"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === "notifications" && (
            <div className="settings-section" key="notifications">
              <h2>Notifications</h2>
              <p>Configure what notifications you receive.</p>

              <div className="settings-card">
                <div className="settings-row">
                  <div className="settings-row-info">
                    <h4>Email Notifications</h4>
                    <p>Receive daily summaries and critical alerts via email</p>
                  </div>
                  <button className={`toggle-switch ${emailNotifs ? "active" : ""}`} onClick={() => setEmailNotifs(!emailNotifs)} />
                </div>
                <div className="settings-row">
                  <div className="settings-row-info">
                    <h4>Push Notifications</h4>
                    <p>Get real-time browser notifications for urgent events</p>
                  </div>
                  <button className={`toggle-switch ${pushNotifs ? "active" : ""}`} onClick={() => setPushNotifs(!pushNotifs)} />
                </div>
                <div className="settings-row">
                  <div className="settings-row-info">
                    <h4>Low Stock Alerts</h4>
                    <p>Notify when pharmacy inventory falls below threshold</p>
                  </div>
                  <button className={`toggle-switch ${lowStockAlerts ? "active" : ""}`} onClick={() => setLowStockAlerts(!lowStockAlerts)} />
                </div>
                <div className="settings-row">
                  <div className="settings-row-info">
                    <h4>Appointment Reminders</h4>
                    <p>Reminders 30 minutes before each appointment</p>
                  </div>
                  <button className={`toggle-switch ${appointmentReminders ? "active" : ""}`} onClick={() => setAppointmentReminders(!appointmentReminders)} />
                </div>
              </div>
            </div>
          )}

          {/* About */}
          {activeTab === "about" && (
            <div className="settings-section" key="about">
              <h2>About AI-HMS</h2>
              <p>Information about this application.</p>

              <div className="settings-card">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  {[
                    { label: "Application", value: "AI Hospital Management System" },
                    { label: "Version", value: "2.0.0" },
                    { label: "Frontend", value: "Next.js 16 + React 19" },
                    { label: "Backend", value: "FastAPI + SQLAlchemy" },
                    { label: "Database", value: "SQLite" },
                    { label: "AI Engine", value: "Built-in Clinical Analysis" },
                  ].map((item, i) => (
                    <div key={i} style={{ padding: "0.75rem", backgroundColor: "var(--primary-bg)", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                      <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.2rem" }}>{item.label}</div>
                      <div style={{ fontWeight: 500, fontSize: "0.875rem" }}>{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="settings-card" style={{ textAlign: "center", padding: "2rem" }}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="40" height="40" style={{ color: "var(--accent-color)", margin: "0 auto 1rem" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <h3 style={{ marginBottom: "0.5rem" }}>AI-Powered Healthcare</h3>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", maxWidth: "400px", margin: "0 auto" }}>
                  AI-HMS uses advanced clinical analysis to provide real-time medical insights, shortage predictions, and treatment recommendations.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
