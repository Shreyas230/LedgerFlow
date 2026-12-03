import { useEffect, useState } from 'react';
import {
  CATEGORIES,
  CURRENCY_MAP,
  PAYMENT_METHODS,
  getLocalDateString,
} from '../constants/categories';
import { CategoryIcon, XIcon } from './Icons';

const QUICK_AMOUNTS_BY_CURRENCY = {
  INR: [100, 250, 500, 1000],
  USD: [10, 25, 50, 100],
  EUR: [10, 25, 50, 100],
  GBP: [10, 25, 50, 100],
};

export function ExpenseModal({
  onClose,
  onSave,
  editingExpense,
  currency,
}) {
  const [amount, setAmount] = useState(editingExpense ? String(editingExpense.amount) : '');
  const [merchant, setMerchant] = useState(editingExpense?.merchant || '');
  const [category, setCategory] = useState(editingExpense?.category || 'food');
  const [paymentMethod, setPaymentMethod] = useState(editingExpense?.paymentMethod || 'UPI');
  const [date, setDate] = useState(editingExpense?.date || getLocalDateString());
  const [note, setNote] = useState(editingExpense?.note || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const currencySymbol = (CURRENCY_MAP[currency] || CURRENCY_MAP.INR).symbol;
  const quickAmounts = QUICK_AMOUNTS_BY_CURRENCY[currency] || QUICK_AMOUNTS_BY_CURRENCY.INR;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!merchant.trim()) {
      setError('Please enter a merchant or description.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSave({
        amount: Math.round(numericAmount * 100) / 100,
        merchant: merchant.trim(),
        category,
        paymentMethod,
        date,
        note,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save expense. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="expense-modal-title">
              {editingExpense ? 'Edit Expense' : 'Add Expense'}
            </h2>
            <p className="modal-subtitle">
              {editingExpense
                ? 'Update details and sync instantly to Firestore'
                : 'Log a transaction to your personal ledger'}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="amount-hero-field">
            <label htmlFor="exp-amount" className="field-label">Amount</label>
            <div className="amount-input-wrap">
              <span className="currency-prefix">{currencySymbol}</span>
              <input
                id="exp-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="amount-input mono"
                autoFocus
                required
              />
            </div>
            <div className="quick-chips">
              {quickAmounts.map((val) => (
                <button
                  key={val}
                  type="button"
                  className="chip-btn mono"
                  onClick={() => setAmount(String(val))}
                >
                  +{currencySymbol}{val}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="field-group">
              <label htmlFor="exp-merchant" className="field-label">Merchant / Title</label>
              <input
                id="exp-merchant"
                type="text"
                maxLength={120}
                placeholder="e.g. Swiggy, Uber, Amazon"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="text-input"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="exp-date" className="field-label">Date</label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="text-input"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Category</span>
            <div className="category-grid">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`category-pill ${selected ? 'is-selected' : ''}`}
                    style={
                      selected
                        ? {
                            borderColor: cat.color,
                            backgroundColor: cat.softBg,
                            color: cat.color,
                          }
                        : undefined
                    }
                    onClick={() => setCategory(cat.id)}
                  >
                    <CategoryIcon categoryId={cat.id} size={15} />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-row">
            <div className="field-group">
              <label htmlFor="exp-payment" className="field-label">Payment Method</label>
              <select
                id="exp-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="text-input"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="exp-note" className="field-label">Note (optional)</label>
              <input
                id="exp-note"
                type="text"
                maxLength={140}
                placeholder="Lunch with team, monthly bill..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="text-input"
              />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingExpense
                  ? 'Save Changes'
                  : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
