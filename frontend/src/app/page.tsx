"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import WelcomeTour from "@/components/layout/WelcomeTour";

const API = "http://localhost:8000";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch(`${API}/api/dashboard/stats`)
      .then((r) => r.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: "2rem" }}>
          <div className="skeleton" style={{ width: "320px", height: "28px", marginBottom: "0.75rem" }}></div>
          <div className="skeleton" style={{ width: "420px", height: "18px" }}></div>
        </div>
        <div className="dashboard-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card col-span-3 stat-card">
              <div className="skeleton" style={{ width: "100px", height: "14px", marginBottom: "0.75rem" }}></div>
              <div className="skeleton" style={{ width: "60px", height: "36px" }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Today's Appointments",
      value: stats?.todays_appointments ?? 0,
      badge: "Live",
      badgeClass: "badge-success",
      tooltip: "Number of appointments scheduled for today",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24" style={{ color: "var(--accent-color)" }}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
        </svg>
      ),
    },
    {
      label: "Pending Reports",
      value: stats?.pending_reports ?? 0,
      badge: "Requires Review",
      badgeClass: "badge-warning",
      tooltip: "Appointments that are scheduled or waiting for action",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24" style={{ color: "var(--warning-color)" }}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>
      ),
    },
    {
      label: "AI Alerts",
      value: stats?.ai_alerts_count ?? 0,
      badge: "Active",
      badgeClass: "badge-primary",
      tooltip: "AI-detected alerts: low stock, expiring meds, and clinical flags",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24" style={{ color: "var(--accent-color)" }}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
        </svg>
      ),
    },
    {
      label: "Patients on Medication",
      value: stats?.critical_patients ?? 0,
      badge: "Monitoring",
      badgeClass: "badge-danger",
      tooltip: "Patients with active prescriptions requiring monitoring",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24" style={{ color: "var(--danger-color)" }}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
        </svg>
      ),
    },
  ];

  const quickActions = [
    {
      href: "/patients",
      title: "Register Patient",
      desc: "Add a new patient",
      iconColor: "icon-blue",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="22" height="22">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path>
        </svg>
      ),
    },
    {
      href: "/appointments",
      title: "Schedule Appointment",
      desc: "Book a new slot",
      iconColor: "icon-green",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="22" height="22">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
        </svg>
      ),
    },
    {
      href: "/pharmacy",
      title: "View Pharmacy",
      desc: "Check stock levels",
      iconColor: "icon-amber",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="22" height="22">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
        </svg>
      ),
    },
    {
      href: "/emr",
      title: "Open EMR",
      desc: "AI medical insights",
      iconColor: "icon-purple",
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="22" height="22">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
        </svg>
      ),
    },
  ];

  const queue = stats?.patient_queue ?? [];
  const aiAlerts = stats?.ai_alerts ?? [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "WAITING":
        return <span className="badge badge-success">Waiting</span>;
      case "SCHEDULED":
        return <span className="badge badge-neutral">Scheduled</span>;
      case "IN_PROGRESS":
        return <span className="badge badge-primary">In Progress</span>;
      case "COMPLETED":
        return <span className="badge badge-success">Completed</span>;
      default:
        return <span className="badge badge-neutral">{status}</span>;
    }
  };

  return (
    <div className="animate-fade-in">
      <WelcomeTour />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h1 style={{ fontSize: "1.875rem" }}>
            {getGreeting()}, Dr. Smith
          </h1>
          <p style={{ color: "var(--text-secondary)" }}>
            Here is your schedule and patient updates for today.
          </p>
        </div>
        <button
          className="btn-primary"
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
          onClick={() => router.push("/appointments")}
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
          View Schedule
        </button>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions-grid stagger-children">
        {quickActions.map((action, i) => (
          <a
            key={i}
            href={action.href}
            className="quick-action-card animate-slide-up"
            onClick={(e) => {
              e.preventDefault();
              router.push(action.href);
            }}
          >
            <div className={`quick-action-icon ${action.iconColor}`}>
              {action.icon}
            </div>
            <div className="quick-action-text">
              <h3>{action.title}</h3>
              <p>{action.desc}</p>
            </div>
          </a>
        ))}
      </div>

      {/* Stat Cards */}
      <div className="dashboard-grid" style={{ marginBottom: "1.5rem" }}>
        {statCards.map((card, i) => (
          <div key={i} className="glass-card col-span-3 stat-card tooltip-wrapper">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <span className="stat-label">{card.label}</span>
              {card.icon}
            </div>
            <span className="stat-value">{card.value}</span>
            <span className={`badge ${card.badgeClass}`} style={{ alignSelf: "flex-start", marginTop: "0.5rem" }}>
              {card.badge}
            </span>
            <span className="tooltip-text">{card.tooltip}</span>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        {/* AI Alerts Section */}
        <div className="glass-card col-span-8">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1.25rem", margin: 0 }}>AI Medical Alerts</h2>
            <span className="badge badge-primary animate-pulse">Live</span>
          </div>

          {aiAlerts.length === 0 ? (
            <div className="empty-state" style={{ padding: "2rem" }}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="48" height="48" style={{ color: "var(--success-color)", opacity: 0.5, marginBottom: "0.75rem" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <p style={{ fontWeight: 500 }}>All Clear!</p>
              <p style={{ fontSize: "0.85rem" }}>No active alerts. All systems are running smoothly.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {aiAlerts.slice(0, 4).map((alert: any, i: number) => (
                <div
                  key={i}
                  style={{
                    backgroundColor: "rgba(59, 130, 246, 0.05)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "12px",
                    padding: "1rem",
                    borderLeft: `4px solid ${alert.urgency === "HIGH" ? "var(--danger-color)" : "var(--warning-color)"}`,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                    <p style={{ fontWeight: 600, color: "var(--text-primary)", margin: 0 }}>{alert.title}</p>
                    <span className={`badge ${alert.urgency === "HIGH" ? "badge-danger" : "badge-warning"}`} style={{ fontSize: "0.7rem" }}>
                      {alert.urgency}
                    </span>
                  </div>
                  <p style={{ color: "var(--text-secondary)", lineHeight: 1.6, margin: 0, fontSize: "0.875rem" }}>
                    {alert.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Patient Queue */}
        <div className="glass-card col-span-4">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: "1.25rem", margin: 0 }}>Patient Queue</h2>
            <a href="/appointments" style={{ fontSize: "0.875rem" }}>View All</a>
          </div>

          <div className="list-group">
            {queue.length === 0 ? (
              <div className="empty-state" style={{ padding: "1.5rem" }}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="40" height="40" style={{ opacity: 0.4, marginBottom: "0.5rem" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
                </svg>
                <p style={{ fontWeight: 500 }}>No patients waiting</p>
                <p style={{ fontSize: "0.8rem" }}>Your queue is empty for today.</p>
              </div>
            ) : (
              queue.slice(0, 6).map((item: any) => (
                <div key={item.id} className="list-item">
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.patient_name}</div>
                    <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                      {item.time} &bull; {item.reason}
                    </div>
                  </div>
                  {getStatusBadge(item.status)}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
