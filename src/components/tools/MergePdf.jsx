import React, { useState } from 'react';
import Dropzone from '../Dropzone';
import { mergePdfFiles } from '../../utils/pdfHelpers';
import { saveAs } from 'file-saver';
import { Layers, Download, RefreshCw, AlertCircle, Trash2, MoveUp, MoveDown } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function MergePdf() {
  const [files, setFiles] = useState([]);
  const [isMerging, setIsMerging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [mergedBlob, setMergedBlob] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFilesSelected = (newFiles) => {
    const valid = newFiles.filter((f) => f.name.endsWith('.pdf') || f.type === 'application/pdf');
    if (valid.length === 0) {
      setErrorMsg('Harap pilih berkas dokumen PDF yang valid.');
      return;
    }

    setErrorMsg('');
    setMergedBlob(null);
    setFiles([...files, ...valid]);
  };

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
    setMergedBlob(null);
  };

  const moveFile = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    const copy = [...files];
    const item = copy[index];
    copy[index] = copy[target];
    copy[target] = item;
    setFiles(copy);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setErrorMsg('Harap tambahkan minimal 2 file PDF untuk digabungkan.');
      return;
    }

    setIsMerging(true);
    setErrorMsg('');
    setProgress(0);

    try {
      const blob = await mergePdfFiles(files, (percent, text) => {
        setProgress(percent);
        setStatusText(text);
      });

      setMergedBlob(blob);
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal menggabungkan file PDF.');
    } finally {
      setIsMerging(false);
    }
  };

  const handleDownload = () => {
    if (!mergedBlob) return;
    saveAs(mergedBlob, 'skirdrax_merged_document.pdf');
  };

  const resetAll = () => {
    setFiles([]);
    setMergedBlob(null);
    setProgress(0);
    setStatusText('');
    setErrorMsg('');
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>
          Gabungkan Dokumen PDF (Merge PDF)
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Kombinasikan beberapa berkas PDF menjadi satu dokumen utuh dengan urutan yang fleksibel.
        </p>
      </div>

      {files.length === 0 ? (
        <Dropzone
          onFilesSelected={handleFilesSelected}
          accept="application/pdf,.pdf"
          multiple={true}
          title="Tarik & Letakkan File PDF di Sini"
          subtitle="Pilih 2 atau lebih file PDF untuk digabung"
        />
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              {files.length} File PDF Terpilih
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="neo-btn neo-btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => document.getElementById('add-more-pdf-input')?.click()}>
                + Tambah PDF Lagi
              </button>
              <input
                id="add-more-pdf-input"
                type="file"
                accept="application/pdf,.pdf"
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

          {/* List of PDFs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', margin: '1.5rem 0' }}>
            {files.map((file, idx) => (
              <div key={idx} className="neo-box" style={{ padding: '0.85rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                  <div className="neo-badge">{idx + 1}</div>
                  <Layers size={20} color="var(--brand-primary)" />
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{file.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{(file.size / (1024 * 1024)).toFixed(2)} MB</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <button
                    disabled={idx === 0}
                    onClick={() => moveFile(idx, -1)}
                    style={{ padding: '4px 8px' }}
                    className="neo-btn neo-btn-secondary"
                    title="Pindah ke Atas"
                  >
                    <MoveUp size={14} />
                  </button>
                  <button
                    disabled={idx === files.length - 1}
                    onClick={() => moveFile(idx, 1)}
                    style={{ padding: '4px 8px' }}
                    className="neo-btn neo-btn-secondary"
                    title="Pindah ke Bawah"
                  >
                    <MoveDown size={14} />
                  </button>
                  <button
                    onClick={() => removeFile(idx)}
                    style={{ padding: '4px 8px' }}
                    className="neo-btn neo-btn-danger"
                    title="Hapus"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Progress */}
          {isMerging && (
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

          {/* Action */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            {!mergedBlob ? (
              <button className="neo-btn" style={{ flex: 1 }} onClick={handleMerge} disabled={isMerging || files.length < 2}>
                {isMerging ? <RefreshCw className="spin-icon" size={18} /> : null}
                {isMerging ? 'Sedang Menggabungkan PDF...' : `Gabungkan ${files.length} File PDF Sekarang`}
              </button>
            ) : (
              <button className="neo-btn" style={{ flex: 1, background: '#3b82f6' }} onClick={handleDownload}>
                <Download size={18} /> Download Berkas PDF Gabungan
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
