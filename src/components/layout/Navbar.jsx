import React from 'react';
import { Menu, Sparkles } from 'lucide-react';

export default function Navbar({ onToggleSidebar }) {
  return (
    <header
      className="top-navbar no-print"
      style={{
        height: 'var(--navbar-height)',
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 28px',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        boxShadow: 'var(--shadow-sm)'
      }}
    >
      {/* Left: Mobile Toggle & Brand Tagline */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          className="btn-icon mobile-menu-btn"
          onClick={onToggleSidebar}
          style={{ display: 'none' }}
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--gold-600)', letterSpacing: '0.5px' }}>
            SR CARS
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>•</span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Luxury Automotive Care & Performance Center
          </span>
        </div>
      </div>

      {/* Right: Status Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#059669',
            backgroundColor: '#ecfdf5',
            padding: '4px 10px',
            borderRadius: '999px',
            border: '1px solid #a7f3d0'
          }}
        >
          <Sparkles size={13} color="#059669" />
          <span>System Online</span>
        </div>
      </div>
    </header>
  );
}
