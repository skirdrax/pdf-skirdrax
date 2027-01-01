import React, { useState } from 'react';
import Dropzone from '../Dropzone';
import { convertDocxToPdf } from '../../utils/docxToPdfConverter';
import { saveAs } from 'file-saver';
import { FileText, Download, RefreshCw, AlertCircle, Trash2, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function WordToPdf() {
  const [file, setFile] = useState(null);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [convertedBlob, setConvertedBlob] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileSelected = (files) => {
    const selected = files[0];
    if (!selected) return;

    if (!selected.name.endsWith('.docx') && !selected.name.endsWith('.doc')) {
      setErrorMsg('Harap pilih file Word dengan ekstensi .docx');
      return;
    }

    setFile(selected);
    setErrorMsg('');
    setConvertedBlob(null);
    setSuccessMsg('');
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsConverting(true);
    setErrorMsg('');
    setProgress(0);

    try {
      const { pdfBlob, previewText } = await convertDocxToPdf(file, (percent, text) => {
        setProgress(percent);
        setStatusText(text);
      });

      setConvertedBlob(pdfBlob);
      setSuccessMsg(previewText || 'Dokumen berhasil dikonversi dengan tata letak asli.');
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal mengonversi file Word. Pastikan format file adalah .docx valid.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownload = () => {
    if (!convertedBlob || !file) return;
    const downloadName = `${file.name.replace(/\.[^/.]+$/, '')}.pdf`;
    saveAs(convertedBlob, downloadName);
  };

  const resetAll = () => {
    setFile(null);
    setConvertedBlob(null);
    setSuccessMsg('');
    setProgress(0);
    setStatusText('');
    setErrorMsg('');
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>
          Konversi Word ke PDF (Presisi Format Asli)
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Mengonversi dokumen Word (.docx) dengan mempertahankan header judul, garis horizontal, font, link, dan tata letak asli CV/dokumen Anda.
        </p>
      </div>

      {!file ? (
        <Dropzone
          onFilesSelected={handleFileSelected}
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          multiple={false}
          title="Tarik & Letakkan File Word (.docx) di Sini"
          subtitle="Mendukung dokumen CV, laporan, dan file .docx Microsoft Word"
        />
      ) : (
        <div>
          {/* Selected File Card */}
          <div className="neo-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 48, height: 48, background: '#2563eb', color: 'white', borderRadius: '8px', border: '2px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={28} />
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

          {successMsg && !errorMsg && (
            <div style={{ padding: '0.75rem 1rem', background: 'var(--brand-light)', border: '2px solid var(--brand-primary)', borderRadius: '8px', color: 'var(--brand-dark)', margin: '1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={18} /> {successMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            {!convertedBlob ? (
              <button className="neo-btn" style={{ flex: 1 }} onClick={handleConvert} disabled={isConverting}>
                {isConverting ? <RefreshCw className="spin-icon" size={18} /> : null}
                {isConverting ? 'Sedang Mengonversi Dokumen...' : 'Konversi Word ke PDF Sekarang'}
              </button>
            ) : (
              <button className="neo-btn" style={{ flex: 1, background: '#10b981' }} onClick={handleDownload}>
                <Download size={18} /> Download Berkas PDF Hasil Konversi
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
