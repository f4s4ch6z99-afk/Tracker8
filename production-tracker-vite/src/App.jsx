import React, { useEffect, useMemo, useState } from "react";
import {
  Home,
  PlusCircle,
  BarChart3,
  Trash2,
  Trophy,
  Target,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";

const STORAGE_KEY = "nyl-tracker-data-v1";
const CASE_GOAL = 40;
const POINT_GOAL = 50000;
const PREMIUM_TO_POINTS = 0.5;

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStartOfWeek(dateInput) {
  const date = new Date(dateInput);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getWeekKey(dateInput) {
  const start = getStartOfWeek(dateInput);
  return start.toISOString().slice(0, 10);
}

function getMonthKey(dateInput) {
  const date = new Date(dateInput);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getWeekLabel(weekKey) {
  const start = new Date(`${weekKey}T00:00:00`);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${end.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

function getMonthLabel(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

function buildEntry({ date, clientName, cases, annualPremium }) {
  const premium = Number(annualPremium) || 0;
  const caseCount = Number(cases) || 0;
  return {
    id: crypto.randomUUID(),
    date,
    clientName: clientName?.trim() || "",
    cases: caseCount,
    annualPremium: premium,
    points: Math.round(premium * PREMIUM_TO_POINTS),
    createdAt: new Date().toISOString(),
  };
}

function aggregateByPeriod(entries, type) {
  const map = new Map();

  entries.forEach((entry) => {
    const key = type === "weekly" ? getWeekKey(entry.date) : getMonthKey(entry.date);
    const current = map.get(key) || {
      key,
      label: type === "weekly" ? getWeekLabel(key) : getMonthLabel(key),
      cases: 0,
      annualPremium: 0,
      points: 0,
    };

    current.cases += Number(entry.cases) || 0;
    current.annualPremium += Number(entry.annualPremium) || 0;
    current.points += Number(entry.points) || 0;
    map.set(key, current);
  });

  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

function ProgressBar({ value, className = "" }) {
  return (
    <div className={`progress-track ${className}`}>
      <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(value || 0, 100))}%` }} />
    </div>
  );
}

function StatCard({ title, value, helper, progressValue, icon, accentClass }) {
  const safeProgress = Math.max(0, Math.min(progressValue || 0, 100));
  return (
    <div className="card stat-card">
      <div className={`stat-topbar ${accentClass}`} />
      <div className="stat-header">
        <div className="stat-title">{title}</div>
        <div className={`stat-icon ${accentClass}`}>{icon}</div>
      </div>
      <div className="stat-value">{value}</div>
      {typeof progressValue === "number" && (
        <>
          <div className="progress-row">
            <span>Progress</span>
            <span>{safeProgress.toFixed(1)}%</span>
          </div>
          <ProgressBar value={safeProgress} className={accentClass} />
        </>
      )}
      <div className="stat-helper">{helper}</div>
    </div>
  );
}

function DashboardPage({ totals, latestWeek, latestMonth, setPage }) {
  const caseProgress = (totals.cases / CASE_GOAL) * 100;
  const pointProgress = (totals.points / POINT_GOAL) * 100;

  return (
    <div className="stack">
      <section className="hero">
        <div className="hero-row">
          <div>
            <h1>Production Tracker</h1>
            <p>Track cases, annual life premium, and points with a mobile-friendly dashboard built for quick iPhone updates.</p>
          </div>
          <div className="hero-badge">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="hero-metrics">
          <div>
            <div className="hero-label">Cases</div>
            <div className="hero-number">{formatNumber(totals.cases)}</div>
            <div className="hero-sub">{caseProgress.toFixed(1)}%</div>
          </div>
          <div>
            <div className="hero-label">Points</div>
            <div className="hero-number">{formatNumber(totals.points)}</div>
            <div className="hero-sub">{pointProgress.toFixed(1)}%</div>
          </div>
          <div>
            <div className="hero-label">Premium</div>
            <div className="hero-number compact">{formatCurrency(totals.annualPremium)}</div>
            <div className="hero-sub">Tracked</div>
          </div>
        </div>
      </section>

      <section className="grid three">
        <StatCard
          title="Cases"
          value={`${formatNumber(totals.cases)} / ${formatNumber(CASE_GOAL)}`}
          helper={`${Math.max(CASE_GOAL - totals.cases, 0)} cases remaining`}
          progressValue={caseProgress}
          accentClass="accent-purple"
          icon={<Target size={16} />}
        />
        <StatCard
          title="Points"
          value={`${formatNumber(totals.points)} / ${formatNumber(POINT_GOAL)}`}
          helper={`${formatNumber(Math.max(POINT_GOAL - totals.points, 0))} points remaining`}
          progressValue={pointProgress}
          accentClass="accent-green"
          icon={<Trophy size={16} />}
        />
        <StatCard
          title="Annual Life Premium"
          value={formatCurrency(totals.annualPremium)}
          helper="Points are calculated automatically at 500 points per $1,000 premium"
          icon={<TrendingUp size={16} />}
          accentClass="accent-orange"
        />
      </section>

      <section className="grid two">
        <div className="card">
          <div className="section-title"><TrendingUp size={18} /> This Week</div>
          <div className="summary-list">
            <div><span>Cases</span><strong>{formatNumber(latestWeek?.cases || 0)}</strong></div>
            <div><span>Annual Premium</span><strong>{formatCurrency(latestWeek?.annualPremium || 0)}</strong></div>
            <div><span>Points</span><strong>{formatNumber(latestWeek?.points || 0)}</strong></div>
          </div>
          <div className="small-note">{latestWeek ? latestWeek.label : "No weekly data yet"}</div>
        </div>

        <div className="card">
          <div className="section-title"><BarChart3 size={18} /> This Month</div>
          <div className="summary-list">
            <div><span>Cases</span><strong>{formatNumber(latestMonth?.cases || 0)}</strong></div>
            <div><span>Annual Premium</span><strong>{formatCurrency(latestMonth?.annualPremium || 0)}</strong></div>
            <div><span>Points</span><strong>{formatNumber(latestMonth?.points || 0)}</strong></div>
          </div>
          <div className="small-note">{latestMonth ? latestMonth.label : "No monthly data yet"}</div>
        </div>
      </section>

      <button className="primary-button" onClick={() => setPage("add")}>Add New Progress</button>
    </div>
  );
}

function AddProgressPage({ onAdd, entries, onDelete }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [clientName, setClientName] = useState("");
  const [cases, setCases] = useState(1);
  const [annualPremium, setAnnualPremium] = useState("");

  const calculatedPoints = Math.round((Number(annualPremium) || 0) * PREMIUM_TO_POINTS);

  function handleSubmit(e) {
    e.preventDefault();
    if (!date || Number(cases) <= 0 || Number(annualPremium) < 0) return;

    onAdd(buildEntry({ date, clientName, cases, annualPremium }));
    setClientName("");
    setCases(1);
    setAnnualPremium("");
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title">Add Progress</div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label>
            <span>Client / Note</span>
            <input type="text" placeholder="Optional" value={clientName} onChange={(e) => setClientName(e.target.value)} />
          </label>

          <label>
            <span>Case Count</span>
            <input type="number" min="1" step="1" value={cases} onChange={(e) => setCases(e.target.value)} />
          </label>

          <label>
            <span>Annual Life Premium</span>
            <input type="number" min="0" step="100" placeholder="Enter annual premium" value={annualPremium} onChange={(e) => setAnnualPremium(e.target.value)} />
          </label>

          <div className="points-box">
            <span>Calculated Points</span>
            <strong>{formatNumber(calculatedPoints)}</strong>
            <small>Formula: annual premium × 0.5</small>
          </div>

          <button type="submit" className="primary-button">Save Entry</button>
        </form>
      </div>

      <div className="card">
        <div className="card-title">Recent Entries</div>
        <div className="entry-list">
          {entries.length === 0 && <div className="empty-state">No entries yet.</div>}
          {entries.slice().reverse().map((entry) => (
            <div key={entry.id} className="entry-item">
              <div className="entry-content">
                <div className="entry-title">{entry.clientName || "Untitled Entry"}</div>
                <div className="entry-meta">{formatDate(entry.date)}</div>
                <div>Cases: <strong>{formatNumber(entry.cases)}</strong></div>
                <div>Premium: <strong>{formatCurrency(entry.annualPremium)}</strong></div>
                <div>Points: <strong>{formatNumber(entry.points)}</strong></div>
              </div>
              <button className="icon-button" onClick={() => onDelete(entry.id)} type="button" aria-label="Delete entry">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ReportsPage({ weeklyData, monthlyData }) {
  return (
    <div className="stack">
      <div>
        <h2 className="page-title">Reports</h2>
        <p className="page-subtitle">View weekly and monthly history. Data is stored in your browser on this device.</p>
      </div>

      <div className="card">
        <div className="card-title">Weekly Points</div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" hide={weeklyData.length > 6} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value) => formatNumber(value)} />
              <defs>
                <linearGradient id="weeklyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
              <Bar dataKey="points" radius={[10, 10, 0, 0]} fill="url(#weeklyGradient)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Monthly Points</div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value) => formatNumber(value)} />
              <defs>
                <linearGradient id="monthlyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <Bar dataKey="points" radius={[10, 10, 0, 0]} fill="url(#monthlyGradient)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Weekly Production</div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" hide={weeklyData.length > 6} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value, name) => [name === "annualPremium" ? formatCurrency(value) : formatNumber(value), name]} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line type="monotone" dataKey="cases" stroke="#14b8a6" strokeWidth={3} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="annualPremium" stroke="#6366f1" strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Monthly Production</div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value, name) => [name === "annualPremium" ? formatCurrency(value) : formatNumber(value), name]} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line type="monotone" dataKey="cases" stroke="#f97316" strokeWidth={3} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="annualPremium" stroke="#ec4899" strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <HistoryTable title="Weekly History" rows={weeklyData.slice().reverse()} type="weekly" />
      <HistoryTable title="Monthly History" rows={monthlyData.slice().reverse()} type="monthly" />
    </div>
  );
}

function HistoryTable({ title, rows, type }) {
  return (
    <div className="card">
      <div className="card-title">{title}</div>
      <div className="table-wrap">
        <div className="table-head">
          <div>{type === "weekly" ? "Week" : "Month"}</div>
          <div className="right">Cases</div>
          <div className="right">Premium</div>
          <div className="right">Points</div>
        </div>
        <div>
          {rows.length === 0 && <div className="empty-state">No history yet.</div>}
          {rows.map((row) => (
            <div key={row.key} className="table-row">
              <div>{row.label}</div>
              <div className="right">{formatNumber(row.cases)}</div>
              <div className="right">{formatCurrency(row.annualPremium)}</div>
              <div className="right">{formatNumber(row.points)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BottomNav({ page, setPage }) {
  return (
    <nav className="bottom-nav">
      <button className={page === "home" ? "active" : ""} onClick={() => setPage("home")}><Home size={18} /><span>Home</span></button>
      <button className={page === "add" ? "active" : ""} onClick={() => setPage("add")}><PlusCircle size={18} /><span>Add</span></button>
      <button className={page === "reports" ? "active" : ""} onClick={() => setPage("reports")}><BarChart3 size={18} /><span>Reports</span></button>
    </nav>
  );
}

export default function App() {
  const [page, setPage] = useState("home");
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setEntries(JSON.parse(saved));
      } catch {
        setEntries([]);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  const totals = useMemo(() => {
    return entries.reduce(
      (acc, entry) => {
        acc.cases += Number(entry.cases) || 0;
        acc.annualPremium += Number(entry.annualPremium) || 0;
        acc.points += Number(entry.points) || 0;
        return acc;
      },
      { cases: 0, annualPremium: 0, points: 0 }
    );
  }, [entries]);

  const weeklyData = useMemo(() => aggregateByPeriod(entries, "weekly"), [entries]);
  const monthlyData = useMemo(() => aggregateByPeriod(entries, "monthly"), [entries]);

  const latestWeek = weeklyData[weeklyData.length - 1];
  const latestMonth = monthlyData[monthlyData.length - 1];

  function addEntry(entry) {
    setEntries((current) => [...current, entry].sort((a, b) => a.date.localeCompare(b.date)));
  }

  function deleteEntry(id) {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }

  return (
    <div className="app-shell">
      <main className="app-main">
        {page === "home" && <DashboardPage totals={totals} latestWeek={latestWeek} latestMonth={latestMonth} setPage={setPage} />}
        {page === "add" && <AddProgressPage onAdd={addEntry} entries={entries} onDelete={deleteEntry} />}
        {page === "reports" && <ReportsPage weeklyData={weeklyData} monthlyData={monthlyData} />}
      </main>
      <BottomNav page={page} setPage={setPage} />
    </div>
  );
}
