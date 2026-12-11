import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Droplets,
  TrendingUp,
  TrendingDown,
  Activity,
  CalendarDays,
  X,
} from "lucide-react";

import api from "../services/api";
import AppLayout from "../components/AppLayout";

const SLOTS = {
  morning: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export default function Dashboard() {
  const [date, setDate] = useState(todayInIndia());
  const [readings, setReadings] = useState([]);
  const [summary, setSummary] = useState({
    highest: null,
    lowest: null,
    average: null,
    count: 0,
  });

  const [form, setForm] = useState({
    reading_date: todayInIndia(),
    time_slot: "morning",
    glucose_value: "",
  });

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const [readingResponse, reportResponse] = await Promise.all([
        api.get("/readings", { params: { date } }),
        api.get("/reports/daily", { params: { date } }),
      ]);

      setReadings(readingResponse.data.readings || []);
      setSummary(reportResponse.data.summary);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [date]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      reading_date: date,
      time_slot: "morning",
      glucose_value: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const value = Number(form.glucose_value);

    if (
      !Number.isInteger(value) ||
      value < 40 ||
      value > 600
    ) {
      setError("Value must be between 40 and 600 mg/dl.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        reading_date: form.reading_date,
        time_slot: form.time_slot,
        glucose_value: value,
      };

      if (editingId) {
        await api.put(`/readings/${editingId}`, payload);
        setMessage("Reading updated successfully.");
      } else {
        await api.post("/readings", payload);
        setMessage("Reading added successfully.");
      }

      resetForm();
      await loadDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save reading."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (reading) => {
    setEditingId(reading.id);

    setForm({
      reading_date: String(reading.reading_date).slice(0, 10),
      time_slot: reading.time_slot,
      glucose_value: String(reading.glucose_value),
    });

    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this reading?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await api.delete(`/readings/${id}`);
      setMessage("Reading deleted successfully.");
      await loadDashboard();

      if (editingId === id) resetForm();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete reading."
      );
    }
  };

  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h1>Your glucose dashboard</h1>
          <p>Keep track of your daily glucose readings.</p>
        </div>

        <div className="date-control">
          <CalendarDays size={18} />
          <input
            type="date"
            value={date}
            max={todayInIndia()}
            onChange={(e) => {
              setDate(e.target.value);
              setForm({
                reading_date: e.target.value,
                time_slot: "morning",
                glucose_value: "",
              });
              setEditingId(null);
            }}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="stats-grid">
        <StatCard
          icon={<Activity />}
          label="Total readings"
          value={summary.count}
          suffix=""
          color="blue"
        />

        <StatCard
          icon={<TrendingUp />}
          label="Highest reading"
          value={summary.highest ?? "—"}
          suffix={summary.highest === null ? "" : "mg/dL"}
          color="orange"
        />

        <StatCard
          icon={<TrendingDown />}
          label="Lowest reading"
          value={summary.lowest ?? "—"}
          suffix={summary.lowest === null ? "" : "mg/dL"}
          color="green"
        />

        <StatCard
          icon={<Droplets />}
          label="Average reading"
          value={summary.average ?? "—"}
          suffix={summary.average === null ? "" : "mg/dL"}
          color="purple"
        />
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>{editingId ? "Edit reading" : "Add glucose reading"}</h2>
              <p>Record a glucose measurement.</p>
            </div>
            <span className="panel-icon"><Droplets size={20} /></span>
          </div>

          <form className="reading-form" onSubmit={handleSubmit}>
            <label>Reading date</label>
            <input
              type="date"
              value={form.reading_date}
              max={todayInIndia()}
              onChange={(e) =>
                setForm({ ...form, reading_date: e.target.value })
              }
              required
            />

            <label>Time slot</label>
            <select
              value={form.time_slot}
              onChange={(e) =>
                setForm({ ...form, time_slot: e.target.value })
              }
              required
            >
              {Object.entries(SLOTS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <label>Glucose value (mg/dL)</label>
            <input
              type="number"
              min="40"
              max="600"
              step="1"
              placeholder="e.g. 110"
              value={form.glucose_value}
              onChange={(e) =>
                setForm({
                  ...form,
                  glucose_value: e.target.value,
                })
              }
              required
            />

            <p className="form-hint">
              Enter a whole number between 40 and 600 mg/dL.
            </p>

            <button className="primary-button" disabled={saving}>
              <Plus size={18} />
              {saving
                ? "Saving..."
                : editingId
                  ? "Update reading"
                  : "Save reading"}
            </button>

            {editingId && (
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
              >
                <X size={17} /> Cancel editing
              </button>
            )}
          </form>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>Reading history</h2>
              <p>{readings.length} readings for {date}</p>
            </div>
            <span className="panel-icon"><Activity size={20} /></span>
          </div>

          {loading ? (
            <p className="empty-state">Loading readings...</p>
          ) : readings.length === 0 ? (
            <div className="empty-state">
              <Droplets size={32} />
              <h3>No readings yet</h3>
              <p>Add your first glucose reading for this date.</p>
            </div>
          ) : (
            <div className="reading-list">
              {readings.map((reading) => (
                <div className="reading-item" key={reading.id}>
                  <div className="reading-dot" />

                  <div className="reading-info">
                    <strong>{SLOTS[reading.time_slot]}</strong>
                    <span>
                      {String(reading.reading_date).slice(0, 10)}
                    </span>
                  </div>

                  <div className="reading-value">
                    <strong>{reading.glucose_value}</strong>
                    <span>mg/dL</span>
                  </div>

                  <button
                    className="icon-button"
                    title="Edit"
                    onClick={() => handleEdit(reading)}
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    className="icon-button danger-icon"
                    title="Delete"
                    onClick={() => handleDelete(reading.id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="dashboard-footer">
        Sweety keeps your readings organized. It does not replace
        professional medical advice.
      </footer>
    </AppLayout>
  );
}

function StatCard({ icon, label, value, suffix, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <span>{label}</span>
      <div className="stat-value">
        {value}
        {suffix && <small>{suffix}</small>}
      </div>
    </div>
  );
}