import React, { useState } from 'react';
import Dropzone from '../Dropzone';
import { convertPdfToDocx } from '../../utils/pdfToDocxConverter';
import { saveAs } from 'file-saver';
import { FileCode, Download, RefreshCw, AlertCircle, Trash2, CheckCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function PdfToWord() {
  const [file, setFile] = useState(null);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [convertedDocxBlob, setConvertedDocxBlob] = useState(null);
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
    setConvertedDocxBlob(null);
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsConverting(true);
    setErrorMsg('');
    setProgress(0);

    try {
      const docxBlob = await convertPdfToDocx(file, (percent, text) => {
        setProgress(percent);
        setStatusText(text);
      });

      setConvertedDocxBlob(docxBlob);
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal mengonversi PDF ke Word.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownload = () => {
    if (!convertedDocxBlob || !file) return;
    const downloadName = `${file.name.replace(/\.[^/.]+$/, '')}.docx`;
    saveAs(convertedDocxBlob, downloadName);
  };

  const resetAll = () => {
    setFile(null);
    setConvertedDocxBlob(null);
    setProgress(0);
    setStatusText('');
    setErrorMsg('');
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>
          Konversi PDF ke Word (.docx)
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Ekstrak teks, paragraf, gambar/logo, dan tata letak dari dokumen PDF menjadi dokumen Microsoft Word (.docx) yang dapat diedit langsung.
        </p>
      </div>

      {!file ? (
        <Dropzone
          onFilesSelected={handleFileSelected}
          accept="application/pdf,.pdf"
          multiple={false}
          title="Tarik & Letakkan File PDF di Sini"
          subtitle="Mendukung semua berkas dokumen PDF"
        />
      ) : (
        <div>
          {/* Selected File Card */}
          <div className="neo-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 48, height: 48, background: '#ef4444', color: 'white', borderRadius: '8px', border: '2px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileCode size={28} />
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

          {convertedDocxBlob && (
            <div style={{ padding: '0.75rem 1rem', background: 'var(--brand-light)', border: '2px solid var(--brand-primary)', borderRadius: '8px', color: 'var(--brand-dark)', margin: '1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={18} /> Dokumen Word (.docx) berhasil dibuat dan siap diedit!
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            {!convertedDocxBlob ? (
              <button className="neo-btn" style={{ flex: 1 }} onClick={handleConvert} disabled={isConverting}>
                {isConverting ? <RefreshCw className="spin-icon" size={18} /> : null}
                {isConverting ? 'Sedang Mengonversi...' : 'Konversi ke Word (.docx)'}
              </button>
            ) : (
              <button className="neo-btn" style={{ flex: 1, background: '#3b82f6' }} onClick={handleDownload}>
                <Download size={18} /> Download File Word (.docx)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
