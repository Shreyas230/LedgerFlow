import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getLocalDateString } from '../constants/categories';

function normalizeExpense(docSnap) {
  const data = docSnap.data() || {};
  const tsMillis = data.timestamp?.toMillis ? data.timestamp.toMillis() : 0;
  const fallbackDate = tsMillis
    ? getLocalDateString(new Date(tsMillis))
    : getLocalDateString();

  return {
    id: docSnap.id,
    amount: Number(data.amount) || 0,
    merchant: typeof data.merchant === 'string' ? data.merchant : 'Expense',
    category: typeof data.category === 'string' ? data.category : 'other',
    paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : 'UPI',
    date: typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
      ? data.date
      : fallbackDate,
    note: typeof data.note === 'string' ? data.note : '',
    timestampMillis: tsMillis || data.createdAtClient || 0,
  };
}

export function subscribeToExpenses(uid, onData, onError) {
  const expensesRef = collection(db, 'users', uid, 'expenses');
  const q = query(expensesRef, orderBy('timestamp', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map(normalizeExpense);
      // Sort primarily by expense date (newest first), then by creation timestamp
      items.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.timestampMillis - a.timestampMillis;
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function addExpense(uid, expense) {
  const expensesRef = collection(db, 'users', uid, 'expenses');
  return addDoc(expensesRef, {
    amount: Number(expense.amount),
    merchant: expense.merchant.trim(),
    category: expense.category || 'other',
    paymentMethod: expense.paymentMethod || 'UPI',
    date: expense.date || getLocalDateString(),
    note: (expense.note || '').trim(),
    createdAtClient: Date.now(),
    timestamp: serverTimestamp(),
  });
}

export async function updateExpense(uid, expenseId, expense) {
  const docRef = doc(db, 'users', uid, 'expenses', expenseId);
  return updateDoc(docRef, {
    amount: Number(expense.amount),
    merchant: expense.merchant.trim(),
    category: expense.category || 'other',
    paymentMethod: expense.paymentMethod || 'UPI',
    date: expense.date || getLocalDateString(),
    note: (expense.note || '').trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExpense(uid, expenseId) {
  const docRef = doc(db, 'users', uid, 'expenses', expenseId);
  return deleteDoc(docRef);
}

export const DEFAULT_SETTINGS = {
  monthlyBudget: 25000,
  currency: 'INR',
};

export function subscribeToSettings(uid, onData, onError) {
  const settingsRef = doc(db, 'users', uid, 'settings', 'preferences');
  return onSnapshot(
    settingsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_SETTINGS);
        return;
      }
      const data = snapshot.data() || {};
      onData({
        monthlyBudget:
          typeof data.monthlyBudget === 'number' && data.monthlyBudget >= 0
            ? data.monthlyBudget
            : DEFAULT_SETTINGS.monthlyBudget,
        currency:
          typeof data.currency === 'string' && data.currency
            ? data.currency
            : DEFAULT_SETTINGS.currency,
      });
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveSettings(uid, settings) {
  const settingsRef = doc(db, 'users', uid, 'settings', 'preferences');
  return setDoc(
    settingsRef,
    {
      monthlyBudget: Number(settings.monthlyBudget) || 0,
      currency: settings.currency || 'INR',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
