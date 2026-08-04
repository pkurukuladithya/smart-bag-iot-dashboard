import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import smartBagBanner from "../assets/smart_bag_banner.png";

export default function Auth({ onAuthSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Please enter both email and password.");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;
        
        if (data.session) {
          onAuthSuccess(data.session);
        } else {
          setErrorMessage("Registration successful! You can now sign in.");
          // Switch to login tab automatically
          setIsSignUp(false);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;
        if (data.session) {
          onAuthSuccess(data.session);
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
      setErrorMessage(error.message || "An error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  }

  function handleUseDemo() {
    setEmail("demo@gmail.com");
    setPassword("demo123");
    setErrorMessage("");
  }

  return (
    <div className="auth-overlay">
      {/* Left side banner - Details, Bag Image, Features */}
      <div className="auth-left-banner">
        <div className="banner-top">
          <div className="logo-mark">
            <div className="logo-icon">🛡️</div>
            <span className="logo-text">Little<span>Gurd</span></span>
          </div>
          <div className="logo-tagline">Smart Bag. Safe Child. Peaceful Parent.</div>
        </div>

        <div className="banner-middle">
          <h1 className="banner-title">Smart Bag<br/>Smart <span>Care</span></h1>
          <p className="banner-subtitle">
            Real-time monitoring for special school children and parent peace of mind.
          </p>
          <div className="banner-bag-wrap">
            <img src={smartBagBanner} alt="LittleGurd Smart Bag" className="banner-bag-image" />
            <div className="banner-bag-glow"></div>
          </div>
        </div>

        <div className="banner-features">
          <div className="feature-item">
            <div className="feature-icon-circle">📍</div>
            <span className="feature-label">GPS Tracking</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon-circle">⚖️</div>
            <span className="feature-label">Weight Monitor</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon-circle">🔒</div>
            <span className="feature-label">Zip & Wear</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon-circle">🔋</div>
            <span className="feature-label">Battery Monitor</span>
          </div>
        </div>
      </div>

      {/* Right side panel - Login Form */}
      <div className="auth-right-panel">
        <div className="auth-card">
          <div className="auth-header">
            <h2>Welcome to LittleGurd</h2>
            <p>Please enter your details to access the dashboard</p>
          </div>

          <div className="auth-tabs">
            <button
              className={`auth-tab ${!isSignUp ? "active" : ""}`}
              onClick={() => { setIsSignUp(false); setErrorMessage(""); }}
              disabled={loading}
            >
              Sign In
            </button>
            <button
              className={`auth-tab ${isSignUp ? "active" : ""}`}
              onClick={() => { setIsSignUp(true); setErrorMessage(""); }}
              disabled={loading}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                placeholder="e.g. parent@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            {errorMessage && (
              <div className={`auth-message ${errorMessage.includes("successful") ? "success" : "error"}`}>
                {errorMessage.includes("successful") ? "✅" : "⚠️"} {errorMessage}
              </div>
            )}

            <button type="submit" className="btn-primary auth-submit-btn" disabled={loading}>
              {loading ? (
                <span className="btn-loading-text">Connecting...</span>
              ) : isSignUp ? (
                "Create Account"
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {!isSignUp && (
            <div className="auth-demo-hint">
              <p>Testing the system?</p>
              <button className="btn-demo-autofill" onClick={handleUseDemo} disabled={loading}>
                🔑 Use Demo Credentials
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
