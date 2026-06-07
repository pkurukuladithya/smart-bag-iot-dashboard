import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./App.css";

function App() {
  const [bags, setBags] = useState([]);
  const [selectedBag, setSelectedBag] = useState(null);

  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState(null);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [realtimeStatus, setRealtimeStatus] = useState("Connecting...");

  const [showAddBag, setShowAddBag] = useState(false);
  const [newBagCode, setNewBagCode] = useState("");
  const [newChildName, setNewChildName] = useState("");
  const [newParentName, setNewParentName] = useState("");
  const [copiedText, setCopiedText] = useState("");

  async function loadBags() {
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

    if (!selectedBag && data && data.length > 0) {
      setSelectedBag(data[0]);
    }
  }

  async function createNewBag() {
    setErrorMessage("");

    if (!newBagCode.trim() || !newChildName.trim()) {
      setErrorMessage("Bag code and child name are required.");
      return;
    }

    const { data, error } = await supabase
      .from("bags")
      .insert({
        bag_code: newBagCode.trim(),
        child_name: newChildName.trim(),
        parent_name: newParentName.trim() || null,
      })
      .select()
      .single();

    if (error) {
      console.error("Create bag error:", error);
      setErrorMessage(error.message);
      return;
    }

    setBags((oldBags) => [data, ...oldBags]);
    setSelectedBag(data);

    setNewBagCode("");
    setNewChildName("");
    setNewParentName("");
    setShowAddBag(false);

    copyToClipboard(data.id);
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);

      setTimeout(() => {
        setCopiedText("");
      }, 2500);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }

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
      console.error("Supabase fetch error:", error);
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    setHistory(data || []);
    setLatest(data?.[0] || null);
    setLoading(false);
  }

  async function loadDeviceStatusForBag(bagId) {
    if (!bagId) return;

    const { data, error } = await supabase
      .from("device_status")
      .select("*")
      .eq("bag_id", bagId)
      .maybeSingle();

    if (error) {
      console.error("Device status fetch error:", error);
      return;
    }

    setDeviceStatus(data);
  }

  function getAlertText(alertType) {
    if (!alertType) return "Normal";

    switch (alertType) {
      case "ZIP_OPEN":
        return "Zip is open";
      case "BAG_NOT_WORN":
        return "Bag is not worn";
      case "HEAVY_BAG":
        return "Bag is too heavy";
      case "LOW_BATTERY":
        return "Low battery";
      default:
        return alertType;
    }
  }

  function formatTime(dateValue) {
    if (!dateValue) return "-";
    return new Date(dateValue).toLocaleString();
  }

  const isOnline = deviceStatus?.is_online === true;

  useEffect(() => {
    loadBags();
  }, []);

  useEffect(() => {
    if (!selectedBag?.id) return;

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
          console.log("New telemetry received:", payload.new);
          setLatest(payload.new);
          setHistory((oldRows) => [payload.new, ...oldRows].slice(0, 10));
        }
      )
      .subscribe((status) => {
        console.log("Telemetry realtime status:", status);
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
          console.log("Device status changed:", payload.new);
          setDeviceStatus(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(telemetryChannel);
      supabase.removeChannel(deviceStatusChannel);
    };
  }, [selectedBag?.id]);

  return (
    <main className="page">
      <header className="header">
        <div>
          <p className="eyebrow">IoT Smart Bag Monitoring System</p>
          <h1>Smart Bag Dashboard</h1>
          <p className="subtitle">
            Manage multiple smart bags, copy Bag IDs, and monitor live telemetry
            from Supabase Cloud.
          </p>
        </div>

        <div className="top-actions">
          <button className="add-bag-btn" onClick={() => setShowAddBag(true)}>
            + Add New Bag
          </button>

          <div className={isOnline ? "connection-box online-box" : "connection-box offline-box"}>
            <span className={isOnline ? "dot online-dot" : "dot offline-dot"}></span>
            <div>
              <p>Device Status</p>
              <strong>{isOnline ? "ONLINE" : "OFFLINE"}</strong>
              <small>Last seen: {formatTime(deviceStatus?.last_seen)}</small>
            </div>
          </div>
        </div>
      </header>

      {copiedText && (
        <section className="copy-box">
          Bag ID copied: <strong>{copiedText}</strong>
        </section>
      )}

      {showAddBag && (
        <section className="card add-bag-panel">
          <div className="table-header">
            <div>
              <p className="card-label">Create Bag</p>
              <h2>Add New Smart Bag</h2>
            </div>

            <button className="danger-btn" onClick={() => setShowAddBag(false)}>
              Close
            </button>
          </div>

          <div className="form-grid">
            <div>
              <label>Bag Code</label>
              <input
                value={newBagCode}
                onChange={(e) => setNewBagCode(e.target.value)}
                placeholder="Example: BAG002"
              />
            </div>

            <div>
              <label>Child Name</label>
              <input
                value={newChildName}
                onChange={(e) => setNewChildName(e.target.value)}
                placeholder="Example: Demo Child 2"
              />
            </div>

            <div>
              <label>Parent Name</label>
              <input
                value={newParentName}
                onChange={(e) => setNewParentName(e.target.value)}
                placeholder="Example: Demo Parent"
              />
            </div>
          </div>

          <button className="create-btn" onClick={createNewBag}>
            Create Bag & Copy ID
          </button>
        </section>
      )}

      <section className="card">
        <div className="table-header">
          <div>
            <p className="card-label">Bag Selection</p>
            <h2>Available Smart Bags</h2>
          </div>

          <button onClick={loadBags}>Refresh Bags</button>
        </div>

        {bags.length === 0 ? (
          <p className="muted">No bags found. Click Add New Bag.</p>
        ) : (
          <div className="bag-list">
            {bags.map((bag) => (
              <div
                key={bag.id}
                className={selectedBag?.id === bag.id ? "bag-item active-bag" : "bag-item"}
              >
                <div>
                  <h3>{bag.bag_code}</h3>
                  <p>{bag.child_name}</p>
                  <small>{bag.id}</small>
                </div>

                <div className="bag-actions">
                  <button onClick={() => setSelectedBag(bag)}>View</button>
                  <button onClick={() => copyToClipboard(bag.id)}>Copy ID</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedBag && (
        <section className="system-row">
          <div className="mini-card">
            <p>Selected Bag</p>
            <strong>{selectedBag.bag_code}</strong>
            <small>{selectedBag.child_name}</small>
          </div>

          <div className="mini-card">
            <p>Bag ID for Python GUI</p>
            <strong className="bag-id-text">{selectedBag.id}</strong>
            <button onClick={() => copyToClipboard(selectedBag.id)}>Copy Bag ID</button>
          </div>

          <div className="mini-card">
            <p>Realtime Channel</p>
            <strong>{realtimeStatus}</strong>
          </div>
        </section>
      )}

      {errorMessage && (
        <section className="error-box">
          <h3>Supabase Error</h3>
          <p>{errorMessage}</p>
        </section>
      )}

      {!selectedBag ? (
        <section className="card">
          <h2>No bag selected</h2>
          <p>Select a bag or create a new one.</p>
        </section>
      ) : loading ? (
        <section className="card">
          <h2>Loading telemetry...</h2>
          <p>Connecting to Supabase database.</p>
        </section>
      ) : !latest ? (
        <section className="card">
          <h2>No telemetry data found for {selectedBag.bag_code}</h2>
          <p>Copy this Bag ID to Python GUI and send one telemetry record.</p>
        </section>
      ) : (
        <>
          {!isOnline && (
            <section className="offline-warning">
              <h2>Device is Offline</h2>
              <p>
                The last saved telemetry is shown below, but this smart bag
                simulator is currently offline.
              </p>
            </section>
          )}

          <section className="grid">
            <div className="card live-card">
              <p className="card-label">Latest Device</p>
              <h2>{latest.device_id}</h2>
              <p className="muted">Last telemetry: {formatTime(latest.created_at)}</p>
            </div>

            <div className="card">
              <p className="card-label">Weight</p>
              <h2>{latest.weight_kg} kg</h2>
              <p className={latest.weight_kg > 6 ? "danger" : "safe"}>
                {latest.weight_kg > 6 ? "Heavy bag detected" : "Normal weight"}
              </p>
            </div>

            <div className="card">
              <p className="card-label">Zip Status</p>
              <h2>{latest.zip_closed ? "Closed" : "Open"}</h2>
              <p className={latest.zip_closed ? "safe" : "danger"}>
                {latest.zip_closed ? "Bag is secured" : "Zip open alert"}
              </p>
            </div>

            <div className="card">
              <p className="card-label">Wearing Status</p>
              <h2>{latest.is_worn ? "Worn" : "Not Worn"}</h2>
              <p className={latest.is_worn ? "safe" : "danger"}>
                {latest.is_worn ? "Child is wearing the bag" : "Bag not worn"}
              </p>
            </div>
          </section>

          <section className="grid second-grid">
            <div className="card">
              <p className="card-label">GPS Location</p>
              <h2>
                {latest.latitude}, {latest.longitude}
              </h2>
              <p className="muted">Latitude and longitude from device</p>
            </div>

            <div className="card">
              <p className="card-label">Battery</p>
              <h2>{latest.battery_percent}%</h2>
              <p className={latest.battery_percent < 30 ? "danger" : "safe"}>
                {latest.battery_percent < 30 ? "Battery low" : "Battery healthy"}
              </p>
            </div>

            <div className={latest.alert_type ? "card alert-card" : "card normal-card"}>
              <p className="card-label">Current Alert</p>
              <h2>{getAlertText(latest.alert_type)}</h2>
              <p>{latest.alert_type ? "Action required" : "Everything looks good"}</p>
            </div>
          </section>

          <section className="card table-card">
            <div className="table-header">
              <div>
                <p className="card-label">History</p>
                <h2>Recent Telemetry Records</h2>
              </div>

              <button
                onClick={() => {
                  loadTelemetryForBag(selectedBag.id);
                  loadDeviceStatusForBag(selectedBag.id);
                }}
              >
                Refresh
              </button>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Device</th>
                    <th>Weight</th>
                    <th>Worn</th>
                    <th>Zip</th>
                    <th>Battery</th>
                    <th>Alert</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((row) => (
                    <tr key={row.id}>
                      <td>{new Date(row.created_at).toLocaleTimeString()}</td>
                      <td>{row.device_id}</td>
                      <td>{row.weight_kg} kg</td>
                      <td>{row.is_worn ? "Yes" : "No"}</td>
                      <td>{row.zip_closed ? "Closed" : "Open"}</td>
                      <td>{row.battery_percent}%</td>
                      <td className={row.alert_type ? "danger" : "safe"}>
                        {getAlertText(row.alert_type)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default App;