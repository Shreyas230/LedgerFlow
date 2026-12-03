export const CATEGORIES = [
  { id: 'food', label: 'Food & Dining', color: '#f97316', softBg: 'rgba(249, 115, 22, 0.14)' },
  { id: 'groceries', label: 'Groceries', color: '#10b981', softBg: 'rgba(16, 185, 129, 0.14)' },
  { id: 'transport', label: 'Transport', color: '#3b82f6', softBg: 'rgba(59, 130, 246, 0.14)' },
  { id: 'shopping', label: 'Shopping', color: '#ec4899', softBg: 'rgba(236, 72, 153, 0.14)' },
  { id: 'bills', label: 'Bills & Utilities', color: '#eab308', softBg: 'rgba(234, 179, 8, 0.14)' },
  { id: 'entertainment', label: 'Entertainment', color: '#8b5cf6', softBg: 'rgba(139, 92, 246, 0.14)' },
  { id: 'health', label: 'Health & Fitness', color: '#ef4444', softBg: 'rgba(239, 68, 68, 0.14)' },
  { id: 'travel', label: 'Travel', color: '#06b6d4', softBg: 'rgba(6, 182, 212, 0.14)' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#6366f1', softBg: 'rgba(99, 102, 241, 0.14)' },
  { id: 'other', label: 'Other', color: '#64748b', softBg: 'rgba(100, 116, 139, 0.14)' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(categoryId) {
  return CATEGORY_MAP[categoryId] || CATEGORY_MAP.other;
}

export const PAYMENT_METHODS = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Cash',
  'NetBanking',
];

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'British Pound (£)' },
];

export const CURRENCY_MAP = Object.fromEntries(CURRENCIES.map((c) => [c.code, c]));

export function formatCurrency(amount, currencyCode = 'INR') {
  const numeric = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const meta = CURRENCY_MAP[currencyCode] || CURRENCY_MAP.INR;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${meta.symbol}${numeric.toFixed(2)}`;
  }
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(dateString) {
  if (!dateString || dateString.length < 7) return '';
  return dateString.slice(0, 7);
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || monthKey === 'all') return 'All Time';
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return monthKey;
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatDisplayDate(dateString) {
  if (!dateString) return 'Recent';
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return dateString;
  const date = new Date(year, month - 1, day);
  const today = getLocalDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateString(yesterdayDate);

  if (dateString === today) return 'Today';
  if (dateString === yesterday) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}
