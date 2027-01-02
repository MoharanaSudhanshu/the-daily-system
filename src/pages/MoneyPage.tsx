import { useEffect, useMemo, useRef, useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  parseISO,
  getDaysInMonth,
  getDate,
  addMonths,
  subMonths,
} from 'date-fns';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Plus,
  Search,
  Download,
  Upload,
  Sparkles,
  Trash2,
  Pencil,
  Repeat,
  X,
  TrendingUp,
  Wallet,
  Check,
  AlertCircle,
  Zap,
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Settings2,
} from 'lucide-react';

type TxType = 'expense' | 'income';
type BucketType = 'needs' | 'wants' | 'savings';

interface CategoryConfig {
  id: string;
  label: string;
  emoji: string;
  color: string;
  bucket: BucketType;
  keywords: string[];
  budget: number;
}

interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TxType;
  category: string;
  date: string; // yyyy-MM-dd
  paymentMethod: string;
  note?: string;
}

interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  type: TxType;
  category: string;
  dayOfMonth: number;
  paymentMethod: string;
  lastLoggedMonth?: string; // yyyy-MM
}

interface MoneyStore {
  monthlyBudget: number;
  currencySymbol: string;
  paymentMethods: string[];
  categories: CategoryConfig[];
  transactions: Transaction[];
  recurring: RecurringRule[];
}

// New key clears all previous v1 sample data cleanly
const STORAGE_KEY = 'daily_system_money_v2';

const DEFAULT_CATEGORIES: CategoryConfig[] = [
  {
    id: 'food',
    label: 'Food & Dining',
    emoji: '🍽️',
    color: '#c78c56',
    bucket: 'needs',
    budget: 3500,
    keywords: ['swiggy', 'zomato', 'pizza', 'chai', 'tea', 'coffee', 'lunch', 'dinner', 'breakfast', 'canteen', 'mess', 'restaurant', 'cafe', 'snacks', 'grocery'],
  },
  {
    id: 'travel',
    label: 'Travel & Transit',
    emoji: '🚆',
    color: '#5b82a6',
    bucket: 'needs',
    budget: 1500,
    keywords: ['irctc', 'train', 'bus', 'auto', 'uber', 'ola', 'rapido', 'fuel', 'petrol', 'flight', 'metro', 'ticket'],
  },
  {
    id: 'study',
    label: 'Study & Tech',
    emoji: '📚',
    color: '#8f7bb5',
    bucket: 'needs',
    budget: 2000,
    keywords: ['udemy', 'course', 'book', 'exam', 'fee', 'college', 'tuition', 'api', 'hosting', 'domain', 'github', 'notebook', 'dell'],
  },
  {
    id: 'shopping',
    label: 'Shopping',
    emoji: '🛍️',
    color: '#b56d8c',
    bucket: 'wants',
    budget: 1500,
    keywords: ['amazon', 'flipkart', 'myntra', 'clothes', 'shoes', 'watch', 'gift', 'art', 'paint', 'glass'],
  },
  {
    id: 'bills',
    label: 'Bills & Utilities',
    emoji: '⚡',
    color: '#76a07d',
    bucket: 'needs',
    budget: 1500,
    keywords: ['wifi', 'internet', 'recharge', 'jio', 'airtel', 'electricity', 'rent', 'hostel', 'bill'],
  },
  {
    id: 'health',
    label: 'Health & Fitness',
    emoji: '🌿',
    color: '#4f8c7a',
    bucket: 'needs',
    budget: 500,
    keywords: ['gym', 'medicine', 'pharmacy', 'doctor', 'protein', 'supplement', 'hospital'],
  },
  {
    id: 'entertainment',
    label: 'Fun & Outings',
    emoji: '🎬',
    color: '#a66a58',
    bucket: 'wants',
    budget: 500,
    keywords: ['movie', 'cinema', 'netflix', 'spotify', 'youtube', 'game', 'concert', 'match', 'outing'],
  },
  {
    id: 'savings',
    label: 'Savings & Invest',
    emoji: '🏦',
    color: '#344e41',
    bucket: 'savings',
    budget: 1000,
    keywords: ['sip', 'mutual', 'fd', 'saving', 'invest', 'emergency', 'gold', 'stock'],
  },
  {
    id: 'other',
    label: 'Other',
    emoji: '📌',
    color: '#8c8173',
    bucket: 'wants',
    budget: 500,
    keywords: [],
  },
];

const EMPTY_STORE: MoneyStore = {
  monthlyBudget: 0,
  currencySymbol: '₹',
  paymentMethods: ['UPI', 'Card', 'Cash', 'NetBanking'],
  categories: DEFAULT_CATEGORIES,
  transactions: [],
  recurring: [],
};

