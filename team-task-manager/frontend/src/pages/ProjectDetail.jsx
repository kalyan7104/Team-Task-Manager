import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../App';

const STATUS_OPTIONS = ['TODO', 'IN_PROGRESS', 'DONE'];

function TaskModal({ project, task, onClose, onSave }) {
  const [form, setForm] = useState(
    task
      ? { title: task.title, description: task.description || '', status: task.status, assigneeId: task.assigneeId || '', dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '' }
      : { title: '', description: '', status: 'TODO', assigneeId: '', dueDate: '' }
  );
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault();
    try {
      const payload = { ...form, assigneeId: form.assigneeId || null, dueDate: form.dueDate || null };
      let data;
      if (task) {
        ({ data } = await api.put(`/tasks/${task.id}`, payload));
      } else {
        ({ data } = await api.post('/tasks', { ...payload, projectId: project.id }));
      }
      onSave(data, !!task);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{task ? 'Edit Task' : 'New Task'}</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Title</label>
            <input className="input" value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea className="input" rows={2} value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Status</label>
            <select className="input" value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Assign To</label>
            <select className="input" value={form.assigneeId}
              onChange={e => setForm({ ...form, assigneeId: e.target.value })}>
              <option value="">Unassigned</option>
              {project.members.map(m => (
                <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Due Date</label>
            <input className="input" type="date" value={form.dueDate}
              onChange={e => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          {error && <p className="error">{error}</p>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary">{task ? 'Save' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddMemberModal({ projectId, onClose, onAdd }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/projects/${projectId}/members`, { email, role });
      onAdd(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>Add Member</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Email</label>
            <input className="input" type="email" value={email}
              onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Role</label>
            <select className="input" value={role} onChange={e => setRole(e.target.value)}>
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          {error && <p className="error">{error}</p>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary">Add</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tab, setTab] = useState('tasks');
  const [filter, setFilter] = useState('ALL');
  const [taskModal, setTaskModal] = useState(null); // null | 'new' | task object
  const [memberModal, setMemberModal] = useState(false);

  useEffect(() => {
    api.get(`/projects/${id}`).then(r => setProject(r.data)).catch(() => navigate('/projects'));
  }, [id]);

  if (!project) return <div className="page">Loading...</div>;

  const isAdmin = project.currentUserRole === 'ADMIN';
  const now = new Date();

  const filteredTasks = project.tasks.filter(t =>
    filter === 'ALL' ? true : filter === 'OVERDUE'
      ? t.dueDate && new Date(t.dueDate) < now && t.status !== 'DONE'
      : t.status === filter
  );

  const deleteProject = async () => {
    if (!confirm('Delete this project?')) return;
    await api.delete(`/projects/${id}`);
    navigate('/projects');
  };

  const deleteTask = async taskId => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/tasks/${taskId}`);
    setProject({ ...project, tasks: project.tasks.filter(t => t.id !== taskId) });
  };

  const removeMember = async userId => {
    if (!confirm('Remove this member?')) return;
    await api.delete(`/projects/${id}/members/${userId}`);
    setProject({ ...project, members: project.members.filter(m => m.user.id !== userId) });
  };

  const handleTaskSave = (task, isEdit) => {
    if (isEdit) {
      setProject({ ...project, tasks: project.tasks.map(t => t.id === task.id ? task : t) });
    } else {
      setProject({ ...project, tasks: [task, ...project.tasks] });
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/projects')} style={{ marginBottom: 8 }}>← Back</button>
          <h1>{project.name}</h1>
          {project.description && <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>{project.description}</p>}
        </div>
        {isAdmin && (
          <button className="btn btn-danger btn-sm" onClick={deleteProject}>Delete Project</button>
        )}
      </div>

      <div className="tabs">
        {['tasks', 'members'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['ALL', 'TODO', 'IN_PROGRESS', 'DONE', 'OVERDUE'].map(f => (
                <button key={f} className={`tab ${filter === f ? 'active' : ''}`}
                  style={{ padding: '4px 12px', fontSize: 12 }} onClick={() => setFilter(f)}>
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setTaskModal('new')}>+ Task</button>
          </div>

          {filteredTasks.length === 0 ? (
            <p style={{ color: '#9ca3af', textAlign: 'center', padding: 24 }}>No tasks found.</p>
          ) : (
            filteredTasks.map(task => {
              const isOverdue = task.dueDate && new Date(task.dueDate) < now && task.status !== 'DONE';
              return (
                <div className="task-item" key={task.id}>
                  <div className="task-info">
                    <div className="task-title">{task.title}</div>
                    {task.description && <div className="task-meta">{task.description}</div>}
                    <div className="task-meta" style={{ marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`badge badge-${task.status.toLowerCase()}`}>{task.status.replace('_', ' ')}</span>
                      {task.assignee && <span>👤 {task.assignee.name}</span>}
                      {task.dueDate && (
                        <span className={isOverdue ? 'badge badge-overdue' : ''}>
                          📅 {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => setTaskModal(task)}>Edit</button>
                    {(isAdmin || task.creatorId === user.id) && (
                      <button className="btn btn-danger btn-sm" onClick={() => deleteTask(task.id)}>Del</button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>Team Members</h2>
            {isAdmin && (
              <button className="btn btn-primary btn-sm" onClick={() => setMemberModal(true)}>+ Add Member</button>
            )}
          </div>
          {project.members.map(m => (
            <div className="member-row" key={m.user.id}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{m.user.name}</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>{m.user.email}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge badge-${m.role.toLowerCase()}`}>{m.role}</span>
                {isAdmin && m.user.id !== user.id && (
                  <button className="btn btn-danger btn-sm" onClick={() => removeMember(m.user.id)}>Remove</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {taskModal && (
        <TaskModal
          project={project}
          task={taskModal === 'new' ? null : taskModal}
          onClose={() => setTaskModal(null)}
          onSave={handleTaskSave}
        />
      )}

      {memberModal && (
        <AddMemberModal
          projectId={id}
          onClose={() => setMemberModal(false)}
          onAdd={m => setProject({ ...project, members: [...project.members, m] })}
        />
      )}
    </div>
  );
}
