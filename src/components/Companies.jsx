import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { Plus, Edit3, Trash2, Building2, X, CheckCircle2, Upload, Image as ImageIcon } from 'lucide-react';
import { api, getApiBaseUrl } from '../utils/api';

const GRADIENTS = [
  'linear-gradient(135deg,#3B82F6,#8B5CF6)',
  'linear-gradient(135deg,#10B981,#3B82F6)',
  'linear-gradient(135deg,#F59E0B,#EF4444)',
  'linear-gradient(135deg,#8B5CF6,#EC4899)',
  'linear-gradient(135deg,#06B6D4,#3B82F6)',
  'linear-gradient(135deg,#EF4444,#F59E0B)',
];
const getGradient = (name = '') => GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];

export default function Companies({ companies, refreshData, dbConnected }) {
  const [showModal, setShowModal]       = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [formData, setFormData]         = useState({ name: '' });
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl]     = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saved, setSaved]               = useState(false);
  const [hoveredId, setHoveredId]       = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const openAddModal = () => {
    setEditingCompany(null);
    setFormData({ name: '' });
    setSelectedImage(null);
    setPreviewUrl(null);
    setSaved(false);
    setShowModal(true);
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setFormData({ name: company.name });
    setSelectedImage(null);
    setPreviewUrl(company.image ? `${getApiBaseUrl().replace(/\/$/, '')}/${company.image}` : null);
    setSaved(false);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCompany(null);
    setSaved(false);
  };

  const handleImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) { alert('Company name is required.'); return; }
    if (!dbConnected) { alert('Offline Mode: Please connect to the database.'); return; }
    setIsSubmitting(true);
    try {
      let finalData = { ...formData };
      if (selectedImage) {
        const uploadRes = await api.uploadImage(selectedImage);
        finalData.image = uploadRes.data.image_path;
      }
      if (editingCompany) {
        await api.updateCompany({ id: editingCompany.id, ...finalData });
      } else {
        await api.createCompany(finalData);
      }
      await refreshData();
      setSaved(true);
      setTimeout(() => closeModal(), 1000);
    } catch (err) {
      alert('Error saving company: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!dbConnected) { alert('Offline Mode: Cannot delete companies.'); return; }
    setDeleteConfirmId(id);
  };

  const confirmDelete = async (id, name) => {
    try {
      await api.deleteCompany(id);
      await refreshData();
    } catch (err) {
      alert('Error deleting company: ' + err.message);
    } finally {
      setDeleteConfirmId(null);
    }
  };

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Companies</h1>
          <p style={{ color: '#94a3b8', marginTop: '0.25rem', fontSize: '0.95rem' }}>
            Manage your dealership companies
          </p>
        </div>
        <button onClick={openAddModal}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1.25rem', borderRadius: 12, background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', border: 'none', color: '#fff', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 14px rgba(59,130,246,0.35)', transition: 'all 0.2s' }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <Plus size={18} /> Add Company
        </button>
      </div>

      {/* ── Company Cards Grid ── */}
      {companies.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '5rem 2rem', color: '#475569' }}>
          <Building2 size={56} style={{ opacity: 0.2, margin: '0 auto 1rem', display: 'block' }} />
          <div style={{ fontWeight: 600, color: '#fff', fontSize: '1.1rem', marginBottom: '0.4rem' }}>No companies yet</div>
          <div style={{ fontSize: '0.9rem' }}>Click "Add Company" to register your first one.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
          {companies.map(company => {
            const isHovered = hoveredId === company.id;
            const isDeleteConfirm = deleteConfirmId === company.id;
            const grad = getGradient(company.name);
            const logoUrl = company.image ? `${getApiBaseUrl().replace(/\/$/, '')}/${company.image}` : null;

            return (
              <div key={company.id}
                onMouseEnter={() => setHoveredId(company.id)}
                onMouseLeave={() => { setHoveredId(null); }}
                style={{
                  background: 'linear-gradient(180deg, hsl(222 47% 10%) 0%, hsl(222 47% 8%) 100%)',
                  border: `1px solid ${isHovered ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)'}`,
                  borderRadius: 18,
                  padding: '1.5rem',
                  position: 'relative',
                  transition: 'all 0.25s',
                  transform: isHovered ? 'translateY(-3px)' : 'none',
                  boxShadow: isHovered ? '0 12px 32px rgba(0,0,0,0.4)' : '0 4px 12px rgba(0,0,0,0.2)',
                  overflow: 'hidden',
                }}
              >
                {/* gradient accent bar top */}
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: grad, borderRadius: '18px 18px 0 0' }} />

                {/* Hover action buttons */}
                <div style={{
                  position: 'absolute', top: '1rem', right: '1rem',
                  display: 'flex', gap: '0.4rem',
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 0.2s',
                  pointerEvents: isHovered ? 'auto' : 'none',
                }}>
                  <button onClick={() => openEditModal(company)}
                    title="Edit"
                    style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', color: '#3B82F6', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(59,130,246,0.22)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(59,130,246,0.1)'; e.currentTarget.style.transform = 'scale(1)'; }}
                  ><Edit3 size={15} /></button>

                  <button onClick={() => handleDelete(company.id, company.name)}
                    title="Delete"
                    style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.25)', color: '#F43F5E', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.22)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.1)'; e.currentTarget.style.transform = 'scale(1)'; }}
                  ><Trash2 size={15} /></button>
                </div>

                {/* Delete confirmation inline */}
                {isDeleteConfirm && (
                  <div style={{
                    position: 'absolute', inset: 0, borderRadius: 18, zIndex: 10,
                    background: 'rgba(10,14,28,0.95)', backdropFilter: 'blur(8px)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem',
                    padding: '1.5rem',
                  }}>
                    <Trash2 size={28} color="#F43F5E" />
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ color: '#fff', fontWeight: 700, marginBottom: '0.3rem' }}>Delete Company?</div>
                      <div style={{ color: '#94a3b8', fontSize: '0.82rem' }}>This will also remove all related products & transactions.</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button onClick={() => setDeleteConfirmId(null)}
                        style={{ height: 36, padding: '0 1rem', borderRadius: 9, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                      >Cancel</button>
                      <button onClick={() => confirmDelete(company.id, company.name)}
                        style={{ height: 36, padding: '0 1rem', borderRadius: 9, background: 'linear-gradient(135deg,#F43F5E,#E11D48)', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', boxShadow: '0 4px 12px rgba(244,63,94,0.3)' }}
                      >Yes, Delete</button>
                    </div>
                  </div>
                )}

                {/* Card content */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.75rem' }}>
                  {/* Logo */}
                  <div style={{ width: 54, height: 54, borderRadius: 14, flexShrink: 0, overflow: 'hidden', background: grad, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                    {logoUrl
                      ? <img src={logoUrl} alt={company.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <Building2 size={24} color="#fff" />
                    }
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1.05rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {company.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.25rem' }}>
                      {company.created_at ? `Since ${new Date(company.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}` : 'Active'}
                    </div>
                  </div>
                </div>

                {/* ID badge */}
                <div style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.72rem', color: '#334155', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', padding: '0.2rem 0.55rem', borderRadius: 6, fontWeight: 600 }}>
                    ID #{company.id}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {showModal && ReactDOM.createPortal(
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(2,6,18,0.85)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem', animation: 'modalFadeIn 0.2s ease-out' }}
          onClick={closeModal}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 460, background: 'linear-gradient(180deg, hsl(222 47% 10%) 0%, hsl(222 47% 7%) 100%)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 22, boxShadow: '0 24px 80px rgba(0,0,0,0.6)', overflow: 'hidden', animation: 'modalSlideUp 0.3s cubic-bezier(0.16,1,0.3,1)' }}
          >
            {/* Header */}
            <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, rgba(59,130,246,0.06), rgba(139,92,246,0.06))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(59,130,246,0.35)' }}>
                  <Building2 size={20} color="#fff" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1.15rem' }}>{editingCompany ? 'Edit Company' : 'Add New Company'}</div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{editingCompany ? 'Update company details' : 'Register a new company'}</div>
                </div>
              </div>
              <button onClick={closeModal} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', borderRadius: 8, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '2rem' }}>
              {/* Company Name */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.02em' }}>COMPANY NAME *</label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. PRAN, Square, Akij..."
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  style={{ width: '100%', height: 46, padding: '0 1rem', borderRadius: 11, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#fff', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
                  onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>

              {/* Logo upload */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.02em' }}>COMPANY LOGO (OPTIONAL)</label>
                <div
                  onClick={() => document.getElementById('company-img-input').click()}
                  style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: 12, border: `1.5px dashed ${previewUrl ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.12)'}`, background: 'rgba(255,255,255,0.02)', cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(59,130,246,0.4)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = previewUrl ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.12)'}
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="logo preview" style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(16,185,129,0.3)' }} />
                  ) : (
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ImageIcon size={20} color="#475569" />
                    </div>
                  )}
                  <div>
                    <div style={{ color: previewUrl ? '#10B981' : '#94a3b8', fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Upload size={13} /> {previewUrl ? 'Logo ready · click to change' : 'Click to upload logo'}
                    </div>
                    <div style={{ color: '#475569', fontSize: '0.75rem', marginTop: '0.2rem' }}>PNG, JPG, WEBP — up to 3 MB</div>
                  </div>
                </div>
                <input id="company-img-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImageFile(e.target.files[0])} />
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="button" onClick={closeModal}
                  style={{ flex: 1, height: 46, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#cbd5e1', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#fff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#cbd5e1'; }}
                >Cancel</button>
                <button type="button" onClick={handleSubmit} disabled={isSubmitting || saved}
                  style={{ flex: 2, height: 46, borderRadius: 12, background: saved ? 'linear-gradient(135deg,#10B981,#059669)' : 'linear-gradient(135deg,#3B82F6,#8B5CF6)', border: 'none', color: '#fff', fontWeight: 700, cursor: (isSubmitting || saved) ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', boxShadow: saved ? '0 6px 20px rgba(16,185,129,0.3)' : '0 6px 20px rgba(59,130,246,0.3)', transition: 'all 0.2s', fontSize: '0.95rem', opacity: isSubmitting ? 0.7 : 1 }}
                  onMouseEnter={e => { if (!isSubmitting && !saved) e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { if (!isSubmitting && !saved) e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  {saved ? <><CheckCircle2 size={18} /> {editingCompany ? 'Updated!' : 'Saved!'}</> : isSubmitting ? 'Saving...' : <><Plus size={18} /> {editingCompany ? 'Save Changes' : 'Add Company'}</>}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
