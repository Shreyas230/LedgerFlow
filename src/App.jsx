import { useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  CATEGORIES,
  CURRENCY_MAP,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getCategory,
  getLocalDateString,
  getMonthKey,
} from './constants/categories';
import {
  DEFAULT_SETTINGS,
  addExpense,
  deleteExpense,
  saveSettings,
  subscribeToExpenses,
  subscribeToSettings,
  updateExpense,
} from './services/expenses';
import { AuthScreen } from './components/AuthScreen';
import { CategoryDonutChart, SpendingTrendChart } from './components/Charts';
import { ExpenseModal } from './components/ExpenseModal';
import {
  CalendarIcon,
  CategoryIcon,
  DownloadIcon,
  EditIcon,
  LogOutIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
  TrashIcon,
  TrendingUpIcon,
  WalletIcon,
} from './components/Icons';
import { SettingsModal } from './components/SettingsModal';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('ledgerflow-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [theme, setTheme] = useState(getInitialTheme);
  const [expenses, setExpenses] = useState([]);
  const [loadedUid, setLoadedUid] = useState(null);
  const [dataError, setDataError] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const dataLoading = Boolean(user) && loadedUid !== user.uid && !dataError;

  const currentMonthKey = getLocalDateString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');

  // Quick add inline bar state
  const [quickAmount, setQuickAmount] = useState('');
  const [quickMerchant, setQuickMerchant] = useState('');
  const [quickCategory, setQuickCategory] = useState('food');
  const [quickSubmitting, setQuickSubmitting] = useState(false);

  // Modals & confirmations
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('ledgerflow-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      if (err?.code && err.code !== 'auth/null-user') {
        setAuthError(err.message || 'Sign-in redirect failed.');
      }
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setExpenses([]);
        setSettings(DEFAULT_SETTINGS);
        setDataError('');
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const unsubExpenses = subscribeToExpenses(
      user.uid,
      (items) => {
        setExpenses(items);
        setLoadedUid(user.uid);
        setDataError('');
      },
      (err) => {
        setLoadedUid(user.uid);
        setDataError(
          err?.code === 'permission-denied'
            ? 'Firestore permission denied. Deploy firestore.rules or check Firebase rules.'
            : err?.message || 'Unable to sync expenses.'
        );
      }
    );

    const unsubSettings = subscribeToSettings(
      user.uid,
      (prefs) => setSettings(prefs),
      () => {
        // Fallback silently to defaults if settings cannot be read yet
      }
    );

    return () => {
      unsubExpenses();
      unsubSettings();
    };
  }, [user]);

  const showToast = (message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  };

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setAuthError(redirectErr?.message || 'Popup was blocked. Please allow popups.');
        }
      } else if (err?.code === 'auth/unauthorized-domain') {
        setAuthError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err?.message || 'Failed to sign in with Google.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      showToast('Could not sign out. Please try again.', 'error');
    }
  };

  const availableMonths = useMemo(() => {
    const monthSet = new Set([currentMonthKey]);
    for (const exp of expenses) {
      const m = getMonthKey(exp.date);
      if (m) monthSet.add(m);
    }
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [expenses, currentMonthKey]);

  const monthExpenses = useMemo(() => {
    if (selectedMonth === 'all') return expenses;
    return expenses.filter((exp) => getMonthKey(exp.date) === selectedMonth);
  }, [expenses, selectedMonth]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = monthExpenses.filter((exp) => {
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        exp.merchant.toLowerCase().includes(q) ||
        (exp.note && exp.note.toLowerCase().includes(q)) ||
        (exp.paymentMethod && exp.paymentMethod.toLowerCase().includes(q)) ||
        getCategory(exp.category).label.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.timestampMillis - a.timestampMillis;
    });
  }, [monthExpenses, categoryFilter, searchQuery, sortBy]);

  const stats = useMemo(() => {
    const todayStr = getLocalDateString();
    let periodTotal = 0;
    let todayTotal = 0;
    const catTotals = {};

    for (const exp of monthExpenses) {
      periodTotal += exp.amount;
      catTotals[exp.category] = (catTotals[exp.category] || 0) + exp.amount;
    }

    for (const exp of expenses) {
      if (exp.date === todayStr) todayTotal += exp.amount;
    }

    const avgTxn = monthExpenses.length > 0 ? periodTotal / monthExpenses.length : 0;
    let topCategory = null;
    for (const [catId, val] of Object.entries(catTotals)) {
      if (!topCategory || val > topCategory.amount) {
        topCategory = {
          meta: getCategory(catId),
          amount: val,
          pct: periodTotal > 0 ? (val / periodTotal) * 100 : 0,
        };
      }
    }

    const budgetTarget = settings.monthlyBudget || 0;
    const activeBudgetSpent =
      selectedMonth === 'all'
        ? expenses
            .filter((e) => getMonthKey(e.date) === currentMonthKey)
            .reduce((sum, e) => sum + e.amount, 0)
        : periodTotal;

    const budgetPct = budgetTarget > 0 ? (activeBudgetSpent / budgetTarget) * 100 : 0;

    return {
      periodTotal,
      todayTotal,
      avgTxn,
      topCategory,
      budgetTarget,
      activeBudgetSpent,
      budgetPct,
      budgetRemaining: budgetTarget - activeBudgetSpent,
    };
  }, [monthExpenses, expenses, settings.monthlyBudget, selectedMonth, currentMonthKey]);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const num = parseFloat(quickAmount);
    if (!Number.isFinite(num) || num <= 0 || !quickMerchant.trim()) {
      showToast('Enter both a valid amount and merchant.', 'error');
      return;
    }
    setQuickSubmitting(true);
    try {
      await addExpense(user.uid, {
        amount: Math.round(num * 100) / 100,
        merchant: quickMerchant.trim(),
        category: quickCategory,
        paymentMethod: 'UPI',
        date:
          selectedMonth !== 'all' && selectedMonth !== currentMonthKey
            ? `${selectedMonth}-01`
            : getLocalDateString(),
        note: '',
      });
      setQuickAmount('');
      setQuickMerchant('');
      showToast('Expense added');
    } catch (err) {
      showToast(err?.message || 'Failed to add expense.', 'error');
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleSaveExpense = async (payload) => {
    if (editingExpense) {
      await updateExpense(user.uid, editingExpense.id, payload);
      showToast('Expense updated');
    } else {
      await addExpense(user.uid, payload);
      showToast('Expense added');
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await deleteExpense(user.uid, id);
      setConfirmDeleteId(null);
      showToast('Expense deleted');
    } catch (err) {
      showToast(err?.message || 'Failed to delete expense.', 'error');
    }
  };

  const handleSaveSettings = async (nextSettings) => {
    await saveSettings(user.uid, nextSettings);
    showToast('Preferences saved');
  };

  const handleExportCsv = () => {
    if (filteredExpenses.length === 0) {
      showToast('No expenses to export.', 'error');
      return;
    }
    const headers = ['Date', 'Merchant', 'Category', 'Payment Method', 'Amount', 'Currency', 'Note'];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredExpenses.map((e) =>
      [
        e.date,
        e.merchant,
        getCategory(e.category).label,
        e.paymentMethod,
        e.amount,
        settings.currency,
        e.note,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ledgerflow-expenses-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredExpenses.length} transactions`);
  };

  if (!authReady) {
    return (
      <div className="splash-screen">
        <div className="splash-spinner" />
        <p>Loading LedgerFlow...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onSignIn={handleGoogleSignIn}
        signingIn={signingIn}
        authError={authError}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
    );
  }

  const currencySymbol = (CURRENCY_MAP[settings.currency] || CURRENCY_MAP.INR).symbol;
  const budgetBarTone =
    stats.budgetPct >= 100
      ? 'var(--danger)'
      : stats.budgetPct >= 75
        ? 'var(--warning)'
        : 'var(--accent)';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-lockup">
            <span className="brand-badge">
              <WalletIcon size={18} />
            </span>
            <div>
              <span className="brand-name">LedgerFlow</span>
              <span className="brand-sub">Cloud Synced</span>
            </div>
          </div>

          <div className="topbar-controls">
            <div className="month-select-wrap">
              <CalendarIcon size={15} />
              <select
                aria-label="Filter by month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="month-select"
              >
                <option value="all">All Time</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn-primary topbar-add-btn"
              onClick={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
            >
              <PlusIcon size={16} />
              <span>Add Expense</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setSettingsModalOpen(true)}
              title="Budget & Currency Settings"
              aria-label="Budget and Currency Settings"
            >
              <SettingsIcon size={18} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
            </button>

            <div className="user-pill">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="user-avatar"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="user-avatar-fallback">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </span>
              )}
              <span className="user-name">{user.displayName?.split(' ')[0] || 'Account'}</span>
              <button
                type="button"
                className="signout-btn"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOutIcon size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="dashboard-container">
        {dataError && (
          <div className="alert-banner" role="alert">
            <span>{dataError}</span>
          </div>
        )}

        {/* KPI Cards */}
        <section className="kpi-grid" aria-label="Spending Summary">
          <article className="kpi-card kpi-card-highlight">
            <div className="kpi-head">
              <span className="kpi-label">
                {selectedMonth === 'all' ? 'All-Time Spend' : formatMonthLabel(selectedMonth)}
              </span>
              <span className="kpi-badge">{monthExpenses.length} txns</span>
            </div>
            <div className="kpi-value mono">
              {formatCurrency(stats.periodTotal, settings.currency)}
            </div>
            <p className="kpi-foot">
              Avg {formatCurrency(stats.avgTxn, settings.currency)} per transaction
            </p>
          </article>

          <article className="kpi-card">
            <div className="kpi-head">
              <span className="kpi-label">
                {selectedMonth === 'all' ? 'This Month Budget' : 'Monthly Budget'}
              </span>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setSettingsModalOpen(true)}
              >
                Edit
              </button>
            </div>
            {stats.budgetTarget > 0 ? (
              <>
                <div className="kpi-value mono">
                  {stats.budgetRemaining >= 0
                    ? `${formatCurrency(stats.budgetRemaining, settings.currency)} left`
                    : `${formatCurrency(Math.abs(stats.budgetRemaining), settings.currency)} over`}
                </div>
                <div className="budget-progress-track">
                  <div
                    className="budget-progress-fill"
                    style={{
                      width: `${Math.min(stats.budgetPct, 100)}%`,
                      backgroundColor: budgetBarTone,
                    }}
                  />
                </div>
                <p className="kpi-foot">
                  {stats.budgetPct.toFixed(0)}% of{' '}
                  {formatCurrency(stats.budgetTarget, settings.currency)} limit
                </p>
              </>
            ) : (
              <>
                <div className="kpi-value muted">No limit set</div>
                <p className="kpi-foot">Click Edit to set a monthly budget target.</p>
              </>
            )}
          </article>

          <article className="kpi-card">
            <div className="kpi-head">
              <span className="kpi-label">Today&apos;s Spend</span>
              <TrendingUpIcon size={16} className="kpi-icon-muted" />
            </div>
            <div className="kpi-value mono">
              {formatCurrency(stats.todayTotal, settings.currency)}
            </div>
            <p className="kpi-foot">Updated live in Cloud Firestore</p>
          </article>

          <article className="kpi-card">
            <div className="kpi-head">
              <span className="kpi-label">Top Category</span>
              {stats.topCategory && (
                <span
                  className="kpi-cat-dot"
                  style={{ backgroundColor: stats.topCategory.meta.color }}
                />
              )}
            </div>
            {stats.topCategory ? (
              <>
                <div className="kpi-value kpi-value-text">
                  {stats.topCategory.meta.label}
                </div>
                <p className="kpi-foot mono">
                  {formatCurrency(stats.topCategory.amount, settings.currency)} (
                  {stats.topCategory.pct.toFixed(0)}%)
                </p>
              </>
            ) : (
              <>
                <div className="kpi-value muted">—</div>
                <p className="kpi-foot">No expenses in this period</p>
              </>
            )}
          </article>
        </section>

        {/* Quick Add Bar */}
        <section className="panel quick-add-panel" aria-label="Quick add expense">
          <form onSubmit={handleQuickAdd} className="quick-add-form">
            <div className="quick-add-title">
              <strong>Quick Log</strong>
              <span>Fast entry for today</span>
            </div>

            <div className="quick-amount-box">
              <span className="quick-currency">{currencySymbol}</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Amount"
                value={quickAmount}
                onChange={(e) => setQuickAmount(e.target.value)}
                className="text-input mono"
                aria-label="Quick amount"
                required
              />
            </div>

            <input
              type="text"
              maxLength={120}
              placeholder="Where did you spend? (e.g. Coffee, Metro, Groceries)"
              value={quickMerchant}
              onChange={(e) => setQuickMerchant(e.target.value)}
              className="text-input quick-merchant-input"
              aria-label="Merchant or description"
              required
            />

            <select
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value)}
              className="text-input quick-cat-select"
              aria-label="Category"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="btn-primary quick-submit-btn"
              disabled={quickSubmitting}
            >
              <PlusIcon size={16} />
              <span>{quickSubmitting ? 'Adding...' : 'Add'}</span>
            </button>
          </form>
        </section>

        {/* Analytics Row */}
        <section className="analytics-grid" aria-label="Spending Analytics">
          <div className="panel chart-panel">
            <div className="panel-header">
              <div>
                <h2>Spending Trend</h2>
                <p className="panel-subtitle">
                  {selectedMonth === 'all'
                    ? 'Month-over-month totals'
                    : `Daily activity in ${formatMonthLabel(selectedMonth)}`}
                </p>
              </div>
            </div>
            <SpendingTrendChart
              expenses={monthExpenses}
              selectedMonth={selectedMonth}
              currency={settings.currency}
            />
          </div>

          <div className="panel chart-panel">
            <div className="panel-header">
              <div>
                <h2>By Category</h2>
                <p className="panel-subtitle">Click a category to filter ledger</p>
              </div>
              {categoryFilter !== 'all' && (
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setCategoryFilter('all')}
                >
                  Clear filter
                </button>
              )}
            </div>
            <CategoryDonutChart
              expenses={monthExpenses}
              currency={settings.currency}
              activeCategory={categoryFilter}
              onSelectCategory={setCategoryFilter}
            />
          </div>
        </section>

        {/* Transactions Ledger */}
        <section className="panel ledger-panel" aria-label="Transactions">
          <div className="ledger-toolbar">
            <div>
              <h2>Transactions</h2>
              <p className="panel-subtitle">
                Showing {filteredExpenses.length} of {monthExpenses.length} expenses
              </p>
            </div>

            <div className="ledger-filters">
              <div className="search-box">
                <SearchIcon size={15} />
                <input
                  type="search"
                  placeholder="Search merchant, note, method..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                  aria-label="Search expenses"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="filter-select"
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="filter-select"
                aria-label="Sort expenses"
              >
                <option value="date-desc">Newest First</option>
                <option value="amount-desc">Highest Amount</option>
                <option value="amount-asc">Lowest Amount</option>
              </select>

              <button
                type="button"
                className="btn-secondary export-btn"
                onClick={handleExportCsv}
                title="Export visible transactions as CSV"
              >
                <DownloadIcon size={15} />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {dataLoading ? (
            <div className="ledger-empty">
              <div className="splash-spinner" />
              <p>Syncing your expenses from Firestore...</p>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="ledger-empty">
              <div className="empty-icon-circle">
                <WalletIcon size={24} />
              </div>
              <h3>No expenses found</h3>
              <p>
                {monthExpenses.length === 0
                  ? 'Add your first expense using Quick Log above or click + Add Expense.'
                  : 'Try clearing your search or category filter.'}
              </p>
              {monthExpenses.length === 0 && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setEditingExpense(null);
                    setExpenseModalOpen(true);
                  }}
                >
                  <PlusIcon size={16} />
                  <span>Add First Expense</span>
                </button>
              )}
            </div>
          ) : (
            <div className="expense-list">
              {filteredExpenses.map((exp) => {
                const cat = getCategory(exp.category);
                const isConfirming = confirmDeleteId === exp.id;
                return (
                  <div key={exp.id} className="expense-row">
                    <div className="expense-row-left">
                      <span
                        className="cat-icon-badge"
                        style={{ backgroundColor: cat.softBg, color: cat.color }}
                      >
                        <CategoryIcon categoryId={cat.id} size={17} />
                      </span>
                      <div className="expense-info">
                        <div className="expense-title-line">
                          <strong className="expense-merchant">{exp.merchant}</strong>
                          <span
                            className="cat-tag"
                            style={{ backgroundColor: cat.softBg, color: cat.color }}
                          >
                            {cat.label}
                          </span>
                        </div>
                        <div className="expense-meta-line">
                          <span>{formatDisplayDate(exp.date)}</span>
                          <span className="meta-dot">•</span>
                          <span>{exp.paymentMethod}</span>
                          {exp.note && (
                            <>
                              <span className="meta-dot">•</span>
                              <span className="expense-note">{exp.note}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="expense-row-right">
                      <strong className="expense-amount mono">
                        {formatCurrency(exp.amount, settings.currency)}
                      </strong>

                      <div className="row-actions">
                        {isConfirming ? (
                          <div className="delete-confirm-group">
                            <button
                              type="button"
                              className="confirm-del-btn"
                              onClick={() => handleDeleteExpense(exp.id)}
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              className="cancel-del-btn"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="row-icon-btn"
                              onClick={() => {
                                setEditingExpense(exp);
                                setExpenseModalOpen(true);
                              }}
                              aria-label={`Edit ${exp.merchant}`}
                              title="Edit"
                            >
                              <EditIcon size={15} />
                            </button>
                            <button
                              type="button"
                              className="row-icon-btn is-danger"
                              onClick={() => setConfirmDeleteId(exp.id)}
                              aria-label={`Delete ${exp.merchant}`}
                              title="Delete"
                            >
                              <TrashIcon size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        className="mobile-fab"
        onClick={() => {
          setEditingExpense(null);
          setExpenseModalOpen(true);
        }}
        aria-label="Add Expense"
      >
        <PlusIcon size={22} />
      </button>

      {expenseModalOpen && (
        <ExpenseModal
          key={editingExpense?.id || 'new-expense'}
          onClose={() => {
            setExpenseModalOpen(false);
            setEditingExpense(null);
          }}
          onSave={handleSaveExpense}
          editingExpense={editingExpense}
          currency={settings.currency}
        />
      )}

      {settingsModalOpen && (
        <SettingsModal
          onClose={() => setSettingsModalOpen(false)}
          settings={settings}
          onSave={handleSaveSettings}
        />
      )}

      {toast && (
        <div
          className={`toast-pill ${toast.tone === 'error' ? 'is-error' : ''}`}
          role="status"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
