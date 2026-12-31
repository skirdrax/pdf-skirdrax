import React from 'react';
import { FileText, Sun, Moon, ShieldCheck, Zap } from 'lucide-react';

export default function Navbar({ theme, onToggleTheme }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="logo-container" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div className="logo-badge">
            <FileText size={22} strokeWidth={2.5} />
          </div>
          <div>
            <span style={{ color: 'var(--brand-primary)' }}>SKIRDRAX</span>
            <span style={{ marginLeft: '4px', color: 'var(--text-main)' }}>PDF</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="neo-badge" style={{ display: 'none', sm: 'inline-flex' }}>
            <ShieldCheck size={14} /> 100% Client-Side
          </div>

          <button
            className="neo-btn neo-btn-secondary"
            onClick={onToggleTheme}
            style={{ padding: '0.5rem 0.8rem', fontSize: '0.85rem' }}
            title="Toggle Dark / Light Mode"
          >
            {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} />}
            <span style={{ display: 'none', md: 'inline' }}>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
