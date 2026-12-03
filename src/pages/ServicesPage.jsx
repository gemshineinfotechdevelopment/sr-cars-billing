import React, { useState } from 'react';
import { useBilling } from '../context/useBilling';
import { 
  Wrench, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Layers
} from 'lucide-react';

export default function ServicesPage() {
  const { 
    services, 
    addService, 
    updateService, 
    deleteService, 
    toggleServiceStatus, 
    formatCurrency 
  } = useBilling();

  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const initialForm = {
    id: '',
    name: '',
    price: '',
    status: 'Active'
  };

  const [formData, setFormData] = useState(initialForm);

  const openAddModal = () => {
    const maxNum = services.reduce((max, item) => {
      const digits = String(item.id || '').replace(/\D/g, '');
      const num = digits ? Number(digits) : 0;
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);
    setEditingService(null);
    setFormData({
      id: String(maxNum + 1).padStart(3, '0'),
      name: '',
      price: '',
      status: 'Active'
    });
    setIsModalOpen(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setFormData({
      id: service.id,
      name: service.name,
      price: service.price || '',
      status: service.status || 'Active'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.price) {
      alert('Please fill in Service Name and Price.');
      return;
    }

    if (editingService) {
      updateService(editingService.id, formData);
    } else {
      addService(formData);
    }
    setIsModalOpen(false);
  };

  // Filtered Services
  const filteredServices = services.filter((srv) => {
    const q = searchQuery.toLowerCase();
    return (
      srv.name.toLowerCase().includes(q) ||
      srv.id.toLowerCase().includes(q)
    );
  });

  const activeCount = services.filter((s) => s.status === 'Active').length;
  const inactiveCount = services.length - activeCount;

  return (
    <div className="page-container">
      {/* Header Banner */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          marginBottom: '26px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '1.2px',
                textTransform: 'uppercase',
                color: 'var(--gold-600)',
                background: 'rgba(37, 99, 235, 0.12)',
                padding: '2px 8px',
                borderRadius: '999px'
              }}
            >
              Labor & Service Catalog
            </span>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.75rem',
              fontWeight: 900,
              color: 'var(--text-primary)'
            }}
          >
            Automotive Service Management
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
            Configure workshop labor rates and active service menus.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="btn-primary"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 22px',
            fontSize: '0.86rem',
            fontWeight: 700,
            borderRadius: 'var(--radius-full)',
            background: 'var(--gold-shimmer)',
            color: '#ffffff',
            border: 'none',
            boxShadow: 'var(--shadow-gold)',
            cursor: 'pointer'
          }}
        >
          <Plus size={18} />
          <span>Add New Service</span>
        </button>
      </div>

      {/* Summary KPI Pills */}
      <div style={{ display: 'flex', gap: '14px', marginBottom: '22px', flexWrap: 'wrap' }}>
        <div style={{ padding: '8px 16px', borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem' }}>
          <Layers size={16} color="var(--gold-500)" />
          <span style={{ color: 'var(--text-muted)' }}>Total Services:</span>
          <strong>{services.length}</strong>
        </div>

        <div style={{ padding: '8px 16px', borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem' }}>
          <CheckCircle2 size={16} color="#059669" />
          <span style={{ color: 'var(--text-muted)' }}>Active Menu:</span>
          <strong style={{ color: '#059669' }}>{activeCount}</strong>
        </div>

        {inactiveCount > 0 && (
          <div style={{ padding: '8px 16px', borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid #fee2e2', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem' }}>
            <XCircle size={16} color="#dc2626" />
            <span style={{ color: 'var(--text-muted)' }}>Inactive / Seasonal:</span>
            <strong style={{ color: '#dc2626' }}>{inactiveCount}</strong>
          </div>
        )}
      </div>

      {/* Inline Add / Edit Service Form (NO POPUP) */}
      {isModalOpen && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid var(--border-gold)',
            boxShadow: 'var(--shadow-md)',
            padding: '24px 28px',
            marginBottom: '26px'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '18px',
              borderBottom: '1.5px solid var(--border-gold)',
              paddingBottom: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Wrench size={20} color="var(--gold-500)" />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {editingService ? 'Edit Service Details' : 'Add New Automotive Service'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn-outline"
              style={{ padding: '6px 14px', fontSize: '0.8rem' }}
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>
                  Service ID
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  placeholder="001"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>
                  Service Name *
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Engine Oil Change"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>
                  Price (₹) *
                </label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="1800"
                  min="0"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>
                  Status
                </label>
                <select
                  className="form-input"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '22px' }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn-outline"
                style={{ padding: '8px 20px', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                style={{
                  padding: '8px 24px',
                  fontSize: '0.85rem',
                  background: 'var(--gold-shimmer)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {editingService ? 'Save Service' : 'Add Service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '16px 20px',
          marginBottom: '22px',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div style={{ position: 'relative', width: '100%' }}>
          <Search
            size={16}
            color="var(--gold-500)"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Search by service name or service ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              paddingLeft: '38px',
              height: '38px',
              fontSize: '0.85rem',
              borderRadius: 'var(--radius-md)',
              background: '#ffffff',
              borderColor: 'var(--border-subtle)',
              width: '100%'
            }}
          />
        </div>
      </div>

      {/* Services Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr
                style={{
                  backgroundColor: '#f8fafc',
                  borderBottom: '1.5px solid var(--border-subtle)',
                  color: 'var(--text-muted)',
                  fontSize: '0.74rem',
                  textTransform: 'uppercase'
                }}
              >
                <th style={{ padding: '12px 16px' }}>Service ID</th>
                <th style={{ padding: '12px 16px' }}>Service Name</th>
                <th style={{ padding: '12px 16px' }}>Price</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No services found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredServices.map((srv) => {
                  const rate = Number(srv.price) || 0;

                  return (
                    <tr
                      key={srv.id}
                      style={{
                        borderBottom: '1px solid #e2e8f0',
                        opacity: srv.status === 'Inactive' ? 0.65 : 1,
                        transition: 'background-color 0.15s'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      {/* Service ID */}
                      <td style={{ padding: '14px 16px', fontWeight: 800, color: 'var(--gold-600)', whiteSpace: 'nowrap' }}>
                        {srv.id}
                      </td>

                      {/* Name */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                          {srv.name}
                        </div>
                      </td>

                      {/* Price */}
                      <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                          {formatCurrency(rate)}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 16px' }}>
                        <button
                          onClick={() => toggleServiceStatus(srv.id)}
                          title="Click to toggle Active/Inactive"
                          style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: srv.status === 'Active' ? '#d1fae5' : '#e5e7eb',
                            color: srv.status === 'Active' ? '#065f46' : '#4b5563',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          {srv.status === 'Active' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          <span>{srv.status}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            onClick={() => openEditModal(srv)}
                            title="Edit Service"
                            style={{
                              padding: '6px',
                              borderRadius: '6px',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: '#ffffff',
                              color: 'var(--text-secondary)',
                              cursor: 'pointer'
                            }}
                          >
                            <Edit3 size={15} />
                          </button>

                          <button
                            onClick={() => {
                              if (window.confirm(`Delete service "${srv.name}"?`)) {
                                deleteService(srv.id);
                              }
                            }}
                            title="Delete Service"
                            style={{
                              padding: '6px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fff5f5',
                              color: '#dc2626',
                              cursor: 'pointer'
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
