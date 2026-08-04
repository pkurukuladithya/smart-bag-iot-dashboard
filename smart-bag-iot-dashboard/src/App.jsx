import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./App.css";
import Auth from "./components/Auth";

/* ─── helpers ─────────────────────────────────────────────── */
function formatTime(d) {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

// eslint-disable-next-line no-unused-vars
function formatDateTime(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getAlertLabel(alertType) {
  switch (alertType) {
    case "ZIP_OPEN":     return "Zip Open";
    case "BAG_NOT_WORN": return "Bag Not Worn";
    case "HEAVY_BAG":    return "Heavy Bag";
    case "LOW_BATTERY":  return "Low Battery";
    default:             return alertType || "All Good";
  }
}

function getBatteryClass(pct) {
  if (pct >= 50) return "high";
  if (pct >= 30) return "medium";
  return "low";
}

// eslint-disable-next-line no-unused-vars
function shortId(id) {
  if (!id) return "";
  return id.slice(0, 8) + "…";
}

/* ─── sub-components ───────────────────────────────────────── */

/** Sidebar */
function Sidebar({ realtimeStatus }) {
  const navItems = [
    { icon: "🏠", label: "Dashboard", active: true },
    { icon: "🎒", label: "Bags" },
    { icon: "🔔", label: "Alerts" },
    { icon: "📋", label: "History" },
    { icon: "📡", label: "Devices" },
    { icon: "⚙️", label: "Settings" },
  ];
  const isLive = realtimeStatus === "SUBSCRIBED";

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon">🛡️</div>
          <span className="logo-text">Little<span>Gurd</span></span>
        </div>
        <div className="logo-tagline">Smart Bag. Safe Child. Peaceful Parent.</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main Menu</div>
        {navItems.map((item) => (
          <button
            key={item.label}
            className={`nav-item${item.active ? " active" : ""}`}
            aria-label={item.label}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className={`sidebar-realtime-badge${isLive ? "" : " connecting"}`}>
          <div className="pulse-dot"></div>
          {isLive ? "Realtime Live" : realtimeStatus === "Connecting..." ? "Connecting…" : realtimeStatus}
        </div>
      </div>
    </aside>
  );
}

/** Toast notification */
function Toast({ text }) {
  if (!text) return null;
  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div className="toast">
        <span className="toast-icon">✅</span>
        <div>
          <div className="toast-title">Bag ID Copied!</div>
          <div className="toast-sub">{text}</div>
        </div>
      </div>
    </div>
  );
}

/** Add Bag Modal */
function AddBagModal({ onClose, onCreate, errorMessage }) {
  const [code, setCode]   = useState("");
  const [child, setChild] = useState("");
  const [parent, setParent] = useState("");
  const [localErr, setLocalErr] = useState("");

  function handleCreate() {
    setLocalErr("");
    if (!code.trim() || !child.trim()) {
      setLocalErr("Bag Code and Child Name are required.");
      return;
    }
    onCreate(code.trim(), child.trim(), parent.trim());
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div>
            <div className="modal-header-icon">🎒</div>
            <h3 id="modal-title">Add New Smart Bag</h3>
            <p>Register a bag and copy its ID for the simulator</p>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">✕</button>
        </div>

        <div className="form-field">
          <label htmlFor="bag-code">Bag Code <span style={{ color: "var(--red)" }}>*</span></label>
          <input
            id="bag-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. LG-1003"
            autoFocus
          />
        </div>

        <div className="form-field">
          <label htmlFor="child-name">Child Name <span style={{ color: "var(--red)" }}>*</span></label>
          <input
            id="child-name"
            value={child}
            onChange={(e) => setChild(e.target.value)}
            placeholder="e.g. Ravi Kumar"
          />
        </div>

        <div className="form-field">
          <label htmlFor="parent-name">Parent / Guardian Name</label>
          <input
            id="parent-name"
            value={parent}
            onChange={(e) => setParent(e.target.value)}
            placeholder="e.g. Kumari Perera"
          />
        </div>

        {(localErr || errorMessage) && (
          <div className="validation-msg" role="alert">
            ⚠️ {localErr || errorMessage}
          </div>
        )}

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" id="create-bag-btn" onClick={handleCreate}>
            🎒 Create Bag &amp; Copy ID
          </button>
        </div>
      </div>
    </div>
  );
}

/** Statistics summary bar */
function StatsRow({ bags, latest, deviceStatus }) {
  const totalBags   = bags.length;
  const onlineBags  = deviceStatus?.is_online ? 1 : 0;
  const activeAlerts = latest?.alert_type ? 1 : 0;
  const batteryLow   = latest?.battery_percent < 30 ? 1 : 0;

  const stats = [
    {
      label: "Total Bags",
      value: totalBags,
      sub: "Registered bags",
      icon: "🎒",
      iconClass: "orange",
    },
    {
      label: "Online",
      value: onlineBags,
      sub: "Bags online",
      icon: "📡",
      iconClass: "green",
    },
    {
      label: "Alerts",
      value: activeAlerts,
      sub: "Active alerts",
      icon: "🔔",
      iconClass: "red",
    },
    {
      label: "Battery Low",
      value: batteryLow,
      sub: "Need charging",
      icon: "🪫",
      iconClass: "amber",
    },
  ];

  return (
    <div className="stats-row" role="region" aria-label="Statistics overview">
      {stats.map((s) => (
        <div className="stat-card" key={s.label}>
          <div className="stat-info">
            <p>{s.label}</p>
            <h3>{s.value}</h3>
            <small>{s.sub}</small>
          </div>
          <div className={`stat-icon ${s.iconClass}`}>{s.icon}</div>
        </div>
      ))}
    </div>
  );
}

/** Selected bag + GPS + Care card hero row */
function HeroRow({ selectedBag, latest, deviceStatus, onCopyId }) {
  const isOnline = deviceStatus?.is_online === true;

  if (!selectedBag) return null;

  return (
    <div className="hero-row" role="region" aria-label="Selected bag overview">
      {/* Selected Bag */}
      <div className="selected-bag-card">
        <div className="bag-visual" aria-hidden="true">🎒</div>
        <div className="selected-bag-info">
          <div className="selected-bag-label">Selected Bag</div>
          <div className="selected-bag-code">{selectedBag.bag_code}</div>
          <div className="selected-bag-child">{selectedBag.child_name}</div>

          <span className={`status-badge ${isOnline ? "online" : "offline"}`}>
            <span className="status-dot"></span>
            {isOnline ? "ONLINE" : "OFFLINE"}
          </span>

          <div className="last-seen-text">
            Last seen: {formatTime(deviceStatus?.last_seen)}
          </div>

          <button
            className="btn-copy-id"
            id="copy-bag-id-btn"
            onClick={() => onCopyId(selectedBag.id)}
            title={selectedBag.id}
          >
            📋 Copy Bag ID
          </button>
        </div>
      </div>

      {/* GPS Location */}
      <div className="location-card">
        <div className="card-section-label">📍 Current Location</div>
        {latest ? (
          <>
            <div className="gps-coords">
              {latest.latitude?.toFixed(6)}, {latest.longitude?.toFixed(6)}
            </div>
            <div className="gps-sub">GPS coordinates from device</div>
            <div className="map-placeholder" aria-label="Map placeholder">
              <div className="map-pin">📍</div>
              <div className="map-coords-chip">
                {latest.latitude?.toFixed(4)}, {latest.longitude?.toFixed(4)}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="gps-coords">—, —</div>
            <div className="gps-sub">No telemetry data yet</div>
            <div className="map-placeholder" aria-label="Map placeholder">
              <div className="map-pin">📍</div>
              <div className="map-coords-chip">Waiting for data…</div>
            </div>
          </>
        )}
      </div>

      {/* Care card */}
      <div className="care-card">
        <div className="care-card-emoji" aria-hidden="true">👨‍👩‍👧</div>
        <div className="care-card-text">
          <h3>Keeping every child safe, every step of the way.</h3>
          <p>Real-time smart bag monitoring for child safety and parent peace of mind.</p>
        </div>
        <div className="care-hearts" aria-hidden="true">
          <div className="heart-chip">🛡️</div>
          <div className="heart-chip">❤️</div>
          <div className="heart-chip">🎒</div>
        </div>
      </div>
    </div>
  );
}

/** Telemetry card grid */
function TelemetryCards({ latest }) {
  if (!latest) return null;

  const battClass = getBatteryClass(latest.battery_percent);
  const alertLabel = getAlertLabel(latest.alert_type);
  const isAlert = !!latest.alert_type;

  return (
    <div className="telemetry-grid" role="region" aria-label="Live telemetry">
      {/* Weight */}
      <div className="tele-card">
        <span className="tele-card-icon" aria-hidden="true">⚖️</span>
        <div className="tele-label">Weight</div>
        <div className="tele-value">{latest.weight_kg} <span style={{ fontSize: "14px", fontWeight: 500 }}>kg</span></div>
        <div className={`tele-sub ${latest.weight_kg > 6 ? "danger" : "safe"}`}>
          {latest.weight_kg > 6 ? "⚠️ Heavy bag" : "✓ Normal"}
        </div>
      </div>

      {/* Zip */}
      <div className="tele-card">
        <span className="tele-card-icon" aria-hidden="true">{latest.zip_closed ? "🔒" : "🔓"}</span>
        <div className="tele-label">Zip Status</div>
        <div className="tele-value">{latest.zip_closed ? "Closed" : "Open"}</div>
        <div className={`tele-sub ${latest.zip_closed ? "safe" : "danger"}`}>
          {latest.zip_closed ? "✓ Secured" : "⚠️ Zip open alert"}
        </div>
      </div>

      {/* Wearing */}
      <div className="tele-card">
        <span className="tele-card-icon" aria-hidden="true">{latest.is_worn ? "🙋" : "🚶"}</span>
        <div className="tele-label">Wearing Status</div>
        <div className="tele-value">{latest.is_worn ? "Worn" : "Not Worn"}</div>
        <div className={`tele-sub ${latest.is_worn ? "safe" : "warn"}`}>
          {latest.is_worn ? "✓ Good" : "⚠️ Not worn"}
        </div>
      </div>

      {/* Battery */}
      <div className="tele-card">
        <span className="tele-card-icon" aria-hidden="true">🔋</span>
        <div className="tele-label">Battery</div>
        <div className="tele-value">
          {latest.battery_percent}<span style={{ fontSize: "14px", fontWeight: 500 }}>%</span>
        </div>
        <div className={`tele-sub ${battClass === "low" ? "danger" : battClass === "medium" ? "warn" : "safe"}`}>
          {battClass === "low" ? "⚠️ Low battery" : battClass === "medium" ? "◑ Moderate" : "✓ Healthy"}
        </div>
        <div className="battery-bar-wrap" role="progressbar" aria-valuenow={latest.battery_percent} aria-valuemin="0" aria-valuemax="100">
          <div
            className={`battery-bar ${battClass}`}
            style={{ width: `${latest.battery_percent}%` }}
          ></div>
        </div>
      </div>

      {/* Alert */}
      <div className={`tele-card ${isAlert ? "alert-active" : "alert-good"}`}>
        <span className="tele-card-icon" aria-hidden="true">{isAlert ? "🚨" : "🛡️"}</span>
        <div className="tele-label">Current Alert</div>
        <div className="tele-value" style={{ fontSize: "17px" }}>{alertLabel}</div>
        <div className={`tele-sub ${isAlert ? "danger" : "safe"}`}>
          {isAlert ? "Action required" : "No alerts"}
        </div>
      </div>
    </div>
  );
}

/** Bag selector grid */
function BagSelector({ bags, selectedBag, onSelect, onCopy, onRefresh }) {
  if (bags.length === 0) {
    return (
      <div className="empty-state" role="status">
        <span className="empty-icon" aria-hidden="true">🎒</span>
        <h3>No Smart Bags Found</h3>
        <p>Register your first smart bag to start monitoring your child's school journey.</p>
        <button className="btn-primary" style={{ display: "inline-flex", gap: "6px" }} onClick={onRefresh}>
          🔄 Refresh
        </button>
      </div>
    );
  }

  return (
    <div className="bags-grid" role="list" aria-label="Smart bags list">
      {bags.map((bag) => {
        const isActive = selectedBag?.id === bag.id;
        return (
          <div
            key={bag.id}
            className={`bag-card${isActive ? " active-bag" : ""}`}
            role="listitem"
            onClick={() => onSelect(bag)}
          >
            <div className="bag-card-top">
              <div className="bag-icon-wrap" aria-hidden="true">🎒</div>
              {isActive && <div className="active-indicator" title="Currently selected"></div>}
            </div>
            <div className="bag-card-code">{bag.bag_code}</div>
            <div className="bag-card-child">👦 {bag.child_name}</div>
            {bag.parent_name && <div className="bag-card-parent">👨 {bag.parent_name}</div>}
            <div className="bag-card-id" title={bag.id}>ID: {bag.id}</div>
            <div className="bag-card-actions">
              <button
                className="btn-view"
                id={`view-bag-${bag.id}`}
                onClick={(e) => { e.stopPropagation(); onSelect(bag); }}
              >
                View
              </button>
              <button
                className="btn-copy"
                id={`copy-bag-${bag.id}`}
                onClick={(e) => { e.stopPropagation(); onCopy(bag.id); }}
                title="Copy Bag ID"
              >
                📋 Copy ID
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** History table */
function HistoryTable({ history, selectedBag, onRefresh }) {
  return (
    <div className="history-card">
      <div className="history-card-header">
        <div>
          <h3>Recent Activity</h3>
          <p>Last {history.length} telemetry records for {selectedBag?.bag_code}</p>
        </div>
        <button className="btn-refresh" id="refresh-history-btn" onClick={onRefresh}>
          🔄 Refresh
        </button>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Bag ID</th>
              <th>Weight</th>
              <th>Zip</th>
              <th>Worn</th>
              <th>Battery</th>
              <th>Alert</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", color: "var(--gray)", padding: "32px" }}>
                  No telemetry records yet
                </td>
              </tr>
            ) : (
              history.map((row) => {
                const alertLabel = getAlertLabel(row.alert_type);
                const alertChipClass = !row.alert_type ? "green" :
                  row.alert_type === "ZIP_OPEN" ? "amber" :
                  row.alert_type === "HEAVY_BAG" ? "amber" : "red";

                return (
                  <tr key={row.id}>
                    <td style={{ color: "var(--gray)", fontSize: "12px" }}>
                      {formatTime(row.created_at)}
                    </td>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: "12px" }}>
                        {selectedBag?.bag_code}
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${row.weight_kg > 6 ? "amber" : "green"}`}>
                        {row.weight_kg} kg
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${row.zip_closed ? "green" : "red"}`}>
                        {row.zip_closed ? "Closed" : "Open"}
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${row.is_worn ? "green" : "amber"}`}>
                        {row.is_worn ? "Yes" : "No"}
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${getBatteryClass(row.battery_percent) === "low" ? "red" : getBatteryClass(row.battery_percent) === "medium" ? "amber" : "green"}`}>
                        {row.battery_percent}%
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${alertChipClass}`}>
                        {alertLabel}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Alerts summary with CSS-only donut */
function AlertsSummary({ history }) {
  const total = history.length || 1;
  const goodCount  = history.filter(r => !r.alert_type).length;
  const zipCount   = history.filter(r => r.alert_type === "ZIP_OPEN").length;
  const heavyCount = history.filter(r => r.alert_type === "HEAVY_BAG").length;
  const otherCount = history.filter(r => r.alert_type && r.alert_type !== "ZIP_OPEN" && r.alert_type !== "HEAVY_BAG").length;

  const goodDeg  = (goodCount  / total) * 360;
  const zipDeg   = (zipCount   / total) * 360;
  const heavyDeg = (heavyCount / total) * 360;

  const goodPct  = Math.round((goodCount  / total) * 100);
  const zipPct   = Math.round((zipCount   / total) * 100);
  const heavyPct = Math.round((heavyCount / total) * 100);
  const otherPct = Math.round((otherCount / total) * 100);

  return (
    <div className="alerts-card">
      <div className="alerts-card-header">
        <h3>Alerts Summary</h3>
      </div>
      <div className="donut-wrap">
        <div
          className="donut"
          style={{
            "--good-deg":  goodDeg,
            "--zip-deg":   zipDeg,
            "--heavy-deg": heavyDeg,
          }}
          role="img"
          aria-label={`Alert breakdown: ${goodPct}% all good`}
        >
          <div className="donut-center">
            <strong>{goodPct}%</strong>
            <span>Good</span>
          </div>
        </div>

        <div className="alert-legend" role="list">
          {[
            { color: "var(--green)", label: "All Good",  pct: goodPct  },
            { color: "var(--amber)", label: "Zip Open",  pct: zipPct   },
            { color: "var(--red)",   label: "Heavy Bag", pct: heavyPct },
            { color: "#a78bfa",      label: "Not Worn",  pct: otherPct },
          ].map((item) => (
            <div className="alert-legend-row" key={item.label} role="listitem">
              <div className="legend-left">
                <div className="legend-dot" style={{ background: item.color }}></div>
                <span className="legend-label">{item.label}</span>
              </div>
              <span className="legend-pct">{item.pct}%</span>
            </div>
          ))}
          <div style={{ padding: "12px 0 0", textAlign: "center" }}>
            <button
              className="btn-secondary"
              style={{ width: "100%", fontSize: "13px" }}
              id="view-all-alerts-btn"
            >
              View All Alerts
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main App ─────────────────────────────────────────────── */
function App() {
  const [session, setSession] = useState(null);
  const [bags, setBags]               = useState([]);
  const [selectedBag, setSelectedBag] = useState(null);
  const [latest, setLatest]           = useState(null);
  const [history, setHistory]         = useState([]);
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [loading, setLoading]         = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [realtimeStatus, setRealtimeStatus] = useState("Connecting...");
  const [showAddBag, setShowAddBag]   = useState(false);
  const [copiedText, setCopiedText]   = useState("");
  const [createError, setCreateError] = useState("");

  /* ── load bags ── */
  const loadBags = useCallback(async function loadBags() {
    const { data, error } = await supabase
      .from("bags")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Bag fetch error:", error);
      setErrorMessage(error.message);
      return;
    }

    setBags(data || []);
    setSelectedBag((current) => current || data?.[0] || null);
  }, []);

  /* ── create bag ── */
  async function createNewBag(bagCode, childName, parentName) {
    setCreateError("");

    const { data, error } = await supabase
      .from("bags")
      .insert({
        bag_code:    bagCode,
        child_name:  childName,
        parent_name: parentName || null,
        parent_id:   session?.user?.id,
      })
      .select()
      .single();

    if (error) {
      console.error("Create bag error:", error);
      setCreateError(error.message);
      return;
    }

    setBags((old) => [data, ...old]);
    setSelectedBag(data);
    setShowAddBag(false);
    copyToClipboard(data.id);
  }

  /* ── copy to clipboard ── */
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(""), 3000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }

  /* ── load telemetry ── */
  async function loadTelemetryForBag(bagId) {
    if (!bagId) return;
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("telemetry")
      .select("*")
      .eq("bag_id", bagId)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Telemetry fetch error:", error);
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    setHistory(data || []);
    setLatest(data?.[0] || null);
    setLoading(false);
  }

  /* ── load device status ── */
  async function loadDeviceStatusForBag(bagId) {
    if (!bagId) return;
    const { data, error } = await supabase
      .from("device_status")
      .select("*")
      .eq("bag_id", bagId)
      .maybeSingle();

    if (error) {
      console.error("Device status error:", error);
      return;
    }
    setDeviceStatus(data);
  }

  const isOnline = deviceStatus?.is_online === true;

  /* ── initial load and auth listener ── */
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        loadBags();
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        loadBags();
      } else {
        setBags([]);
        setSelectedBag(null);
        setLatest(null);
        setHistory([]);
        setDeviceStatus(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadBags]);

  /* ── realtime subscriptions ── */
  useEffect(() => {
    if (!selectedBag?.id) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTelemetryForBag(selectedBag.id);
    loadDeviceStatusForBag(selectedBag.id);

    const telemetryChannel = supabase
      .channel(`telemetry-live-${selectedBag.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "telemetry",
          filter: `bag_id=eq.${selectedBag.id}`,
        },
        (payload) => {
          console.log("New telemetry:", payload.new);
          setLatest(payload.new);
          setHistory((old) => [payload.new, ...old].slice(0, 10));
        }
      )
      .subscribe((status) => {
        console.log("Telemetry realtime:", status);
        setRealtimeStatus(status);
      });

    const deviceStatusChannel = supabase
      .channel(`device-status-live-${selectedBag.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "device_status",
          filter: `bag_id=eq.${selectedBag.id}`,
        },
        (payload) => {
          console.log("Device status update:", payload.new);
          setDeviceStatus(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(telemetryChannel);
      supabase.removeChannel(deviceStatusChannel);
    };
  }, [selectedBag?.id]);

  /* ── render ── */
  if (loading && !session) {
    return (
      <div className="auth-overlay">
        <div className="auth-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '200px' }}>
          <div className="loading-spinner" aria-hidden="true"></div>
          <p style={{ marginTop: '16px', color: 'var(--gray)', fontWeight: '600' }}>Checking session...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Auth onAuthSuccess={(sess) => setSession(sess)} />;
  }

  return (
    <div className="app-shell">
      <Sidebar realtimeStatus={realtimeStatus} />

      <div className="main-content">
        {/* Top Header */}
        <header className="top-header">
          <div className="header-left">
            <h2>Dashboard Overview</h2>
            <p>Real-time monitoring of your smart bags</p>
          </div>
          <div className="header-right">
            <div className="live-badge" role="status" aria-live="polite">
              <div className="dot"></div>
              Live
            </div>
            {deviceStatus?.last_seen && (
              <span style={{ fontSize: "12px", color: "var(--gray)" }}>
                Last updated: {formatTime(deviceStatus.last_seen)}
              </span>
            )}
            <div className="profile-chip" role="button" tabIndex={0} aria-label="Parent User profile">
              <div className="avatar" aria-hidden="true">
                {session?.user?.email?.charAt(0).toUpperCase() || 'P'}
              </div>
              <span>{session?.user?.email?.split("@")[0] || 'Parent User'}</span>
            </div>
            <button
              className="btn-secondary"
              style={{
                padding: "8px 14px",
                borderRadius: "var(--radius-sm)",
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                border: "1px solid var(--border)",
                background: "var(--page-bg)",
                cursor: "pointer",
                fontWeight: "600",
                fontFamily: "var(--font)"
              }}
              onClick={() => supabase.auth.signOut()}
            >
              🚪 Sign Out
            </button>
            <button
              className="btn-add-bag"
              id="add-new-bag-btn"
              onClick={() => setShowAddBag(true)}
            >
              <span aria-hidden="true">+</span>
              <span>Add New Bag</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content">
          {/* Error Banner */}
          {errorMessage && (
            <div className="error-banner" role="alert">
              <span className="err-icon">⚠️</span>
              <div>
                <strong>Supabase Error</strong>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Stats Row */}
          <StatsRow bags={bags} latest={latest} deviceStatus={deviceStatus} />

          {/* Hero Row — selected bag + GPS + care */}
          {selectedBag && (
            <HeroRow
              selectedBag={selectedBag}
              latest={latest}
              deviceStatus={deviceStatus}
              onCopyId={copyToClipboard}
            />
          )}

          {/* No bag selected empty state */}
          {!selectedBag && (
            <div className="empty-state" role="status">
              <span className="empty-icon" aria-hidden="true">🎒</span>
              <h3>No Bag Selected</h3>
              <p>Select a smart bag from the list below or add your first bag to get started.</p>
              <button
                className="btn-primary"
                style={{ display: "inline-flex", gap: "8px" }}
                onClick={() => setShowAddBag(true)}
              >
                + Add New Bag
              </button>
            </div>
          )}

          {/* Offline warning */}
          {selectedBag && !isOnline && deviceStatus && (
            <div className="offline-alert" role="alert">
              <span style={{ fontSize: "20px" }}>📴</span>
              <div>
                <h4>Device is Offline</h4>
                <p>Showing last saved telemetry. Simulator is currently offline.</p>
              </div>
            </div>
          )}

          {/* Telemetry loading */}
          {selectedBag && loading && (
            <div className="empty-state" role="status" aria-live="polite">
              <div className="loading-spinner" aria-hidden="true"></div>
              <h3>Loading Telemetry…</h3>
              <p>Connecting to Supabase and fetching live data.</p>
            </div>
          )}

          {/* No telemetry */}
          {selectedBag && !loading && !latest && (
            <div className="empty-state" role="status">
              <span className="empty-icon" aria-hidden="true">📡</span>
              <h3>No Telemetry Data Yet</h3>
              <p>
                Copy the Bag ID <strong>{selectedBag.id}</strong> and paste it into
                your Python simulator to start sending data.
              </p>
              <button
                className="btn-primary"
                style={{ display: "inline-flex", gap: "8px" }}
                id="copy-id-empty-btn"
                onClick={() => copyToClipboard(selectedBag.id)}
              >
                📋 Copy Bag ID
              </button>
            </div>
          )}

          {/* Live telemetry cards */}
          {selectedBag && !loading && latest && (
            <TelemetryCards latest={latest} />
          )}

          {/* Bags section */}
          <div className="section-header">
            <div>
              <div className="section-title">Smart Bags</div>
              <div className="section-sub">Select a bag to view its live telemetry</div>
            </div>
            <button className="btn-refresh" id="refresh-bags-btn" onClick={loadBags}>
              🔄 Refresh Bags
            </button>
          </div>

          <BagSelector
            bags={bags}
            selectedBag={selectedBag}
            onSelect={setSelectedBag}
            onCopy={copyToClipboard}
            onRefresh={loadBags}
          />

          {/* Bottom row — history + alerts */}
          {selectedBag && !loading && (
            <div className="bottom-row">
              <HistoryTable
                history={history}
                selectedBag={selectedBag}
                onRefresh={() => {
                  loadTelemetryForBag(selectedBag.id);
                  loadDeviceStatusForBag(selectedBag.id);
                }}
              />
              <AlertsSummary history={history} />
            </div>
          )}
        </main>
      </div>

      {/* Modal */}
      {showAddBag && (
        <AddBagModal
          onClose={() => { setShowAddBag(false); setCreateError(""); }}
          onCreate={createNewBag}
          errorMessage={createError}
        />
      )}

      {/* Toast */}
      <Toast text={copiedText} />
    </div>
  );
}

export default App;
