import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

function CreateModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault();
    try {
      const { data } = await api.post('/projects', form);
      onCreate(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>New Project</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Project Name</label>
            <input className="input" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description (optional)</label>
            <textarea className="input" rows={3} value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          {error && <p className="error">{error}</p>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary">Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    api.get('/projects').then(r => setProjects(r.data)).catch(console.error);
  }, []);

  return (
    <div className="page">
      <div className="page-header">
        <h1>Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>

      {projects.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: '#9ca3af' }}>
          No projects yet. Create your first project!
        </div>
      ) : (
        <div className="grid-2">
          {projects.map(p => (
            <Link to={`/projects/${p.id}`} key={p.id} style={{ display: 'block' }}>
              <div className="card" style={{ cursor: 'pointer', transition: 'box-shadow 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(79,70,229,0.15)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = ''}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{p.name}</h3>
                {p.description && <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>{p.description}</p>}
                <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#9ca3af' }}>
                  <span>👥 {p._count.members} members</span>
                  <span>✅ {p._count.tasks} tasks</span>
                  <span>by {p.owner.name}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showModal && (
        <CreateModal
          onClose={() => setShowModal(false)}
          onCreate={p => setProjects([p, ...projects])}
        />
      )}
    </div>
  );
}
