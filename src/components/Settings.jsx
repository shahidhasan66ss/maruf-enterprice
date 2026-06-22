import React, { useState, useEffect } from 'react';
import { UserPlus, Trash2, Shield, User as UserIcon, LogOut, Settings as SettingsIcon, Edit2 } from 'lucide-react';
import { api } from '../utils/api';

export default function Settings({ onLogout }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  
  const [editingUser, setEditingUser] = useState(null);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const currentUserData = localStorage.getItem('maruf_auth_user');
  const currentUser = currentUserData ? JSON.parse(currentUserData) : null;
  const isAdmin = currentUser && (currentUser.username.toLowerCase() === 'admin' || Number(currentUser.id) === 1);

  const fetchUsers = async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const res = await api.getUsers();
      if (res && res.data) {
        setUsers(res.data);
      }
    } catch (err) {
      setError('Failed to fetch users: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    setAddLoading(true);
    try {
      await api.createUser({ username: newUsername, password: newPassword });
      setNewUsername('');
      setNewPassword('');
      setShowAddForm(false);
      await fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to create user');
    } finally {
      setAddLoading(false);
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    setError('');
    setEditLoading(true);
    try {
      await api.updateUser({ 
        id: editingUser.id, 
        username: editUsername, 
        password: editPassword 
      });
      
      // If admin changed their own password or username, force logout to re-auth
      if (String(editingUser.id) === String(currentUser?.id) && (editPassword !== '' || editUsername !== currentUser.username)) {
        alert("Your credentials have changed. You will now be logged out.");
        onLogout();
        return;
      }
      
      setEditingUser(null);
      await fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to update user');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteUser = async (id, username) => {
    if (username.toLowerCase() === 'admin' || id === 1) {
      alert("You cannot delete the primary admin account.");
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete the user "${username}"?`)) {
      try {
        await api.deleteUser(id);
        await fetchUsers();
      } catch (err) {
        alert(err.message || 'Failed to delete user');
      }
    }
  };

  return (
    <div className="view-container">
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <h2 className="view-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <SettingsIcon size={24} />
          Settings
        </h2>
        
        <button 
          onClick={() => setShowLogoutModal(true)}
          style={{
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            cursor: 'pointer',
            fontWeight: '600',
            boxShadow: '0 4px 6px -1px rgba(239, 68, 68, 0.3)',
            transition: 'transform 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>

      <div className="settings-profile-card">
        {/* Decorative background glow */}
        <div className={`settings-profile-glow ${isAdmin ? 'admin' : 'staff'}`} />
        
        <div className={`settings-profile-avatar ${isAdmin ? 'admin' : 'staff'}`} style={{ zIndex: 1 }}>
          <UserIcon size={32} color="white" />
        </div>
        <div style={{ zIndex: 1 }}>
          <h3 style={{ margin: '0 0 0.25rem 0', color: 'white', fontSize: '1.5rem', fontWeight: '700' }}>{currentUser?.username || 'User'}</h3>
          <p style={{ margin: 0, color: isAdmin ? '#93c5fd' : '#94a3b8', fontSize: '1rem', fontWeight: '500' }}>
            {isAdmin ? 'Administrator' : 'Staff Member'}
          </p>
        </div>
      </div>

      {isAdmin && (
        <div style={{ marginTop: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ color: 'white', margin: 0 }}>Access Management</h3>
            <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
              <UserPlus size={18} />
              {showAddForm ? 'Cancel' : 'Add New User'}
            </button>
          </div>

          {error && (
            <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#f87171', padding: '1rem', borderRadius: '10px', marginBottom: '1.5rem', border: '1px solid rgba(239,68,68,0.2)' }}>
              {error}
            </div>
          )}

          {showAddForm && (
            <div className="settings-access-form">
              <h4 style={{ marginTop: 0, marginBottom: '1.5rem', fontSize: '1.1rem', color: 'white', fontWeight: '600' }}>Create New Account</h4>
              <form onSubmit={handleAddUser} style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 200px' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem', fontWeight: '500' }}>Username</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    value={newUsername} 
                    onChange={e => setNewUsername(e.target.value)} 
                    required 
                    style={{ width: '100%', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
                  />
                </div>
                <div style={{ flex: '1 1 200px' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem', fontWeight: '500' }}>Password</label>
                  <input 
                    type="password" 
                    className="input-field" 
                    value={newPassword} 
                    onChange={e => setNewPassword(e.target.value)} 
                    required 
                    style={{ width: '100%', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
                    minLength={6}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={addLoading} style={{ padding: '0.8rem 1.5rem', height: '42px' }}>
                  {addLoading ? 'Creating...' : 'Create User'}
                </button>
              </form>
            </div>
          )}

          {loading ? (
            <div style={{ color: '#94a3b8' }}>Loading users...</div>
          ) : (
            <div className="settings-user-grid">
              {users.map(user => {
                const isPrimaryAdmin = user.username.toLowerCase() === 'admin' || user.id === 1;
                
                return (
                  <div key={user.id} className="settings-user-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div className={`settings-user-avatar ${isPrimaryAdmin ? 'admin' : 'staff'}`}>
                        {isPrimaryAdmin ? <Shield size={20} color="white" /> : <UserIcon size={20} color="white" />}
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'white' }}>{user.username}</h4>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                          Created: {new Date(user.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingUser(user);
                          setEditUsername(user.username);
                          setEditPassword('');
                        }}
                        style={{
                          background: 'rgba(59, 130, 246, 0.1)',
                          border: 'none',
                          color: '#3b82f6',
                          width: '35px',
                          height: '35px',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = '#3b82f6';
                          e.currentTarget.style.color = 'white';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)';
                          e.currentTarget.style.color = '#3b82f6';
                        }}
                        title="Edit user"
                      >
                        <Edit2 size={16} />
                      </button>

                      {!isPrimaryAdmin && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteUser(user.id, user.username);
                          }}
                          style={{
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: 'none',
                            color: '#f87171',
                            width: '35px',
                            height: '35px',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = '#ef4444';
                            e.currentTarget.style.color = 'white';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                            e.currentTarget.style.color = '#f87171';
                          }}
                          title="Delete user"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{
            background: 'rgba(30, 41, 59, 0.95)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '20px',
            padding: '2.5rem',
            width: '90%', maxWidth: '400px',
            textAlign: 'center',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            animation: 'slideUp 0.3s ease-out'
          }}>
            <div style={{
              width: '60px', height: '60px', borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem auto'
            }}>
              <LogOut size={30} color="#ef4444" />
            </div>
            <h3 style={{ color: 'white', margin: '0 0 1rem 0', fontSize: '1.3rem' }}>Sign Out?</h3>
            <p style={{ color: '#94a3b8', margin: '0 0 2rem 0', lineHeight: '1.5' }}>
              Are you sure you want to sign out of your account?
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => setShowLogoutModal(false)}
                style={{
                  flex: 1, padding: '0.8rem', borderRadius: '12px', border: 'none',
                  background: 'rgba(255,255,255,0.05)', color: 'white', cursor: 'pointer',
                  fontWeight: '600', transition: 'background 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              >
                Cancel
              </button>
              <button
                onClick={onLogout}
                style={{
                  flex: 1, padding: '0.8rem', borderRadius: '12px', border: 'none',
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: 'white', cursor: 'pointer', fontWeight: '600',
                  boxShadow: '0 4px 10px rgba(239, 68, 68, 0.3)'
                }}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit User Modal */}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ background: 'rgba(30, 41, 59, 0.95)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <h3 style={{ marginTop: 0, color: 'white' }}>Edit Credentials: {editingUser.username}</h3>
            <form onSubmit={handleEditUser} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label" style={{ color: '#94a3b8' }}>Username</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={editUsername} 
                  onChange={e => setEditUsername(e.target.value)} 
                  required 
                  style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ color: '#94a3b8' }}>New Password (leave blank to keep current)</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={editPassword} 
                  onChange={e => setEditPassword(e.target.value)} 
                  minLength={6}
                  style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
                  placeholder="********"
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={editLoading}>
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
