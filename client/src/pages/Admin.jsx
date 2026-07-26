import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import LeadTable from '../components/LeadTable';

const STATUS_FILTERS = ['All', 'New', 'Contacted', 'Closed'];

export default function Admin({ admin, onLoggedOut }) {
  const [leads, setLeads] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getLeads({
        search,
        status: statusFilter === 'All' ? '' : statusFilter,
      });
      setLeads(data.leads);
      setTotal(data.total);
    } catch (err) {
      setError(err.message || 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  // Debounce search typing so we don't fire a request per keystroke
  useEffect(() => {
    const t = setTimeout(fetchLeads, 300);
    return () => clearTimeout(t);
  }, [fetchLeads]);

  async function handleStatusChange(id, status) {
    setUpdatingId(id);
    const prev = leads;
    setLeads((ls) => ls.map((l) => (l._id === id ? { ...l, status } : l)));
    try {
      await api.updateStatus(id, status);
    } catch (err) {
      setLeads(prev); // roll back on failure
      setError('Could not update status. Try again.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleLogout() {
    await api.logout();
    onLoggedOut();
  }

  return (
    <div className="admin">
      <header className="admin__header">
        <div>
          <span className="wordmark">LeadDesk <em>Mini</em></span>
          <span className="admin__subtitle">Admin desk</span>
        </div>
        <div className="admin__header-right">
          <span className="mono admin__user">{admin?.username}</span>
          <button className="btn btn--outline btn--sm" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="admin__main">
        <div className="admin__toolbar">
          <input
            type="search"
            className="admin__search"
            placeholder="Search name, email, or message…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="admin__filters">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                className={`chip ${statusFilter === s ? 'chip--active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <span className="admin__count mono">{total} lead{total === 1 ? '' : 's'}</span>
        </div>

        {error && <p className="form__server-error">{error}</p>}

        {loading ? (
          <p className="empty-state">Loading…</p>
        ) : (
          <LeadTable leads={leads} onStatusChange={handleStatusChange} updatingId={updatingId} />
        )}
      </main>
    </div>
  );
}
