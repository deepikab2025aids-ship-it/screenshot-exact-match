import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { api } from '../services/api';
import StatusBadge from './StatusBadge';
import { STATUS } from './status';

export default function HistoryTable({ latestId }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [search]);

  // Reloads when the filters change and whenever a new reading arrives.
  useEffect(() => {
    const controller = new AbortController();
    api.history({ page, page_size: pageSize, search: query, status: status || undefined }, controller.signal)
      .then((data) => {
        setResult(data);
        setError(false);
        if (data.page !== page) setPage(data.page);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [page, pageSize, query, status, latestId]);

  const pages = result?.pages || 1;

  return (
    <section className="card">
      <div className="card-head wrap">
        <h2>Sensor History <small>latest first</small></h2>
        <div className="filters">
          <label className="search">
            <Search size={15} aria-hidden="true" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} maxLength={80}
              placeholder="Search time, value, status…" aria-label="Search history" />
          </label>
          <select value={status} aria-label="Filter by status"
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {Object.keys(STATUS).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
      </div>

      {error && <p className="inline-error" role="alert">Could not load history. Retrying with the next update.</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th><th className="num">Temperature (°C)</th><th className="num">Vibration (mm/s)</th>
              <th className="num">Current (A)</th><th>Predicted Status</th><th className="num">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {result?.items.map((row) => (
              <tr key={row.id}>
                <td>{row.local_time}</td>
                <td className="num">{row.temperature.toFixed(2)}</td>
                <td className="num">{row.vibration.toFixed(2)}</td>
                <td className="num">{row.current.toFixed(2)}</td>
                <td><StatusBadge status={row.status} /></td>
                <td className="num">{row.confidence.toFixed(1)}%</td>
              </tr>
            ))}
            {result && result.items.length === 0 && (
              <tr><td colSpan="6" className="empty">No readings match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span className="muted">{(result?.total || 0).toLocaleString()} records</span>
        <select value={pageSize} aria-label="Rows per page"
          onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
          {[10, 25, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}
        </select>
        <div className="pager">
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(1)}>First</button>
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
            <ChevronLeft size={16} />
          </button>
          <span>Page {page} of {pages}</span>
          <button className="btn ghost" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">
            <ChevronRight size={16} />
          </button>
          <button className="btn ghost" disabled={page >= pages} onClick={() => setPage(pages)}>Last</button>
        </div>
      </div>
    </section>
  );
}
