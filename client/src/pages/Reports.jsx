import { useEffect, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Activity,
  CalendarDays,
} from "lucide-react";

import api from "../services/api";
import AppLayout from "../components/AppLayout";

const todayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

const REPORT_TYPES = {
  daily: "Daily report",
  "month-to-date": "Month-to-date report",
  monthly: "Previous monthly report",
};

const SLOTS = {
  morning: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

export default function Reports() {
  const [date, setDate] = useState(todayInIndia());
  const [type, setType] = useState("daily");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReport() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(`/reports/${type}`, {
          params: { date },
        });

        if (active) {
          setReport(response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load report."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReport();

    return () => {
      active = false;
    };
  }, [date, type]);

  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ANALYTICS</span>
          <h1>Your glucose reports</h1>
          <p>Review your glucose reading summaries.</p>
        </div>
        <div className="date-control">
          <CalendarDays size={18} />
          <input
            type="date"
            value={date}
            max={todayInIndia()}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <section className="panel report-selector">
        <div>
          <h2>Select report period</h2>
          <p>Choose the reporting period you want to review.</p>
        </div>

        <div className="report-tabs">
          {Object.entries(REPORT_TYPES).map(([key, label]) => (
            <button
              key={key}
              className={type === key ? "report-tab active" : "report-tab"}
              onClick={() => setType(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="panel empty-state">Loading report...</div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : report ? (
        <>
          <div className="report-period">
            <BarChart3 size={20} />
            <div>
              <strong>{REPORT_TYPES[type]}</strong>
              <span>
                {report.dateRange.startDate} — {report.dateRange.endDate}
              </span>
            </div>
          </div>

          <section className="stats-grid">
            <ReportStat
              icon={<Activity />}
              label="Total readings"
              value={report.summary.count}
              suffix=""
              color="blue"
            />
            <ReportStat
              icon={<TrendingUp />}
              label="Highest"
              value={report.summary.highest ?? "—"}
              suffix={report.summary.highest === null ? "" : "mg/dL"}
              color="orange"
            />
            <ReportStat
              icon={<TrendingDown />}
              label="Lowest"
              value={report.summary.lowest ?? "—"}
              suffix={report.summary.lowest === null ? "" : "mg/dL"}
              color="green"
            />
            <ReportStat
              icon={<BarChart3 />}
              label="Average"
              value={report.summary.average ?? "—"}
              suffix={report.summary.average === null ? "" : "mg/dL"}
              color="purple"
            />
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Reading details</h2>
                <p>Individual readings for the selected report.</p>
              </div>
            </div>

            {report.empty ? (
              <div className="empty-state">
                <BarChart3 size={32} />
                <h3>No readings available</h3>
                <p>{report.message}</p>
              </div>
            ) : type === "daily" ? (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time slot</th>
                      <th>Glucose reading</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.readings || []).map((reading) => (
                      <tr key={reading.id}>
                        <td>
                          {String(reading.reading_date).slice(0, 10)}
                        </td>
                        <td>{SLOTS[reading.time_slot]}</td>
                        <td>
                          <strong>{reading.glucose_value} mg/dL</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <BarChart3 size={32} />
                <h3>Summary generated</h3>
                <p>
                  Your report includes all readings in this date range.
                  Individual readings can be viewed from the Dashboard.
                </p>
              </div>
            )}
          </section>
        </>
      ) : null}
    </AppLayout>
  );
}

function ReportStat({ icon, label, value, suffix, color }) {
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