import { useEffect, useState } from 'react';
import { CURRENCIES, CURRENCY_MAP } from '../constants/categories';
import { XIcon } from './Icons';

export function SettingsModal({ onClose, settings, onSave }) {
  const [monthlyBudget, setMonthlyBudget] = useState(String(settings.monthlyBudget ?? 25000));
  const [currency, setCurrency] = useState(settings.currency || 'INR');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const currencySymbol = (CURRENCY_MAP[currency] || CURRENCY_MAP.INR).symbol;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = parseFloat(monthlyBudget);
    if (!Number.isFinite(numeric) || numeric < 0) {
      setError('Budget must be 0 or greater.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ monthlyBudget: Math.round(numeric), currency });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card modal-card-sm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="settings-modal-title">Budget & Preferences</h2>
            <p className="modal-subtitle">Synced across all your devices via Firestore</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="field-group">
            <label htmlFor="pref-currency" className="field-label">Display Currency</label>
            <select
              id="pref-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="text-input"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="pref-budget" className="field-label">
              Monthly Spending Limit ({currencySymbol})
            </label>
            <input
              id="pref-budget"
              type="number"
              min="0"
              step="100"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              className="text-input mono"
              placeholder="25000"
            />
            <span className="field-hint">Set to 0 to hide budget progress tracking.</span>
          </div>

          {error && <div className="form-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
