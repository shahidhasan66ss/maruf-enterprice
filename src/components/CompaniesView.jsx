import React, { useState, useRef } from 'react';
import {
  Building2, Plus, Image as ImageIcon, PackageOpen,
  ArrowRight, Search, X, CheckCircle2, Boxes, TrendingUp,
  Edit3, Trash2
} from 'lucide-react';
import { api, getApiBaseUrl } from '../utils/api';

/* Deterministic gradient per company name */
const GRADIENTS = [
  'linear-gradient(135deg,#3B82F6,#8B5CF6)',
  'linear-gradient(135deg,#10B981,#3B82F6)',
  'linear-gradient(135deg,#F59E0B,#EF4444)',
  'linear-gradient(135deg,#8B5CF6,#EC4899)',
  'linear-gradient(135deg,#06B6D4,#3B82F6)',
  'linear-gradient(135deg,#EF4444,#F59E0B)',
  'linear-gradient(135deg,#10B981,#06B6D4)',
  'linear-gradient(135deg,#EC4899,#8B5CF6)',
];
const getGradient = (name = '') =>
  GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];

const getInitials = (name = '') =>
  name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();

export default function CompaniesView({ companies, products, onCreateCompany, onUploadImage, refreshData, setActiveTab, setSelectedCompanyId }) {
  const [showModal, setShowModal]         = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [newCompany, setNewCompany]       = useState({ name: '', imageFile: null, imagePreview: '' });
  const [isProcessing, setIsProcessing]   = useState(false);
  const [search, setSearch]               = useState('');
  const [saved, setSaved]                 = useState(false);
  const [hoveredId, setHoveredId]         = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { alert('Image too large — max 2 MB.'); return; }
    // Store the raw File object for upload, and a local URL just for preview
    const previewUrl = URL.createObjectURL(file);
    setNewCompany(p => ({ ...p, imageFile: file, imagePreview: previewUrl }));
  };

  const openAddModal = () => {
    setEditingCompany(null);
    setNewCompany({ name: '', imageFile: null, imagePreview: '' });
    setSaved(false);
    setShowModal(true);
  };

  const openEditModal = (e, company) => {
    e.stopPropagation();
    setEditingCompany(company);
    const existingPreview = company.image ? `${getApiBaseUrl().replace(/\/$/, '')}/${company.image}` : '';
    setNewCompany({ name: company.name, imageFile: null, imagePreview: existingPreview });
    setSaved(false);
    setShowModal(true);
  };

  const handleAddCompany = async () => {
    if (!newCompany.name.trim()) { alert('Company name is required.'); return; }
    setIsProcessing(true);
    try {
      const payload = { name: newCompany.name.trim() };
      if (newCompany.imageFile) {
        const uploadRes = await onUploadImage(newCompany.imageFile);
        payload.image = uploadRes.data.image_path;
      }
      if (editingCompany) {
        await api.updateCompany({ id: editingCompany.id, ...payload });
      } else {
        await onCreateCompany(payload);
      }
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        setShowModal(false);
        setEditingCompany(null);
        setNewCompany({ name: '', imageFile: null, imagePreview: '' });
      }, 1200);
    } catch (e) {
      alert('Error saving company: ' + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const closeModal = () => {
    if (newCompany.imageFile && newCompany.imagePreview) URL.revokeObjectURL(newCompany.imagePreview);
    setShowModal(false);
    setEditingCompany(null);
    setNewCompany({ name: '', imageFile: null, imagePreview: '' });
  };

  const handleDeleteClick = (e, id) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const confirmDelete = async (id) => {
    try {
      await api.deleteCompany(id);
      if (refreshData) await refreshData();
    } catch (err) {
      alert('Error deleting company: ' + err.message);
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const filtered = companies.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalProducts = products.length;
  const avgProducts   = companies.length
    ? (totalProducts / companies.length).toFixed(1)
    : 0;

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={22} color="#fff" />
            </div>
            <h1 style={{ margin: 0 }}>Companies</h1>
          </div>
          <p style={{ margin: 0, color: '#64748b' }}>Manage your dealership companies and navigate to their product catalogue.</p>
        </div>
        <button
          onClick={openAddModal}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.75rem 1.4rem', borderRadius: 12, border: 'none', cursor: 'pointer',
            background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
            color: '#fff', fontWeight: 600, fontSize: '0.9rem',
            boxShadow: '0 4px 20px rgba(59,130,246,0.35)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <Plus size={18} /> Add New Company
        </button>
      </div>

      {/* ── Summary Stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total Companies',   value: companies.length, icon: Building2,   color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
          { label: 'Total Products',    value: totalProducts,    icon: Boxes,        color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
          { label: 'Avg Products / Co', value: avgProducts,      icon: TrendingUp,   color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} style={{
            background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14,
            padding: '1.1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem',
          }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon size={20} color={color} />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#fff', lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Search Bar ── */}
      <div style={{ position: 'relative', maxWidth: 380, marginBottom: '1.75rem' }}>
        <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
        <input
          type="text"
          placeholder="Search companies…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%', paddingLeft: '2.6rem', paddingRight: '1rem',
            height: 42, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(15,23,42,0.6)', color: '#fff', fontSize: '0.9rem',
            outline: 'none', transition: 'border-color 0.2s',
          }}
          onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
          onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
        />
      </div>

      {/* ── Company Cards Grid ── */}
      {filtered.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '5rem 2rem',
          background: 'rgba(15,23,42,0.4)', border: '1px dashed rgba(255,255,255,0.08)',
          borderRadius: 16, color: '#64748b',
        }}>
          <Building2 size={52} style={{ opacity: 0.3, marginBottom: '1rem' }} />
          <h3 style={{ color: '#fff', fontWeight: 500, marginBottom: '0.5rem' }}>
            {search ? 'No companies match your search' : 'No companies yet'}
          </h3>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            {search ? 'Try a different keyword.' : "Click 'Add New Company' to get started."}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: '1.25rem' }}>
          {filtered.map(company => {
            const companyProducts = products.filter(p => p.company_id === company.id);
            const lowStock = companyProducts.filter(p => p.stock_level <= p.min_stock).length;
            const grad = getGradient(company.name);
            const isHovered = hoveredId === company.id;
            const isDeleteConfirm = deleteConfirmId === company.id;
            return (
              <div
                key={company.id}
                onClick={() => { if (!isDeleteConfirm) { setSelectedCompanyId(company.id); setActiveTab('company-products'); } }}
                onMouseEnter={e => {
                  setHoveredId(company.id);
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 16px 40px rgba(0,0,0,0.4)';
                  e.currentTarget.style.borderColor = 'rgba(59,130,246,0.35)';
                }}
                onMouseLeave={e => {
                  setHoveredId(null);
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
                }}
                style={{
                  background: 'rgba(15,23,42,0.55)',
                  backdropFilter: 'blur(16px)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 18,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
                  position: 'relative',
                }}
              >
                {/* Top accent bar */}
                <div style={{ height: 4, background: grad }} />

                {/* Hover action buttons */}
                <div style={{
                  position: 'absolute', top: '1rem', right: '1rem', zIndex: 5,
                  display: 'flex', gap: '0.35rem',
                  opacity: isHovered && !isDeleteConfirm ? 1 : 0,
                  transition: 'opacity 0.2s',
                  pointerEvents: isHovered && !isDeleteConfirm ? 'auto' : 'none',
                }}>
                  <button onClick={(e) => openEditModal(e, company)}
                    title="Edit"
                    style={{ background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.25)', color: '#3B82F6', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backdropFilter: 'blur(4px)', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.stopPropagation(); e.currentTarget.style.background = 'rgba(59,130,246,0.25)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(59,130,246,0.12)'; e.currentTarget.style.transform = 'scale(1)'; }}
                  ><Edit3 size={14} /></button>
                  <button onClick={(e) => handleDeleteClick(e, company.id)}
                    title="Delete"
                    style={{ background: 'rgba(244,63,94,0.12)', border: '1px solid rgba(244,63,94,0.25)', color: '#F43F5E', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backdropFilter: 'blur(4px)', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.stopPropagation(); e.currentTarget.style.background = 'rgba(244,63,94,0.25)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.12)'; e.currentTarget.style.transform = 'scale(1)'; }}
                  ><Trash2 size={14} /></button>
                </div>

                {/* Inline delete confirmation overlay */}
                {isDeleteConfirm && (
                  <div onClick={e => e.stopPropagation()} style={{
                    position: 'absolute', inset: 0, borderRadius: 18, zIndex: 10,
                    background: 'rgba(10,14,28,0.94)', backdropFilter: 'blur(8px)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.85rem',
                    padding: '1.5rem',
                  }}>
                    <Trash2 size={28} color="#F43F5E" />
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ color: '#fff', fontWeight: 700, marginBottom: '0.25rem' }}>Delete "{company.name}"?</div>
                      <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Also removes all products &amp; transactions.</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.65rem' }}>
                      <button onClick={() => setDeleteConfirmId(null)}
                        style={{ height: 34, padding: '0 0.9rem', borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem' }}
                      >Cancel</button>
                      <button onClick={() => confirmDelete(company.id)}
                        style={{ height: 34, padding: '0 0.9rem', borderRadius: 8, background: 'linear-gradient(135deg,#F43F5E,#E11D48)', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', boxShadow: '0 4px 12px rgba(244,63,94,0.3)' }}
                      >Yes, Delete</button>
                    </div>
                  </div>
                )}

                <div style={{ padding: '1.4rem 1.5rem' }}>
                  {/* Avatar + Name */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div style={{
                      width: 56, height: 56, borderRadius: 14, flexShrink: 0,
                      background: company.image ? 'transparent' : grad,
                      overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
                    }}>
                      {company.image
                        ? <img src={company.image.startsWith('data:') ? company.image : `${getApiBaseUrl().replace(/\/$/, '')}/${company.image}`} alt={company.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span style={{ color: '#fff', fontWeight: 700, fontSize: '1.1rem' }}>{getInitials(company.name)}</span>}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{
                        margin: '0 0 0.2rem 0', color: '#fff', fontSize: '1.1rem', fontWeight: 700,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>{company.name}</h3>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>ID #{company.id}</span>
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    <div style={{
                      flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 10,
                      padding: '0.75rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)',
                    }}>
                      <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>{companyProducts.length}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.15rem' }}>Products</div>
                    </div>
                    <div style={{
                      flex: 1, background: lowStock > 0 ? 'rgba(244,63,94,0.07)' : 'rgba(16,185,129,0.07)',
                      borderRadius: 10, padding: '0.75rem', textAlign: 'center',
                      border: `1px solid ${lowStock > 0 ? 'rgba(244,63,94,0.15)' : 'rgba(16,185,129,0.12)'}`,
                    }}>
                      <div style={{ fontSize: '1.3rem', fontWeight: 700, color: lowStock > 0 ? '#F43F5E' : '#10B981' }}>{lowStock}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.15rem' }}>Low Stock</div>
                    </div>
                    <div style={{
                      flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 10,
                      padding: '0.75rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)',
                    }}>
                      <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#8B5CF6' }}>
                        {companyProducts.reduce((s, p) => s + (p.stock_level || 0), 0).toLocaleString()}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.15rem' }}>Total Units</div>
                    </div>
                  </div>

                  {/* Footer CTA */}
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.82rem' }}>
                      <PackageOpen size={14} />
                      <span>View Product Master</span>
                    </div>
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      width: 32, height: 32, borderRadius: 8,
                      background: 'linear-gradient(135deg,rgba(59,130,246,0.2),rgba(139,92,246,0.2))',
                      border: '1px solid rgba(59,130,246,0.25)',
                    }}>
                      <ArrowRight size={15} color="#3B82F6" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add Company Modal ── */}
      {showModal && (
        <div
          onClick={closeModal}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'modalFadeIn 0.2s ease-out',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 480,
              background: 'hsl(222 47% 9%)',
              border: '1px solid rgba(255,255,255,0.09)',
              borderRadius: 20, overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
              animation: 'modalSlideUp 0.25s ease-out',
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '1.5rem 1.75rem',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Building2 size={18} color="#fff" />
                </div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>{editingCompany ? 'Edit Company' : 'Add New Company'}</h2>
              </div>
              <button onClick={closeModal} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#94a3b8', cursor: 'pointer', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.15)'; e.currentTarget.style.color = '#F43F5E'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#94a3b8'; }}
              ><X size={16} /></button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.75rem' }}>
              {/* Company Name */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#94a3b8' }}>Company Name *</label>
                <input
                  type="text"
                  placeholder="e.g. PRAN, Square, Akij…"
                  value={newCompany.name}
                  onChange={e => setNewCompany(p => ({ ...p, name: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && handleAddCompany()}
                  style={{
                    width: '100%', height: 46, padding: '0 1rem', borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)',
                    color: '#fff', fontSize: '0.95rem', outline: 'none', transition: 'border-color 0.2s',
                  }}
                  onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                  autoFocus
                />
              </div>

              {/* Logo Upload */}
              <div style={{ marginBottom: '1.75rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#94a3b8' }}>Company Logo <span style={{ fontWeight: 400, color: '#475569' }}>(optional)</span></label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: 14, flexShrink: 0, overflow: 'hidden',
                    background: newCompany.name ? getGradient(newCompany.name) : 'rgba(255,255,255,0.05)',
                    border: '1px dashed rgba(255,255,255,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {newCompany.imagePreview
                      ? <img src={newCompany.imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : newCompany.name
                        ? <span style={{ color: '#fff', fontWeight: 700, fontSize: '1.2rem' }}>{getInitials(newCompany.name)}</span>
                        : <ImageIcon size={22} color="#475569" />}
                  </div>
                  <div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        padding: '0.5rem 1rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.05)', color: '#fff', fontSize: '0.85rem',
                        cursor: 'pointer', transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.15)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                    >Choose Image</button>
                    <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImageUpload} />
                    <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.4rem' }}>PNG, JPG — max 2 MB</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={closeModal}
                  style={{
                    flex: 1, height: 44, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)',
                    background: 'rgba(255,255,255,0.04)', color: '#94a3b8', fontSize: '0.9rem',
                    cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                >Cancel</button>
                <button
                  onClick={handleAddCompany}
                  disabled={isProcessing || saved}
                  style={{
                    flex: 2, height: 44, borderRadius: 10, border: 'none',
                    background: saved ? 'linear-gradient(135deg,#10B981,#059669)' : 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
                    color: '#fff', fontSize: '0.9rem', fontWeight: 700,
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                    opacity: isProcessing ? 0.7 : 1,
                    boxShadow: '0 4px 16px rgba(59,130,246,0.3)',
                    transition: 'all 0.2s',
                  }}
                >
                  {saved
                    ? <><CheckCircle2 size={17} /> {editingCompany ? 'Updated!' : 'Saved!'}</>
                    : isProcessing ? 'Saving…' : <><Plus size={17} /> {editingCompany ? 'Save Changes' : 'Save Company'}</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
