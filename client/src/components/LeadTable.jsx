const STATUSES = ['New', 'Contacted', 'Closed'];

export default function LeadTable({ leads, onStatusChange, updatingId }) {
  if (leads.length === 0) {
    return <p className="empty-state">No leads match this view yet.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="lead-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Budget</th>
            <th>Message</th>
            <th>Received</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead._id}>
              <td>{lead.name}</td>
              <td><a href={`mailto:${lead.email}`}>{lead.email}</a></td>
              <td>{lead.budgetRange}</td>
              <td className="lead-table__message" title={lead.message}>{lead.message}</td>
              <td className="mono">{new Date(lead.createdAt).toLocaleDateString()}</td>
              <td>
                <select
                  className={`status-pill status-pill--${lead.status.toLowerCase()}`}
                  value={lead.status}
                  disabled={updatingId === lead._id}
                  onChange={(e) => onStatusChange(lead._id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
