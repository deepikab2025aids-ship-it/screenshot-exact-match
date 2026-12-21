import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import type { HistoryResult } from "@/lib/machine-api";
import { classifyReadingSource } from "@/lib/machine-data";

interface HistoryTableProps {
  result: HistoryResult | null;
  online: boolean;
  page: number;
  search: string;
  status: string;
  onPageChange: (page: number) => void;
  onSearchChange: (search: string) => void;
  onStatusChange: (status: string) => void;
}

const STATUS_OPTIONS = ["HEALTHY", "WARNING", "DEFECT DETECTED"];

export function HistoryTable({
  result,
  online,
  page,
  search,
  status,
  onPageChange,
  onSearchChange,
  onStatusChange,
}: HistoryTableProps) {
  const pages = Math.max(1, result?.pages ?? 1);

  return (
    <section className="panel history-panel" aria-labelledby="history-title" id="sensor-history">
      <div className="section-heading history-heading">
        <div>
          <p className="eyebrow">SQLITE · FASTAPI</p>
          <h2 id="history-title">Sensor history</h2>
        </div>
        <div className="history-filters">
          <label className="history-search">
            <Search size={15} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              maxLength={80}
              placeholder="Search readings…"
              aria-label="Search sensor history"
            />
          </label>
          <label className="visually-hidden" htmlFor="history-status">
            Filter history by prediction
          </label>
          <select
            id="history-status"
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            <option value="">All predictions</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="history-table-wrap">
        <table className="history-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Source</th>
              <th className="numeric-cell">Temperature</th>
              <th className="numeric-cell">Vibration</th>
              <th className="numeric-cell">Current</th>
              <th>Prediction</th>
              <th className="numeric-cell">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {result?.items.map((reading, index) => {
              const source = classifyReadingSource(reading.source);
              const tone =
                reading.status === "HEALTHY"
                  ? "healthy"
                  : reading.status === "WARNING"
                    ? "warning"
                    : reading.status === "DEFECT DETECTED"
                      ? "danger"
                      : "muted";
              return (
                <tr key={reading.id ?? `${reading.timestamp ?? "reading"}-${index}`}>
                  <td>{reading.local_time ?? reading.timestamp ?? "—"}</td>
                  <td>
                    <span className={`source-tag source-${source}`}>
                      {source === "hardware"
                        ? "Hardware"
                        : source === "simulation"
                          ? "Demo"
                          : "Unknown"}
                    </span>
                  </td>
                  <td className="numeric-cell">
                    {reading.temperature.toFixed(2)} <small>°C</small>
                  </td>
                  <td className="numeric-cell">
                    {reading.vibration.toFixed(2)} <small>mm/s</small>
                  </td>
                  <td className="numeric-cell">
                    {reading.current.toFixed(2)} <small>A</small>
                  </td>
                  <td>
                    <span className={`status-tag tone-${tone}`}>
                      {reading.status ?? "Not reported"}
                    </span>
                  </td>
                  <td className="numeric-cell">
                    {typeof reading.confidence === "number"
                      ? `${reading.confidence.toFixed(1)}%`
                      : "—"}
                  </td>
                </tr>
              );
            })}
            {result?.items.length === 0 && (
              <tr>
                <td className="table-empty" colSpan={7}>
                  No readings match these filters.
                </td>
              </tr>
            )}
            {!result && (
              <tr>
                <td className="table-empty" colSpan={7}>
                  {online ? "Loading sensor history…" : "Connect the API to view stored readings."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="history-footer">
        <span>
          {result
            ? `${result.total.toLocaleString()} hardware readings found in the latest 200 matching service records`
            : "No hardware history loaded"}
        </span>
        <div className="pagination-controls">
          <button
            type="button"
            aria-label="Previous history page"
            disabled={!result || page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Page {result?.page ?? page} of {pages}
          </span>
          <button
            type="button"
            aria-label="Next history page"
            disabled={!result || page >= pages}
            onClick={() => onPageChange(Math.min(pages, page + 1))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
