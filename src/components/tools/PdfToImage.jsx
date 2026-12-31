import React, { useState } from 'react';
import Dropzone from '../Dropzone';
import { convertPdfToImages } from '../../utils/pdfHelpers';
import { saveAs } from 'file-saver';
import { Image as ImageIcon, Download, RefreshCw, AlertCircle, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function PdfToImage() {
  const [file, setFile] = useState(null);
  const [format, setFormat] = useState('image/png');
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [extractedImages, setExtractedImages] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileSelected = (files) => {
    const selected = files[0];
    if (!selected) return;

    if (!selected.name.endsWith('.pdf') && selected.type !== 'application/pdf') {
      setErrorMsg('Harap pilih file PDF yang valid.');
      return;
    }

    setFile(selected);
    setErrorMsg('');
    setExtractedImages([]);
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsConverting(true);
    setErrorMsg('');
    setProgress(0);

    try {
      const images = await convertPdfToImages(file, format, (percent, text) => {
        setProgress(percent);
        setStatusText(text);
      });

      setExtractedImages(images);
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal mengekstrak halaman PDF menjadi gambar.');
    } finally {
      setIsConverting(false);
    }
  };

  const downloadSingle = (img) => {
    saveAs(img.dataUrl, img.fileName);
  };

  const downloadAll = () => {
    extractedImages.forEach((img, i) => {
      setTimeout(() => {
        saveAs(img.dataUrl, img.fileName);
      }, i * 300);
    });
  };

  const resetAll = () => {
    setFile(null);
    setExtractedImages([]);
    setProgress(0);
    setStatusText('');
    setErrorMsg('');
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>
          Konversi PDF ke Gambar (PNG / JPG)
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Ubah setiap halaman berkas PDF Anda menjadi gambar resolusi tinggi dengan jernih dan tajam.
        </p>
      </div>

      {!file ? (
        <Dropzone
          onFilesSelected={handleFileSelected}
          accept="application/pdf,.pdf"
          multiple={false}
          title="Tarik & Letakkan File PDF di Sini"
          subtitle="Mendukung semua berkas PDF"
        />
      ) : (
        <div>
          {/* File summary */}
          <div className="neo-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 48, height: 48, background: 'var(--brand-primary)', color: '#0f172a', borderRadius: '8px', border: '2px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ImageIcon size={28} />
              </div>
              <div>
                <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>{file.name}</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
            </div>
            <button className="neo-btn neo-btn-danger" style={{ padding: '0.5rem 0.85rem' }} onClick={resetAll} title="Ganti File">
              <Trash2 size={16} /> Ganti File
            </button>
          </div>

          {/* Settings */}
          {extractedImages.length === 0 && (
            <div className="settings-panel">
              <div className="setting-group">
                <label className="setting-label">Format Gambar Output</label>
                <select className="setting-select" value={format} onChange={(e) => setFormat(e.target.value)}>
                  <option value="image/png">PNG (Kualitas Tinggi / Tajam)</option>
                  <option value="image/jpeg">JPG (Ukuran Lebih Ringan)</option>
                </select>
              </div>
            </div>
          )}

          {/* Progress */}
          {isConverting && (
            <div className="progress-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>{statusText}</span>
                <span>{progress}%</span>
              </div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {errorMsg && (
            <div style={{ padding: '0.75rem 1rem', background: '#fee2e2', border: '2px solid #ef4444', borderRadius: '8px', color: '#991b1b', margin: '1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} /> {errorMsg}
            </div>
          )}

          {/* Action button */}
          {extractedImages.length === 0 ? (
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button className="neo-btn" style={{ flex: 1 }} onClick={handleConvert} disabled={isConverting}>
                {isConverting ? <RefreshCw className="spin-icon" size={18} /> : null}
                {isConverting ? 'Sedang Merender Gambar...' : 'Konversi Halaman PDF ke Gambar'}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1.5rem 0 1rem' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem' }}>
                  {extractedImages.length} Halaman Berhasil Dikonversi
                </h3>
                <button className="neo-btn" style={{ background: 'var(--brand-primary)', padding: '0.5rem 1rem' }} onClick={downloadAll}>
                  <Download size={16} /> Download Semua Gambar
                </button>
              </div>

              <div className="files-grid">
                {extractedImages.map((img) => (
                  <div key={img.pageNumber} className="file-card-preview">
                    <img src={img.dataUrl} alt={`Halaman ${img.pageNumber}`} className="file-card-thumb" style={{ height: '160px', objectFit: 'contain' }} />
                    <div className="file-card-info">
                      <div className="file-card-name">Halaman {img.pageNumber}</div>
                    </div>
                    <button className="neo-btn neo-btn-secondary" style={{ width: '100%', marginTop: '0.5rem', padding: '0.35rem', fontSize: '0.75rem' }} onClick={() => downloadSingle(img)}>
                      <Download size={14} /> Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
