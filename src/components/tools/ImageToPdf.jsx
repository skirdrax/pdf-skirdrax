import React, { useState } from 'react';
import Dropzone from '../Dropzone';
import { convertImagesToPdf } from '../../utils/imageToPdfConverter';
import { saveAs } from 'file-saver';
import { Trash2, MoveUp, MoveDown, Download, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ImageToPdf() {
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('auto');
  const [margin, setMargin] = useState(10);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [convertedBlob, setConvertedBlob] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFilesSelected = (newFiles) => {
    const validFiles = newFiles.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setErrorMsg('Harap pilih file gambar yang valid (JPG, PNG, WebP).');
      return;
    }
    setErrorMsg('');
    setConvertedBlob(null);

    const updatedFiles = [...files, ...validFiles];
    setFiles(updatedFiles);

    // Create thumbnail object URLs
    const newPreviews = validFiles.map((file) => URL.createObjectURL(file));
    setPreviews([...previews, ...newPreviews]);
  };

  const removeFile = (index) => {
    URL.revokeObjectURL(previews[index]);
    setFiles(files.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
    setConvertedBlob(null);
  };

  const moveFile = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= files.length) return;

    const newFiles = [...files];
    const newPreviews = [...previews];

    const tempFile = newFiles[index];
    newFiles[index] = newFiles[targetIndex];
    newFiles[targetIndex] = tempFile;

    const tempPrev = newPreviews[index];
    newPreviews[index] = newPreviews[targetIndex];
    newPreviews[targetIndex] = tempPrev;

    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setIsConverting(true);
    setErrorMsg('');
    setProgress(0);

    try {
      const blob = await convertImagesToPdf(
        files,
        { pageSize, orientation, margin: Number(margin) },
        (percent, text) => {
          setProgress(percent);
          setStatusText(text);
        }
      );
      setConvertedBlob(blob);
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengonversi gambar.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownload = () => {
    if (!convertedBlob) return;
    const defaultName = files.length === 1 
      ? `${files[0].name.replace(/\.[^/.]+$/, '')}.pdf`
      : `skirdrax_images_merged.pdf`;
    saveAs(convertedBlob, defaultName);
  };

  const resetAll = () => {
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles([]);
    setPreviews([]);
    setConvertedBlob(null);
    setProgress(0);
    setStatusText('');
    setErrorMsg('');
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>
          Konversi Gambar ke PDF
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Gabungkan foto JPG, PNG, atau WebP menjadi 1 dokumen PDF rapi dengan tata letak yang dapat disesuaikan.
        </p>
      </div>

      {files.length === 0 ? (
        <Dropzone
          onFilesSelected={handleFilesSelected}
          accept="image/jpeg,image/png,image/webp,image/jpg"
          multiple={true}
          title="Tarik & Letakkan Gambar di Sini"
          subtitle="Mendukung JPG, PNG, WebP (Bisa pilih banyak gambar sekaligus)"
        />
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              {files.length} Gambar Terpilih
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="neo-btn neo-btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => document.getElementById('add-more-img-input')?.click()}>
                + Tambah Gambar
              </button>
              <input
                id="add-more-img-input"
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files) handleFilesSelected(Array.from(e.target.files));
                }}
              />
              <button className="neo-btn neo-btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={resetAll}>
                <Trash2 size={14} /> Hapus Semua
              </button>
            </div>
          </div>

          {/* Image Previews Grid */}
          <div className="files-grid">
            {files.map((file, idx) => (
              <div key={idx} className="file-card-preview">
                <button className="remove-btn" onClick={() => removeFile(idx)} title="Hapus gambar">
                  <Trash2 size={12} />
                </button>
                <img src={previews[idx]} alt={file.name} className="file-card-thumb" />
                <div className="file-card-info">
                  <div className="file-card-name" title={file.name}>
                    {idx + 1}. {file.name}
                  </div>
                  <div className="file-card-size">
                    {(file.size / 1024).toFixed(1)} KB
                  </div>
                </div>
                {/* Reorder buttons */}
                <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.5rem' }}>
                  <button
                    disabled={idx === 0}
                    onClick={() => moveFile(idx, -1)}
                    style={{ padding: '2px 6px', fontSize: '10px', cursor: idx === 0 ? 'not-allowed' : 'pointer' }}
                    className="neo-btn neo-btn-secondary"
                  >
                    <MoveUp size={12} />
                  </button>
                  <button
                    disabled={idx === files.length - 1}
                    onClick={() => moveFile(idx, 1)}
                    style={{ padding: '2px 6px', fontSize: '10px', cursor: idx === files.length - 1 ? 'not-allowed' : 'pointer' }}
                    className="neo-btn neo-btn-secondary"
                  >
                    <MoveDown size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Options Panel */}
          <div className="settings-panel">
            <div className="setting-group">
              <label className="setting-label">Ukuran Kertas</label>
              <select className="setting-select" value={pageSize} onChange={(e) => setPageSize(e.target.value)}>
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">Letter (8.5 × 11 in)</option>
                <option value="legal">Legal</option>
              </select>
            </div>

            <div className="setting-group">
              <label className="setting-label">Orientasi</label>
              <select className="setting-select" value={orientation} onChange={(e) => setOrientation(e.target.value)}>
                <option value="auto">Auto (Sesuai Gambar)</option>
                <option value="portrait">Portrait (Tegak)</option>
                <option value="landscape">Landscape (Mendatar)</option>
              </select>
            </div>

            <div className="setting-group">
              <label className="setting-label">Margin (mm)</label>
              <select className="setting-select" value={margin} onChange={(e) => setMargin(e.target.value)}>
                <option value="0">Tanpa Margin (Full)</option>
                <option value="5">Kecil (5 mm)</option>
                <option value="10">Standar (10 mm)</option>
                <option value="20">Besar (20 mm)</option>
              </select>
            </div>
          </div>

          {/* Progress / Status */}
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

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            {!convertedBlob ? (
              <button className="neo-btn" style={{ flex: 1 }} onClick={handleConvert} disabled={isConverting}>
                {isConverting ? <RefreshCw className="spin-icon" size={18} /> : null}
                {isConverting ? 'Sedang Mengonversi...' : 'Konversi ke PDF Sekarang'}
              </button>
            ) : (
              <button className="neo-btn" style={{ flex: 1, background: '#3b82f6' }} onClick={handleDownload}>
                <Download size={18} /> Download Berkas PDF
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
