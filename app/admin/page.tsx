export default function AdminHome() {
  return (
    <div className="container">
      <div className="mb-4">
        <h1>Admin Dashboard</h1>
        <p className="text-muted">Manage events, scouting, analytics, and alliance insights.</p>
      </div>

      <div className="grid grid-cols-auto">
        <a href="/admin/events" className="card" style={{ textDecoration: "none" }}>
          <div style={{ fontWeight: 800, fontSize: "1.125rem", marginBottom: "0.5rem" }}>📅 Events</div>
          <p className="text-muted">Create and manage competition events</p>
        </a>
        <a href="/scout" className="card" style={{ textDecoration: "none" }}>
          <div style={{ fontWeight: 800, fontSize: "1.125rem", marginBottom: "0.5rem" }}>📊 Scout Entry</div>
          <p className="text-muted">Record match performance data</p>
        </a>
        <a href="/teams" className="card" style={{ textDecoration: "none" }}>
          <div style={{ fontWeight: 800, fontSize: "1.125rem", marginBottom: "0.5rem" }}>👥 Teams</div>
          <p className="text-muted">View and manage team information</p>
        </a>
        <a href="/analytics/ceiling-risk" className="card" style={{ textDecoration: "none" }}>
          <div style={{ fontWeight: 800, fontSize: "1.125rem", marginBottom: "0.5rem" }}>📈 Analytics</div>
          <p className="text-muted">Ceiling vs Risk analysis</p>
        </a>
        <a href="/admin/alliance" className="card" style={{ textDecoration: "none" }}>
          <div style={{ fontWeight: 800, fontSize: "1.125rem", marginBottom: "0.5rem" }}>🤝 Alliance Ranking</div>
          <p className="text-muted">Strategic alliance insights</p>
        </a>
      </div>
    </div>
  );
}