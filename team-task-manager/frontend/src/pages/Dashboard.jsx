import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/dashboard').then(r => setStats(r.data)).catch(console.error);
  }, []);

  if (!stats) return <div className="page">Loading...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <Link to="/projects" className="btn btn-primary">View Projects</Link>
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { label: 'Projects', num: stats.totalProjects, color: '#4f46e5' },
          { label: 'Total Tasks', num: stats.totalTasks, color: '#0891b2' },
          { label: 'My Tasks', num: stats.myTasks, color: '#7c3aed' },
          { label: 'Overdue', num: stats.overdue, color: '#dc2626' },
        ].map(s => (
          <div className="card stat-card" key={s.label}>
            <div className="stat-num" style={{ color: s.color }}>{s.num}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Tasks by Status</h2>
        <div style={{ display: 'flex', gap: 24 }}>
          {[
            { label: 'To Do', val: stats.byStatus.TODO, cls: 'badge-todo' },
            { label: 'In Progress', val: stats.byStatus.IN_PROGRESS, cls: 'badge-in_progress' },
            { label: 'Done', val: stats.byStatus.DONE, cls: 'badge-done' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <span className={`badge ${s.cls}`} style={{ fontSize: 13, padding: '4px 14px' }}>{s.label}</span>
              <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8 }}>{s.val}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