const PALETTE = ['#c78c56', '#5b82a6', '#8f7bb5', '#b56d8c', '#76a07d', '#4f8c7a', '#a66a58', '#344e41', '#8c8173'];

function formatCurrency(value: number, symbol = '₹'): string {
  return `${symbol}${Math.round(value).toLocaleString('en-IN')}`;
}

function CircularRing({ pct, color, size = 56 }: { pct: number; color: string; size?: number }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, pct));
  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8e2d5" strokeWidth="4.5" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={pct > 100 ? '#c2412c' : color}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-[#2e241d] tabular-nums">{Math.round(pct)}%</span>
    </div>
  );
}

export function MoneyPage() {
  const today = useMemo(() => new Date(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeMonth, setActiveMonth] = useState(today);
  const activeMonthKey = format(activeMonth, 'yyyy-MM');
  const currentMonthKey = format(today, 'yyyy-MM');

  const [store, setStore] = useState<MoneyStore>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MoneyStore;
        return {
          ...EMPTY_STORE,
          ...parsed,
          categories: parsed.categories?.length ? parsed.categories : DEFAULT_CATEGORIES,
          paymentMethods: parsed.paymentMethods?.length ? parsed.paymentMethods : EMPTY_STORE.paymentMethods,
        };
      }
      return EMPTY_STORE;
    } catch {
      return EMPTY_STORE;
    }
  });

  const [viewTab, setViewTab] = useState<'overview' | 'budgets' | 'recurring' | 'customize'>('overview');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TxType>('all');
  const [quickInput, setQuickInput] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(store.monthlyBudget));

  // Transaction form state
  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense' as TxType,
    category: store.categories[0]?.id ?? 'other',
    date: format(today, 'yyyy-MM-dd'),
    paymentMethod: store.paymentMethods[0] ?? 'UPI',
    note: '',
  });

  // Recurring rule form state
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleForm, setRuleForm] = useState({
    title: '',
    amount: '',
    type: 'expense' as TxType,
    category: 'bills',
    dayOfMonth: 1,
    paymentMethod: store.paymentMethods[0] ?? 'UPI',
  });

  // Custom category & payment method state
  const [newCat, setNewCat] = useState({
    label: '',
    emoji: '🏷️',
    color: PALETTE[0],
    bucket: 'wants' as BucketType,
    budget: 1000,
    keywords: '',
  });
  const [newMethod, setNewMethod] = useState('');

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  // StrictMode-safe recurring auto-logger (never creates duplicates)
  useEffect(() => {
    const dueDay = getDate(today);
    setStore((prev) => {
      const dueRules = prev.recurring.filter(
        (r) => r.dayOfMonth <= dueDay && r.lastLoggedMonth !== currentMonthKey
      );
      if (dueRules.length === 0) return prev;

      const existingIds = new Set(prev.transactions.map((t) => t.id));
      const newTxs: Transaction[] = [];

      for (const r of dueRules) {
        const autoId = `auto-${r.id}-${currentMonthKey}`;
        if (!existingIds.has(autoId)) {
          newTxs.push({
            id: autoId,
            title: `${r.title} (Auto)`,
            amount: r.amount,
            type: r.type || 'expense',
            category: r.category,
            date: `${currentMonthKey}-${String(r.dayOfMonth).padStart(2, '0')}`,
            paymentMethod: r.paymentMethod || prev.paymentMethods[0] || 'UPI',
            note: 'Automatically logged from recurring rule',
          });
        }
      }

      if (newTxs.length === 0) return prev;

      return {
        ...prev,
        transactions: [...newTxs, ...prev.transactions],
        recurring: prev.recurring.map((r) =>
          dueRules.some((d) => d.id === r.id) ? { ...r, lastLoggedMonth: currentMonthKey } : r
        ),
      };
    });
  }, [currentMonthKey, today]);

  const getCategoryMeta = (id: string): CategoryConfig => {
    return (
      store.categories.find((c) => c.id === id) ?? {
        id: 'other',
        label: 'Other',
        emoji: '📌',
        color: '#8c8173',
        bucket: 'wants',
        keywords: [],
        budget: 0,
      }
    );
  };

  const detectCategory = (text: string): string => {
    const lower = text.toLowerCase();
    for (const cat of store.categories) {
      if (cat.keywords.some((kw) => kw && lower.includes(kw.toLowerCase()))) {
        return cat.id;
      }
    }
    return store.categories.find((c) => c.id === 'other')?.id ?? store.categories[0]?.id ?? 'other';
  };

  const monthTransactions = useMemo(
    () => store.transactions.filter((t) => t.date.startsWith(activeMonthKey)),
    [store.transactions, activeMonthKey]
  );

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthTransactions
      .filter((t) => {
        const matchQ =
          !q ||
          t.title.toLowerCase().includes(q) ||
          (t.note ?? '').toLowerCase().includes(q) ||
          t.paymentMethod.toLowerCase().includes(q);
        const matchC = catFilter === 'all' || t.category === catFilter;
        const matchT = typeFilter === 'all' || t.type === typeFilter;
        return matchQ && matchC && matchT;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthTransactions, search, catFilter, typeFilter]);

  const metrics = useMemo(() => {
    const spent = monthTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const income = monthTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const isCurrent = activeMonthKey === currentMonthKey;
    const daysInMonth = getDaysInMonth(activeMonth);
    const elapsedDays = isCurrent ? Math.max(1, getDate(today)) : daysInMonth;
    const dailyBurn = spent / elapsedDays;
    const projectedSpend = isCurrent ? dailyBurn * daysInMonth : spent;
    const budget = store.monthlyBudget;
    const budgetPct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
    const remaining = budget - spent;
    const safePerDay =
      budget > 0 && isCurrent
        ? Math.max(0, remaining / Math.max(1, daysInMonth - elapsedDays + 1))
        : 0;
    return { spent, income, net: income - spent, dailyBurn, projectedSpend, budgetPct, remaining, safePerDay };
  }, [monthTransactions, store.monthlyBudget, activeMonth, activeMonthKey, currentMonthKey, today]);

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    store.categories.forEach((c) => {
      totals[c.id] = 0;
    });
    monthTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        totals[t.category] = (totals[t.category] || 0) + t.amount;
      });
    return totals;
  }, [monthTransactions, store.categories]);

  const pieData = useMemo(
    () =>
      store.categories
        .map((c) => ({
          name: c.label,
          value: categoryTotals[c.id] || 0,
          color: c.color,
        }))
        .filter((d) => d.value > 0),
    [categoryTotals, store.categories]
  );

  const dailySeries = useMemo(() => {
    const days = eachDayOfInterval({ start: startOfMonth(activeMonth), end: endOfMonth(activeMonth) });
    const limit = activeMonthKey === currentMonthKey ? getDate(today) : days.length;
    const byDate: Record<string, number> = {};
    monthTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        byDate[t.date] = (byDate[t.date] || 0) + t.amount;
      });
    return days.slice(0, limit).map((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      return { day: format(d, 'd'), spent: byDate[iso] || 0 };
    });
  }, [monthTransactions, activeMonth, activeMonthKey, currentMonthKey, today]);

  const bucketSplit = useMemo(() => {
    let needs = 0;
    let wants = 0;
    let savings = 0;
    store.categories.forEach((c) => {
      const amt = categoryTotals[c.id] || 0;
      if (c.bucket === 'needs') needs += amt;
      else if (c.bucket === 'wants') wants += amt;
      else savings += amt;
    });
    const total = needs + wants + savings;
    if (total === 0) return { needs: 0, wants: 0, savings: 0 };
    return {
      needs: Math.round((needs / total) * 100),
      wants: Math.round((wants / total) * 100),
      savings: Math.round((savings / total) * 100),
    };
  }, [categoryTotals, store.categories]);

  // Smart Natural-Language Quick Add
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickInput.trim();
    if (!raw) return;
    const match = raw.match(/(\d+(?:\.\d+)?)/);
    if (!match) return;
    const amount = Number(match[1]);
    const isIncome = /\b(salary|allowance|income|received|refund|got)\b/i.test(raw);
    const cleanTitle = raw.replace(match[0], '').replace(/₹|rs\.?|\$|usd/gi, '').trim() || 'Entry';
    const category = detectCategory(cleanTitle);

    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      title: cleanTitle,
      amount,
      type: isIncome ? 'income' : 'expense',
      category,
      date: format(today, 'yyyy-MM-dd'),
      paymentMethod: store.paymentMethods[0] ?? 'UPI',
    };

    setStore((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));
    setQuickInput('');
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.title.trim() || !amount || amount <= 0) return;

    const payload: Transaction = {
      id: editingId ?? `tx-${Date.now()}`,
      title: form.title.trim(),
      amount,
      type: form.type,
      category: form.category,
      date: form.date,
      paymentMethod: form.paymentMethod,
      note: form.note.trim() || undefined,
    };

    setStore((prev) => ({
      ...prev,
      transactions: editingId
        ? prev.transactions.map((t) => (t.id === editingId ? payload : t))
        : [payload, ...prev.transactions],
    }));

    setEditingId(null);
    setShowForm(false);
    setForm({
      title: '',
      amount: '',
      type: 'expense',
      category: store.categories[0]?.id ?? 'other',
      date: format(activeMonth, 'yyyy-MM-dd'),
      paymentMethod: store.paymentMethods[0] ?? 'UPI',
      note: '',
    });
  };

  const startEditTx = (tx: Transaction) => {
    setEditingId(tx.id);
    setForm({
      title: tx.title,
      amount: String(tx.amount),
      type: tx.type,
      category: tx.category,
      date: tx.date,
      paymentMethod: tx.paymentMethod,
      note: tx.note ?? '',
    });
    setShowForm(true);
  };

  const deleteTx = (id: string) => {
    setStore((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
  };

  // Recurring Rules CRUD
  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(ruleForm.amount);
    if (!ruleForm.title.trim() || !amount) return;

    if (editingRuleId) {
      setStore((prev) => ({
        ...prev,
        recurring: prev.recurring.map((r) =>
          r.id === editingRuleId
            ? {
                ...r,
                title: ruleForm.title.trim(),
                amount,
                type: ruleForm.type,
                category: ruleForm.category,
                dayOfMonth: Math.max(1, Math.min(28, Number(ruleForm.dayOfMonth) || 1)),
                paymentMethod: ruleForm.paymentMethod,
              }
            : r
        ),
      }));
    } else {
      setStore((prev) => ({
        ...prev,
        recurring: [
          ...prev.recurring,
          {
            id: `rule-${Date.now()}`,
            title: ruleForm.title.trim(),
            amount,
            type: ruleForm.type,
            category: ruleForm.category,
            dayOfMonth: Math.max(1, Math.min(28, Number(ruleForm.dayOfMonth) || 1)),
            paymentMethod: ruleForm.paymentMethod,
          },
        ],
      }));
    }

    setEditingRuleId(null);
    setRuleForm({
      title: '',
      amount: '',
      type: 'expense',
      category: store.categories[0]?.id ?? 'other',
      dayOfMonth: 1,
      paymentMethod: store.paymentMethods[0] ?? 'UPI',
    });
  };

  const deleteRule = (id: string) => {
    setStore((prev) => ({ ...prev, recurring: prev.recurring.filter((r) => r.id !== id) }));
  };

  // Custom Category CRUD
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.label.trim()) return;
    const id = newCat.label.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-3);
    const keywords = newCat.keywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    setStore((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id,
          label: newCat.label.trim(),
          emoji: newCat.emoji || '🏷️',
          color: newCat.color,
          bucket: newCat.bucket,
          budget: Math.max(0, Number(newCat.budget) || 0),
          keywords,
        },
      ],
    }));
    setNewCat({ label: '', emoji: '🏷️', color: PALETTE[0], bucket: 'wants', budget: 1000, keywords: '' });
  };

  const deleteCategory = (id: string) => {
    if (store.categories.length <= 1) return;
    setStore((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  };

  // Payment methods CRUD
  const handleAddMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMethod.trim();
    if (!trimmed || store.paymentMethods.includes(trimmed)) return;
    setStore((prev) => ({ ...prev, paymentMethods: [...prev.paymentMethods, trimmed] }));
    setNewMethod('');
  };

  const deleteMethod = (method: string) => {
    if (store.paymentMethods.length <= 1) return;
    setStore((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.filter((m) => m !== method),
    }));
  };

  // Export / Import / Reset
  const exportCSV = () => {
    const header = 'Date,Title,Type,Category,Amount,Payment,Note';
    const rows = store.transactions.map(
      (t) => `${t.date},"${t.title}",${t.type},${getCategoryMeta(t.category).label},${t.amount},${t.paymentMethod},"${t.note ?? ''}"`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `money-spent-${activeMonthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportBackupJSON = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-system-money-backup-${format(today, 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MoneyStore;
        if (parsed && Array.isArray(parsed.transactions)) {
          setStore({ ...EMPTY_STORE, ...parsed });
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetAll = () => {
    if (!window.confirm('Clear all transactions and recurring bills?')) return;
    setStore({
      ...EMPTY_STORE,
      categories: store.categories,
      paymentMethods: store.paymentMethods,
      currencySymbol: store.currencySymbol,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header with Month Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7c7063]">Money</p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] sm:text-4xl">
            Where your money goes
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#7c7063]">
            <div className="inline-flex items-center gap-1 rounded-full border border-[#e5dfd3] bg-[#faf7f0] px-1.5 py-0.5">
              <button
                onClick={() => setActiveMonth((d) => subMonths(d, 1))}
                className="rounded-full p-1 hover:bg-black/5"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-semibold text-[#2e241d]">
                {format(activeMonth, 'MMMM yyyy')}
              </span>
              <button
                onClick={() => setActiveMonth((d) => addMonths(d, 1))}
                className="rounded-full p-1 hover:bg-black/5"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {store.monthlyBudget > 0 && activeMonthKey === currentMonthKey && (
              <span>
                · Safe spend{' '}
                <strong className="text-[#4a7859]">
                  {formatCurrency(metrics.safePerDay, store.currencySymbol)}/day
                </strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[#e5dfd3] bg-[#faf7f0] p-1">
            {([
              { id: 'overview', label: 'Overview' },
              { id: 'budgets', label: 'Budgets' },
              { id: 'recurring', label: 'Auto-Bills' },
              { id: 'customize', label: 'Customize' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewTab(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  viewTab === tab.id ? 'bg-white text-[#2e241d] shadow-sm' : 'text-[#7c7063]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1 rounded-full border border-[#e5dfd3] bg-[#faf7f0] px-3 py-2 text-xs font-medium text-[#4a3e33] hover:border-[#7c5c3e]/40"
            title="Export CSV"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>

          <button
            onClick={handleResetAll}
            className="inline-flex items-center gap-1 rounded-full border border-[#e5dfd3] bg-[#faf7f0] px-3 py-2 text-xs font-medium text-[#7c7063] hover:border-red-300 hover:text-red-600"
            title="Clear all transactions"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => {
              setEditingId(null);
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#7c5c3e] px-4 py-2 text-xs font-semibold text-[#faf7f0] shadow-sm transition hover:bg-[#6a4d32]"
          >
            <Plus className="h-3.5 w-3.5" /> Entry
          </button>
        </div>
      </div>

      {/* Smart Natural-Language Quick Add Bar */}
      <form
        onSubmit={handleQuickAdd}
        className="flex items-center gap-3 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] px-4 py-2.5 shadow-sm transition focus-within:border-[#7c5c3e]"
      >
        <Sparkles className="h-4 w-4 shrink-0 text-[#c78c56]" />
        <input
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          placeholder='Quick add — e.g. "Swiggy 280", "IRCTC train 450", or "Allowance 15000"'
          className="flex-1 bg-transparent text-xs text-[#2e241d] outline-none placeholder:text-[#9c9082] sm:text-sm"
        />
        <button
          type="submit"
          className="rounded-full bg-[#344e41] px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
        >
          Auto-Add
        </button>
      </form>

      {/* Collapsible Full Transaction Form */}
      {showForm && (
        <form
          onSubmit={handleSaveTx}
          className="space-y-3 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="font-serif text-base font-semibold text-[#2e241d]">
              {editingId ? 'Edit Transaction' : 'New Transaction'}
            </span>
            <button type="button" onClick={() => setShowForm(false)}>
              <X className="h-4 w-4 text-[#7c7063]" />
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-6">
            <input
              required
              placeholder="Title / Merchant"
              value={form.title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setForm({
                  ...form,
                  title: nextTitle,
                  category: editingId ? form.category : detectCategory(nextTitle),
                });
              }}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none sm:col-span-2"
            />
            <input
              required
              type="number"
              min="0.01"
              step="any"
              placeholder={`Amount (${store.currencySymbol})`}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as TxType })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            >
              {store.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            />
          </div>
          <input
            placeholder="Note (optional)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="w-full rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {store.paymentMethods.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, paymentMethod: m })}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                    form.paymentMethod === m
                      ? 'bg-[#2e241d] text-white'
                      : 'border border-[#d6cfc2] bg-white text-[#5e564d]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-full bg-[#344e41] px-5 py-2 text-xs font-semibold text-white"
            >
              <Check className="h-3.5 w-3.5" /> {editingId ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      )}

      {/* KPI Cards Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm">
          <div>
            <p className="text-[11px] font-medium text-[#7c7063]">Spent this month</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-[#2e241d] tabular-nums">
              {formatCurrency(metrics.spent, store.currencySymbol)}
            </p>
            <p className="mt-0.5 text-[10px] text-[#8c8173]">
              of{' '}
              {editingBudget ? (
                <input
                  autoFocus
                  type="number"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  onBlur={() => {
                    setStore((prev) => ({ ...prev, monthlyBudget: Math.max(0, Number(budgetDraft) || 0) }));
                    setEditingBudget(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setStore((prev) => ({ ...prev, monthlyBudget: Math.max(0, Number(budgetDraft) || 0) }));
                      setEditingBudget(false);
                    }
                  }}
                  className="w-20 rounded border border-[#7c5c3e] bg-white px-1 text-[10px] outline-none"
                />
              ) : (
                <button
                  onClick={() => {
                    setBudgetDraft(String(store.monthlyBudget));
                    setEditingBudget(true);
                  }}
                  className="underline decoration-dotted hover:text-[#2e241d]"
                  title="Click to edit monthly budget"
                >
                  {store.monthlyBudget > 0 ? formatCurrency(store.monthlyBudget, store.currencySymbol) : 'Set budget'}
                </button>
              )}
            </p>
          </div>
          <CircularRing pct={metrics.budgetPct} color="#c78c56" />
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#7c7063]">
            <span>Income & Net</span>
            <ArrowUpRight className="h-4 w-4 text-[#4f8c7a]" />
          </div>
          <p className="font-serif text-2xl font-semibold text-[#2e241d] tabular-nums">
            {formatCurrency(metrics.income, store.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#4f8c7a]">
            Net: <strong>{formatCurrency(metrics.net, store.currencySymbol)}</strong>
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#7c7063]">
            <span>Projected Month-End</span>
            <TrendingUp className="h-4 w-4 text-[#8f7bb5]" />
          </div>
          <p className="font-serif text-2xl font-semibold text-[#2e241d] tabular-nums">
            {formatCurrency(metrics.projectedSpend, store.currencySymbol)}
          </p>
          <p className="flex items-center gap-1 text-[10px] font-medium">
            {store.monthlyBudget > 0 && metrics.projectedSpend > store.monthlyBudget ? (
              <span className="inline-flex items-center gap-1 text-[#c2412c]">
                <AlertCircle className="h-3 w-3" /> Pacing above budget
              </span>
            ) : (
              <span className="text-[#4a7859]">
                Avg {formatCurrency(metrics.dailyBurn, store.currencySymbol)}/day
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#7c7063]">
            <span>50 / 30 / 20 Split</span>
            <Wallet className="h-4 w-4 text-[#5b82a6]" />
          </div>
          <div className="my-2 flex h-3 w-full overflow-hidden rounded-full bg-[#e8e2d5]">
            <div style={{ width: `${bucketSplit.needs}%` }} className="bg-[#5b82a6] transition-all duration-700" />
            <div style={{ width: `${bucketSplit.wants}%` }} className="bg-[#b56d8c] transition-all duration-700" />
            <div style={{ width: `${bucketSplit.savings}%` }} className="bg-[#344e41] transition-all duration-700" />
          </div>
          <div className="flex justify-between text-[10px] text-[#5e564d]">
            <span>Needs {bucketSplit.needs}%</span>
            <span>Wants {bucketSplit.wants}%</span>
            <span>Save {bucketSplit.savings}%</span>
          </div>
        </div>
      </div>

      {/* ===== OVERVIEW TAB ===== */}
      {viewTab === 'overview' && (
        <>
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm lg:col-span-7">
              <h3 className="mb-3 font-serif text-xl font-semibold text-[#2e241d]">
                Daily spending trend
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailySeries}>
                    <defs>
                      <linearGradient id="moneyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#c78c56" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#c78c56" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#7c7063' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#7c7063' }} width={42} />
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val), store.currencySymbol)}
                      contentStyle={{ borderRadius: 14, border: '1px solid #e5dfd3', background: '#faf7f0', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="spent" stroke="#c78c56" strokeWidth={2.5} fill="url(#moneyGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm lg:col-span-5">
              <h3 className="mb-3 font-serif text-xl font-semibold text-[#2e241d]">
                Category breakdown
              </h3>
              {pieData.length === 0 ? (
                <p className="py-16 text-center text-xs text-[#7c7063]">No expenses logged yet.</p>
              ) : (
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <div className="h-44 w-44 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="value" innerRadius={44} outerRadius={72} paddingAngle={3}>
                          {pieData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => formatCurrency(Number(val), store.currencySymbol)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-full space-y-1.5 text-xs">
                    {pieData.map((d) => (
                      <div key={d.name} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate text-[#4a3e33]">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
                          {d.name}
                        </span>
                        <strong className="tabular-nums text-[#2e241d]">
                          {formatCurrency(d.value, store.currencySymbol)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-serif text-xl font-semibold text-[#2e241d]">Transactions</h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c9082]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search..."
                    className="rounded-full border border-[#dfd8cb] bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#7c5c3e]"
                  />
                </div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | TxType)}
                  className="rounded-full border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs text-[#4a3e33] outline-none"
                >
                  <option value="all">All types</option>
                  <option value="expense">Expenses</option>
                  <option value="income">Income</option>
                </select>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="rounded-full border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs text-[#4a3e33] outline-none"
                >
                  <option value="all">All categories</option>
                  {store.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              {filteredTransactions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dfd8cb] py-12 text-center">
                  <p className="text-xs text-[#7c7063]">No transactions yet. Use Quick Add or click <strong>+ Entry</strong> to begin.</p>
                </div>
              ) : (
                filteredTransactions.map((tx) => {
                  const meta = getCategoryMeta(tx.category);
                  return (
                    <div
                      key={tx.id}
                      className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece5d9] bg-white px-4 py-3 transition hover:border-[#7c5c3e]/40"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base"
                          style={{ backgroundColor: `${meta.color}22` }}
                        >
                          {meta.emoji}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#2e241d]">{tx.title}</p>
                          <p className="text-[11px] text-[#7c7063]">
                            {meta.label} · {tx.paymentMethod} · {format(parseISO(tx.date), 'd MMM')}
                            {tx.note ? ` · ${tx.note}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1 font-serif text-base font-semibold tabular-nums ${
                            tx.type === 'income' ? 'text-[#4f8c7a]' : 'text-[#2e241d]'
                          }`}
                        >
                          {tx.type === 'income' ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5 text-[#c78c56]" />
                          )}
                          {tx.type === 'income' ? '+' : '−'}
                          {formatCurrency(tx.amount, store.currencySymbol)}
                        </span>
                        <div className="flex items-center gap-1 opacity-70 transition group-hover:opacity-100">
                          <button onClick={() => startEditTx(tx)} className="rounded p-1 text-[#7c7063] hover:text-[#2e241d]" title="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => deleteTx(tx.id)} className="rounded p-1 text-[#7c7063] hover:text-red-500" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}

      {/* ===== BUDGETS TAB ===== */}
      {viewTab === 'budgets' && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {store.categories.map((cat) => {
            const spent = categoryTotals[cat.id] || 0;
            const limit = cat.budget || 0;
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between space-y-4 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-lg">{cat.emoji}</span>
                    <h3 className="mt-1 font-serif text-xl font-semibold text-[#2e241d]">{cat.label}</h3>
                    <p className="text-[11px] capitalize text-[#7c7063]">{cat.bucket} bucket</p>
                  </div>
                  <CircularRing pct={pct} color={cat.color} />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-serif text-base text-[#2e241d]">
                      <strong>{formatCurrency(spent, store.currencySymbol)}</strong>{' '}
                      <span className="font-sans text-[11px] text-[#7c7063]">
                        of {formatCurrency(limit, store.currencySymbol)}
                      </span>
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={limit}
                      onChange={(e) =>
                        setStore((prev) => ({
                          ...prev,
                          categories: prev.categories.map((c) =>
                            c.id === cat.id ? { ...c, budget: Math.max(0, Number(e.target.value) || 0) } : c
                          ),
                        }))
                      }
                      className="w-20 rounded-full border border-[#dfd8cb] bg-white px-2.5 py-1 text-center text-[11px] outline-none focus:border-[#7c5c3e]"
                    />
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#e8e2d5]">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(100, pct)}%`,
                        backgroundColor: pct > 100 ? '#c2412c' : cat.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===== AUTO-BILLS TAB ===== */}
      {viewTab === 'recurring' && (
        <div className="space-y-5 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
          <div>
            <h3 className="flex items-center gap-2 font-serif text-2xl font-semibold text-[#2e241d]">
              <Zap className="h-5 w-5 text-[#c78c56]" />
              Automated recurring rules
            </h3>
            <p className="text-xs text-[#7c7063]">
              Every rule auto-logs once per month on its scheduled day with duplicate protection.
            </p>
          </div>

          <form onSubmit={handleSaveRule} className="grid gap-2.5 sm:grid-cols-6">
            <input
              required
              placeholder="Name (e.g. Hostel Mess, Wi-Fi)"
              value={ruleForm.title}
              onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none sm:col-span-2"
            />
            <input
              required
              type="number"
              min="1"
              placeholder={`Amount (${store.currencySymbol})`}
              value={ruleForm.amount}
              onChange={(e) => setRuleForm({ ...ruleForm, amount: e.target.value })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            />
            <select
              value={ruleForm.category}
              onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            >
              {store.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              max="28"
              placeholder="Day (1-28)"
              value={ruleForm.dayOfMonth}
              onChange={(e) => setRuleForm({ ...ruleForm, dayOfMonth: Number(e.target.value) })}
              className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#344e41] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingRuleId ? 'Update' : '+ Add Rule'}
            </button>
          </form>

          {store.recurring.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#7c7063]">No recurring rules yet.</p>
          ) : (
            <div className="space-y-2.5">
              {store.recurring.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl border border-[#ece5d9] bg-white px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Repeat className="h-4 w-4 text-[#4f8c7a]" />
                    <div>
                      <p className="text-sm font-semibold text-[#2e241d]">{r.title}</p>
                      <p className="text-[11px] text-[#7c7063]">
                        Day {r.dayOfMonth} · {getCategoryMeta(r.category).label}
                        {r.lastLoggedMonth === currentMonthKey && ' · ✓ Logged this month'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <strong className="font-serif text-base tabular-nums text-[#2e241d]">
                      {formatCurrency(r.amount, store.currencySymbol)}
                    </strong>
                    <button
                      onClick={() => {
                        setEditingRuleId(r.id);
                        setRuleForm({
                          title: r.title,
                          amount: String(r.amount),
                          type: r.type,
                          category: r.category,
                          dayOfMonth: r.dayOfMonth,
                          paymentMethod: r.paymentMethod,
                        });
                      }}
                      className="text-[#8c8173] hover:text-[#2e241d]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => deleteRule(r.id)} className="text-[#8c8173] hover:text-red-500">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== CUSTOMIZE / ADD-ONS TAB ===== */}
      {viewTab === 'customize' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Custom Categories */}
          <div className="space-y-4 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
            <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d]">
              <Settings2 className="h-4 w-4 text-[#7c5c3e]" /> Custom categories
            </h3>
            <form onSubmit={handleAddCategory} className="space-y-2.5">
              <div className="grid grid-cols-4 gap-2">
                <input
                  value={newCat.emoji}
                  onChange={(e) => setNewCat({ ...newCat, emoji: e.target.value })}
                  className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-center text-xs outline-none"
                  placeholder="Emoji"
                />
                <input
                  required
                  value={newCat.label}
                  onChange={(e) => setNewCat({ ...newCat, label: e.target.value })}
                  className="col-span-3 rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
                  placeholder="Category name (e.g. Art Supplies)"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newCat.bucket}
                  onChange={(e) => setNewCat({ ...newCat, bucket: e.target.value as BucketType })}
                  className="rounded-xl border border-[#d6cfc2] bg-white px-2.5 py-2 text-xs outline-none"
                >
                  <option value="needs">Needs</option>
                  <option value="wants">Wants</option>
                  <option value="savings">Savings</option>
                </select>
                <input
                  type="number"
                  min="0"
                  value={newCat.budget}
                  onChange={(e) => setNewCat({ ...newCat, budget: Number(e.target.value) })}
                  className="rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
                  placeholder="Monthly limit"
                />
                <button type="submit" className="rounded-full bg-[#344e41] text-xs font-semibold text-white">
                  + Add
                </button>
              </div>
              <input
                value={newCat.keywords}
                onChange={(e) => setNewCat({ ...newCat, keywords: e.target.value })}
                className="w-full rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
                placeholder="Auto-detect keywords (comma separated: paint, brush, canvas)"
              />
            </form>

            <div className="space-y-1.5">
              {store.categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-[#ece5d9] bg-white px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-medium text-[#2e241d]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.emoji} {c.label}
                    <span className="text-[10px] capitalize text-[#8c8173]">({c.bucket})</span>
                  </span>
                  <button onClick={() => deleteCategory(c.id)} className="text-[#8c8173] hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Methods, Currency & Backup */}
          <div className="space-y-5">
            <div className="space-y-3 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
              <h3 className="font-serif text-xl font-semibold text-[#2e241d]">Payment methods & Currency</h3>
              <div className="flex items-center gap-2">
                <label className="text-xs text-[#7c7063]">Currency symbol:</label>
                <input
                  value={store.currencySymbol}
                  onChange={(e) => setStore((prev) => ({ ...prev, currencySymbol: e.target.value.slice(0, 3) || '₹' }))}
                  className="w-16 rounded-lg border border-[#d6cfc2] bg-white px-2.5 py-1 text-center text-xs font-semibold outline-none"
                />
              </div>
              <form onSubmit={handleAddMethod} className="flex gap-2">
                <input
                  value={newMethod}
                  onChange={(e) => setNewMethod(e.target.value)}
                  placeholder="Add payment method (e.g. GPay, PhonePe)"
                  className="flex-1 rounded-xl border border-[#d6cfc2] bg-white px-3 py-2 text-xs outline-none"
                />
                <button type="submit" className="rounded-full bg-[#7c5c3e] px-4 py-2 text-xs font-semibold text-white">
                  Add
                </button>
              </form>
              <div className="flex flex-wrap gap-2">
                {store.paymentMethods.map((m) => (
                  <span key={m} className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cb] bg-white px-3 py-1 text-xs text-[#2e241d]">
                    {m}
                    <button onClick={() => deleteMethod(m)} className="text-[#8c8173] hover:text-red-500">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
              <h3 className="font-serif text-xl font-semibold text-[#2e241d]">Backup & Restore</h3>
              <p className="text-xs text-[#7c7063]">Export or restore your entire Money Tracker as JSON.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={exportBackupJSON}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#344e41] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Download JSON Backup
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d6cfc2] bg-white px-4 py-2 text-xs font-semibold text-[#2e241d]"
                >
                  <Upload className="h-3.5 w-3.5" /> Import JSON
                </button>
                <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}