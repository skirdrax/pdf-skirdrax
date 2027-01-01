import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import ImageToPdf from './components/tools/ImageToPdf';
import WordToPdf from './components/tools/WordToPdf';
import PdfToWord from './components/tools/PdfToWord';
import PdfToImage from './components/tools/PdfToImage';
import MergePdf from './components/tools/MergePdf';
import { 
  Image as ImageIcon, 
  FileText, 
  FileCode, 
  FileSpreadsheet, 
  Layers, 
  Lock, 
  Zap, 
  ShieldCheck, 
  Sparkles,
  ArrowRight,
  HardDrive
} from 'lucide-react';

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('skirdrax_theme') || 'light';
  });

  const [activeTab, setActiveTab] = useState('image-to-pdf');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('skirdrax_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const tools = [
    { id: 'image-to-pdf', label: 'Gambar ke PDF', icon: ImageIcon, badge: 'Populer' },
    { id: 'word-to-pdf', label: 'Word ke PDF', icon: FileText, badge: '.docx' },
    { id: 'pdf-to-word', label: 'PDF ke Word', icon: FileCode, badge: 'Ekstrak' },
    { id: 'pdf-to-image', label: 'PDF ke Gambar', icon: ImageIcon, badge: 'PNG/JPG' },
    { id: 'merge-pdf', label: 'Gabung PDF', icon: Layers, badge: 'Multi' }
  ];

  return (
    <div className="app-wrapper">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />

      <main className="main-content">
        {/* Hero Section */}
        <section className="hero-section">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }} className="neo-badge">
            <Sparkles size={14} /> Neo-Brutalist Fast Document Studio
          </div>
          <h1 className="hero-title">
            Konversi Dokumen & Gambar <br />
            <span className="hero-highlight">100% Privat & Tanpa Server</span>
          </h1>
          <p className="hero-subtitle">
            Ubah Word ke PDF, PDF ke Word, atau gabungkan ratusan gambar menjadi PDF dalam hitungan detik langsung di browser Anda.
          </p>
        </section>

        {/* Tool Navigation Tabs */}
        <div className="tools-nav">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const isActive = activeTab === tool.id;
            return (
              <button
                key={tool.id}
                className={`tool-tab-btn ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(tool.id)}
              >
                <Icon size={18} strokeWidth={2.5} />
                <span>{tool.label}</span>
                {tool.badge && (
                  <span
                    style={{
                      fontSize: '0.65rem',
                      padding: '2px 6px',
                      background: isActive ? '#0f172a' : 'var(--brand-light)',
                      color: isActive ? '#ffffff' : 'var(--brand-dark)',
                      borderRadius: '4px',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    {tool.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Tool Workspace */}
        <div className="tool-workspace">
          {activeTab === 'image-to-pdf' && <ImageToPdf />}
          {activeTab === 'word-to-pdf' && <WordToPdf />}
          {activeTab === 'pdf-to-word' && <PdfToWord />}
          {activeTab === 'pdf-to-image' && <PdfToImage />}
          {activeTab === 'merge-pdf' && <MergePdf />}
        </div>

        {/* Neo-Brutalist Highlights / Advantages */}
        <section className="features-grid">
          <div className="feature-card">
            <div className="feature-icon-wrapper">
              <Lock size={22} strokeWidth={2.5} />
            </div>
            <h3>100% Aman & Privat</h3>
            <p>
              Semua proses konversi berjalan langsung di komputer Anda (Client-Side). File tidak pernah diunggah ke server internet manapun.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-wrapper">
              <Zap size={22} strokeWidth={2.5} />
            </div>
            <h3>Super Cepat Tanpa Batas</h3>
            <p>
              Tidak perlu antre upload atau download. Konversi instan tanpa batasan kuota harian maupun ukuran berkas.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-wrapper">
              <HardDrive size={22} strokeWidth={2.5} />
            </div>
            <h3>Hemat Kuota Data</h3>
            <p>
              Karena tidak ada transmisi file berat ke cloud, Anda dapat menghemat kuota internet secara maksimal.
            </p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
            SKIRDRAX <span style={{ color: 'var(--brand-primary)' }}>PDF CONVERTER</span>
          </div>
          <p style={{ fontSize: '0.85rem' }}>
            Dibuat dengan gaya Neo-Brutalism & Emerald Theme. 100% Open & Client-side Document Suite.
          </p>
        </div>
      </footer>
    </div>
  );
}
