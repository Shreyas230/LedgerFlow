import { GoogleIcon, MoonIcon, SunIcon, WalletIcon } from './Icons';

export function AuthScreen({ onSignIn, signingIn, authError, theme, onToggleTheme }) {
  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <div className="brand-lockup">
          <span className="brand-badge">
            <WalletIcon size={19} />
          </span>
          <span className="brand-name">LedgerFlow</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
        </button>
      </header>

      <main className="auth-main">
        <section className="auth-hero">
          <span className="eyebrow-pill">Real-time Cloud Sync • Firebase</span>
          <h1>
            Track every rupee.
            <br />
            <span className="gradient-text">Master your month.</span>
          </h1>
          <p className="auth-lead">
            A fast, clutter-free personal expense tracker backed by Google Sign-In and
            Cloud Firestore—accessible from your phone, laptop, or anywhere on the web.
          </p>

          <div className="auth-feature-grid">
            <div className="feature-mini-card">
              <span className="feature-dot" style={{ backgroundColor: '#10b981' }} />
              <div>
                <strong>Instant Sync</strong>
                <p>Live Firestore updates across every signed-in device.</p>
              </div>
            </div>
            <div className="feature-mini-card">
              <span className="feature-dot" style={{ backgroundColor: '#3b82f6' }} />
              <div>
                <strong>Visual Breakdown</strong>
                <p>Category insights, daily trends, and monthly budget guardrails.</p>
              </div>
            </div>
            <div className="feature-mini-card">
              <span className="feature-dot" style={{ backgroundColor: '#8b5cf6' }} />
              <div>
                <strong>Private by Design</strong>
                <p>Strict per-user Firestore security rules protect your ledger.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-preview-banner">
              <div className="preview-stat">
                <span>This Month</span>
                <strong className="mono">₹14,820</strong>
              </div>
              <div className="preview-progress">
                <div className="preview-progress-bar" style={{ width: '59%' }} />
              </div>
              <div className="preview-chips">
                <span>Food 38%</span>
                <span>Groceries 27%</span>
                <span>Travel 19%</span>
              </div>
            </div>

            <div className="auth-card-body">
              <h2>Welcome back</h2>
              <p>Sign in with your Google account to open your personal expense workspace.</p>

              <button
                type="button"
                className="google-signin-btn"
                onClick={onSignIn}
                disabled={signingIn}
              >
                <GoogleIcon size={19} />
                <span>{signingIn ? 'Connecting to Google...' : 'Continue with Google'}</span>
              </button>

              {authError && (
                <div className="form-error" role="alert">
                  {authError}
                </div>
              )}

              <p className="auth-footnote">
                Your data is stored under your private Firebase UID and never shared.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
