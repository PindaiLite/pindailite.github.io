import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, FileText, FolderOpen, Search, Trash2, Download, Plus, X, ScanLine, LoaderCircle, ZoomIn, Image as ImageIcon } from 'lucide-react';
import { db } from './services/db';
import { fileToDataUrl, applyFilter } from './services/image';
import { createPdf, downloadBlob } from './services/pdf';
import { Capacitor } from '@capacitor/core';
import { Camera as NativeCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import ZoomViewer from './components/ZoomViewer';
import type { DocumentRecord, ScanPage } from './types';

type Screen = 'home' | 'editor';

const uid = () => crypto.randomUUID();

export default function App() {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [screen, setScreen] = useState<Screen>('home');
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [docName, setDocName] = useState('Dokumen baru');
  const [activePage, setActivePage] = useState(0);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [dimensions, setDimensions] = useState<{width:number;height:number}|null>(null);
  const active = pages[activePage];
  useEffect(() => { if (!active) { setDimensions(null); return; } let ok=true; const img=new Image(); img.src=active.dataUrl; img.decode().then(()=>{if(ok)setDimensions({width:img.naturalWidth,height:img.naturalHeight});}); return ()=>{ok=false}; }, [active?.dataUrl]);
  const fileInput = useRef<HTMLInputElement>(null);

  async function refresh() {
    const all = await db.documents.orderBy('updatedAt').reverse().toArray();
    setDocs(all);
  }
  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => docs.filter(d => d.name.toLowerCase().includes(query.toLowerCase())), [docs, query]);

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!list.length) return;
    setBusy(true);
    try {
      const added: ScanPage[] = [];
      for (const file of list) {
        const dataUrl = await fileToDataUrl(file); added.push({ id: uid(), originalDataUrl: dataUrl, dataUrl, filter: 'original', createdAt: Date.now() });
      }
      setPages(old => [...old, ...added]);
      setActivePage(pages.length);
      setScreen('editor');
      setNotice(`${added.length} gambar ditambahkan`);
    } catch {
      setNotice('Gagal membaca gambar.');
    } finally { setBusy(false); }
  }

  async function captureFromCamera() {
    // File input with capture is the broadest compatible browser/PWA fallback.
    if (!Capacitor.isNativePlatform()) { fileInput.current?.click(); return; }
    setBusy(true);
    try { const photo = await NativeCamera.getPhoto({quality:100,allowEditing:false,resultType:CameraResultType.DataUrl,source:CameraSource.Camera,saveToGallery:false}); if(photo.dataUrl){ const page={id:uid(),originalDataUrl:photo.dataUrl,dataUrl:photo.dataUrl,filter:'original' as const,createdAt:Date.now()}; setPages(old=>[...old,page]); setActivePage(pages.length); setScreen('editor'); } } catch { setNotice('Kamera tidak tersedia atau izin belum diberikan.'); } finally { setBusy(false); }
  }

  async function updateFilter(filter: ScanPage['filter']) {
    const current = pages[activePage];
    if (!current) return;
    setBusy(true);
    try {
      const dataUrl = await applyFilter(current.originalDataUrl, filter);
      setPages(old => old.map((p, i) => i === activePage ? { ...p, dataUrl, filter } : p));
    } finally { setBusy(false); }
  }

  async function saveDocument() {
    if (!pages.length) return;
    setBusy(true);
    try {
      const blob = await createPdf(pages);
      const now = Date.now();
      const existing = docs.find(d => d.name === docName.trim());
      const record: DocumentRecord = {
        id: existing?.id ?? uid(),
        name: docName.trim() || 'Dokumen tanpa nama',
        pages,
        pdfBlob: blob,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await db.documents.put(record);
      await refresh();
      setNotice('Dokumen tersimpan di perangkat.');
      setScreen('home');
      setPages([]);
    } catch {
      setNotice('Gagal menyimpan PDF. Periksa ruang penyimpanan.');
    } finally { setBusy(false); }
  }

  async function openDocument(doc: DocumentRecord) {
    if (!doc.pdfBlob) return;
    downloadBlob(doc.pdfBlob, `${doc.name}.pdf`);
  }

  async function deleteDocument(id: string) {
    if (!confirm('Hapus dokumen ini dari perangkat?')) return;
    await db.documents.delete(id);
    await refresh();
  }

  async function exportCurrent() {
    if (!pages.length) return;
    const blob = await createPdf(pages);
    downloadBlob(blob, `${docName || 'scanlite'}.pdf`);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-icon"><ScanLine size={21}/></div><div><strong>ScanLite</strong><small>Simple Document Scanner</small></div></div>
        <span className="privacy"><span/> Lokal & privat</span>
      </header>

      {screen === 'home' ? (
        <section className="content">
          <div className="hero">
            <div><p className="eyebrow">DOCUMENT SCANNER</p><h1>Dokumen rapi.<br/><em>Tanpa ribet.</em></h1><p className="muted">Pindai, simpan, dan kelola dokumen langsung di perangkat.</p></div>
            <div className="hero-art"><FileText size={66} strokeWidth={1.2}/><span>PDF</span></div>
          </div>
          <div className="action-row">
            <button className="primary" onClick={captureFromCamera}><Camera size={18}/> Scan dokumen</button>
            <button className="secondary" onClick={() => fileInput.current?.click()}><Plus size={18}/> Impor gambar</button>
            <input ref={fileInput} className="hidden" type="file" accept="image/*" capture="environment" multiple onChange={e => { if (e.target.files) void addFiles(e.target.files); e.currentTarget.value = ''; }}/>
          </div>
          <div className="section-head"><div><h2>Dokumen saya</h2><p>{docs.length} dokumen tersimpan di perangkat</p></div></div>
          <label className="search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama dokumen…"/></label>
          {filtered.length ? <div className="doc-list">{filtered.map(doc => <article className="doc-card" key={doc.id}>
            <button className="doc-open" onClick={() => void openDocument(doc)}><div className="pdf-icon"><FileText size={23}/></div><div className="doc-meta"><strong>{doc.name}</strong><span>{doc.pages.length} halaman · {new Date(doc.updatedAt).toLocaleDateString('id-ID')}</span></div><Download size={18} className="download-icon"/></button>
            <button className="icon-button delete" title="Hapus dokumen" onClick={() => void deleteDocument(doc.id)}><Trash2 size={17}/></button>
          </article>)}</div> : <div className="empty"><div className="empty-icon"><FolderOpen size={30}/></div><strong>{query ? 'Dokumen tidak ditemukan' : 'Belum ada dokumen'}</strong><p>{query ? 'Coba kata kunci lain.' : 'Mulai dengan memindai dokumen atau mengimpor gambar.'}</p></div>}
          <div className="footnote">ScanLite menyimpan dokumen secara lokal. Tidak ada akun atau server penyimpanan.</div>
        </section>
      ) : (
        <section className="content editor">
          <div className="editor-head"><button className="back" onClick={() => setScreen('home')}><X size={18}/> Tutup</button><span>Editor scan</span><span className="page-count">{pages.length} halaman</span></div>
          <input className="name-input" value={docName} onChange={e => setDocName(e.target.value)} aria-label="Nama dokumen"/>
          {pages.length > 0 && <>
            <div className="preview-stage"><img src={pages[activePage]?.dataUrl} alt="Pratinjau dokumen"/><button className="zoom-launch" onClick={()=>setZoomOpen(true)}><ZoomIn size={17}/> Periksa detail / Zoom</button></div>
            {active && dimensions && <div className="image-info"><ImageIcon size={14}/> Resolusi: {dimensions.width.toLocaleString()} × {dimensions.height.toLocaleString()} px</div>}
          </>}
          <div className="thumb-row">{pages.map((p, i) => <button key={p.id} className={`thumb ${i === activePage ? 'selected' : ''}`} onClick={() => setActivePage(i)}><img src={p.dataUrl} alt={`Halaman ${i+1}`}/><span>{i+1}</span><i onClick={e => { e.stopPropagation(); setPages(old => old.filter(x => x.id !== p.id)); setActivePage(Math.max(0, activePage - 1)); }}>×</i></button>)}</div>
          <div className="tool-section"><span className="tool-label">PENYESUAIAN GAMBAR</span><div className="filter-row">
            <button onClick={() => void updateFilter('original')} className={pages[activePage]?.filter === 'original' ? 'active' : ''}>Original</button>
            <button onClick={() => void updateFilter('gray')} className={pages[activePage]?.filter === 'gray' ? 'active' : ''}>Grayscale</button>
            <button onClick={() => void updateFilter('bw')} className={pages[activePage]?.filter === 'bw' ? 'active' : ''}>B&W</button>
          </div></div>
          <div className="editor-actions"><button className="secondary" onClick={() => fileInput.current?.click()}><Plus size={17}/> Tambah halaman</button></div>
          <div className="save-row"><button className="secondary" onClick={() => void exportCurrent()} disabled={busy}>Unduh PDF</button><button className="primary" onClick={() => void saveDocument()} disabled={busy || !pages.length}>{busy ? <LoaderCircle className="spin" size={18}/> : <Download size={18}/>} Simpan dokumen</button></div>
          <input ref={fileInput} className="hidden" type="file" accept="image/*" capture="environment" multiple onChange={e => { if (e.target.files) void addFiles(e.target.files); e.currentTarget.value = ''; }}/>
        </section>
      )}
      {zoomOpen && active && <ZoomViewer src={active.dataUrl} onClose={()=>setZoomOpen(false)} title={docName}/>}
      {notice && <div className="toast" role="status"><span>{notice}</span><button onClick={() => setNotice('')}>×</button></div>}
      {busy && <div className="busy-line"/>}
    </main>
  );
}