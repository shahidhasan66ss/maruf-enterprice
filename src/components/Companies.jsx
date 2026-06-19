import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Building2 } from 'lucide-react';
import { api } from '../utils/api';

export default function Companies({ companies, refreshData, dbConnected }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dbConnected) {
      alert("Offline Mode: Please connect to the database to manage companies.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.updateCompany({ id: editingId, ...formData });
      } else {
        await api.createCompany(formData);
      }
      await refreshData();
      resetForm();
    } catch (err) {
      alert("Error saving company: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!dbConnected) {
      alert("Offline Mode: Cannot delete companies.");
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete "${name}"? This will also delete all associated products and transactions.`)) {
      try {
        await api.deleteCompany(id);
        await refreshData();
      } catch (err) {
        alert("Error deleting company: " + err.message);
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '' });
    setIsAdding(false);
    setEditingId(null);
  };

  const startEdit = (company) => {
    setFormData({ name: company.name });
    setEditingId(company.id);
    setIsAdding(true);
  };

  return (
    <div className="fade-in">
      <div className="header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Manage Companies</h1>
          <p style={{ color: '#94a3b8' }}>Add and configure dealership companies</p>
        </div>
        {!isAdding && (
          <button className="primary-btn" onClick={() => setIsAdding(true)}>
            <Plus size={20} />
            <span>Add Company</span>
          </button>
        )}
      </div>

      {isAdding && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.2rem', color: '#fff' }}>
            {editingId ? 'Edit Company' : 'Register New Company'}
          </h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label>Company Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. PRAN, Square, Akij..."
                className="form-input"
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="button" className="secondary-btn" onClick={resetForm} disabled={isSubmitting}>
                Cancel
              </button>
              <button type="submit" className="primary-btn" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : (editingId ? 'Update' : 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Company Name</th>
              <th>Created At</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {companies.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                  <Building2 size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                  <p>No companies found. Click "Add Company" to get started.</p>
                </td>
              </tr>
            ) : (
              companies.map(company => (
                <tr key={company.id}>
                  <td>#{company.id}</td>
                  <td style={{ fontWeight: 600, color: '#fff' }}>{company.name}</td>
                  <td style={{ color: '#94a3b8' }}>
                    {company.created_at ? new Date(company.created_at).toLocaleDateString() : 'Demo Data'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button className="icon-btn edit" onClick={() => startEdit(company)} title="Edit">
                        <Edit2 size={18} />
                      </button>
                      <button className="icon-btn delete" onClick={() => handleDelete(company.id, company.name)} title="Delete">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
