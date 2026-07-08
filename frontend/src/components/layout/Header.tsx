"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const API = "http://localhost:8000";

export default function Header() {
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    fetch(`${API}/api/dashboard/stats`)
      .then((res) => res.json())
      .then((data) => setAlerts(data.ai_alerts || []))
      .catch(() => {});
  }, []);

  // Global Ctrl+K shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        inputRef.current?.blur();
        setShowSearchResults(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Live search patients
  useEffect(() => {
    if (search.trim().length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`${API}/api/patients?search=${encodeURIComponent(search.trim())}`)
        .then((r) => r.json())
        .then((data) => {
          setSearchResults(data.slice(0, 5));
          setShowSearchResults(true);
        })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && search.trim()) {
      router.push(`/patients?search=${encodeURIComponent(search.trim())}`);
      setSearch("");
      setShowSearchResults(false);
    }
  };

  const handleSelectResult = (patient: any) => {
    setShowSearchResults(false);
    setSearch("");
    router.push(`/patients?search=${encodeURIComponent(patient.mrn)}`);
  };

  return (
    <header className="app-header">
      <div className="header-search" ref={searchRef} style={{ position: "relative" }}>
        <svg
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          style={{ color: "var(--text-secondary)" }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          ></path>
        </svg>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search patients, records..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleSearch}
          onFocus={() => {
            if (searchResults.length > 0) setShowSearchResults(true);
          }}
        />
        <span className="search-shortcut-hint">Ctrl+K</span>

        {/* Live search results dropdown */}
        {showSearchResults && searchResults.length > 0 && (
          <div className="search-results-dropdown">
            {searchResults.map((p: any) => (
              <div
                key={p.id}
                className="search-result-item"
                onClick={() => handleSelectResult(p)}
              >
                <div className="search-result-avatar">
                  {p.first_name?.[0]}
                  {p.last_name?.[0]}
                </div>
                <div className="search-result-info">
                  <div className="name">
                    {p.first_name} {p.last_name}
                  </div>
                  <div className="detail">
                    MRN: {p.mrn} • {p.gender} • {p.blood_group || "—"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="header-actions">
        {/* Notifications */}
        <div className="notification-wrapper" ref={notifRef}>
          <button
            className="btn-icon"
            aria-label="Notifications"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <svg
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              width="20"
              height="20"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              ></path>
            </svg>
          </button>
          {alerts.length > 0 && (
            <span className="notification-badge">{alerts.length}</span>
          )}

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-header">
                Notifications ({alerts.length})
              </div>
              {alerts.length === 0 ? (
                <div
                  style={{
                    padding: "1.5rem",
                    textAlign: "center",
                    color: "var(--text-secondary)",
                  }}
                >
                  No new notifications
                </div>
              ) : (
                alerts.slice(0, 8).map((alert: any, i: number) => (
                  <div key={i} className="notification-item">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        marginBottom: "0.25rem",
                      }}
                    >
                      <span
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          backgroundColor:
                            alert.urgency === "HIGH"
                              ? "var(--danger-color)"
                              : "var(--warning-color)",
                          flexShrink: 0,
                        }}
                      ></span>
                      <span
                        style={{ fontWeight: 600, fontSize: "0.875rem" }}
                      >
                        {alert.title}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.8rem",
                        color: "var(--text-secondary)",
                        paddingLeft: "1rem",
                      }}
                    >
                      {alert.description}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="profile-btn">
          <div className="profile-avatar">Dr</div>
          <span>Dr. Smith</span>
        </div>
      </div>
    </header>
  );
}
