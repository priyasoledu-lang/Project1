import { useState, useRef, useEffect, useCallback } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, type Batch, type Recipient } from '../lib/supabase'
import { drawCert, type CertConfig } from '../lib/drawCert'
import Papa from 'papaparse'
import JSZip from 'jszip'
import { jsPDF } from 'jspdf'
import s from './admin.module.css'

const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'admin123'

type Tab = 'setup' | 'names' | 'export' | 'link'

export default function AdminPage() {
  const router = useRouter()
  const [authed, setAuthed] = useState(false)
  const [pw, setPw] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [tab, setTab] = useState<Tab>('setup')

  // Batch state
  const [batches, setBatches] = useState<Batch[]>([])
  const [activeBatch, setActiveBatch] = useState<Batch | null>(null)
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  // Form fields
  const [eventName, setEventName] = useState('')
  const [orgName, setOrgName] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [subText, setSubText] = useState('for successfully completing')
  const [template, setTemplate] = useState('elegant')
  const [accent, setAccent] = useState('#B8860B')
  const [accessCode, setAccessCode] = useState('')
  const [verifyMode, setVerifyMode] = useState('name')

  // Names
  const [manualName, setManualName] = useState('')

  // Export
  const [previewIdx, setPreviewIdx] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [exportPct, setExportPct] = useState(0)
  const [exportMsg, setExportMsg] = useState('')

  const liveCanvasRef = useRef<HTMLCanvasElement>(null)
  const fullCanvasRef = useRef<HTMLCanvasElement>(null)

  const certCfg = useCallback((): CertConfig => ({
    event: eventName || 'Certificate of Participation',
    org: orgName || 'Organization',
    date: issueDate,
    sub: subText || 'for successfully completing',
    tmpl: template,
    accent,
  }), [eventName, orgName, issueDate, subText, template, accent])

  // Live preview
  useEffect(() => {
    if (!liveCanvasRef.current) return
    const name = recipients.length ? recipients[0].name : 'Ravi Kumar'
    drawCert(liveCanvasRef.current, name, certCfg())
  }, [certCfg, recipients])

  // Full preview
  useEffect(() => {
    if (!fullCanvasRef.current || !recipients.length) return
    drawCert(fullCanvasRef.current, recipients[previewIdx]?.name || '', certCfg())
  }, [previewIdx, certCfg, recipients])

  // Load batches on login
  useEffect(() => {
    if (!authed) return
    loadBatches()
    const d = new Date()
    setIssueDate(d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }))
  }, [authed])

  async function loadBatches() {
    const { data } = await supabase.from('batches').select('*').order('created_at', { ascending: false })
    if (data) setBatches(data as Batch[])
  }

  async function loadRecipients(batchId: string) {
    const { data } = await supabase.from('recipients').select('*').eq('batch_id', batchId).order('created_at')
    if (data) setRecipients(data as Recipient[])
  }

  async function saveBatch() {
    if (!eventName.trim()) { setSaveMsg('Event name enter చేయండి!'); return }
    setSaving(true)
    setSaveMsg('')

    const slug = activeBatch?.slug || `batch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
    const payload = {
      slug,
      event_name: eventName,
      org_name: orgName,
      issue_date: issueDate,
      sub_text: subText,
      template,
      accent,
      access_code: accessCode,
      verify_mode: verifyMode,
    }

    let batch: Batch | null = null
    if (activeBatch) {
      const { data } = await supabase.from('batches').update(payload).eq('id', activeBatch.id).select().single()
      batch = data as Batch
    } else {
      const { data } = await supabase.from('batches').insert(payload).select().single()
      batch = data as Batch
    }

    if (batch) {
      setActiveBatch(batch)
      await loadBatches()
      setSaveMsg('✓ Saved!')
    } else {
      setSaveMsg('Save failed. Supabase credentials check చేయండి.')
    }
    setSaving(false)
  }

  function loadBatchIntoForm(b: Batch) {
    setActiveBatch(b)
    setEventName(b.event_name)
    setOrgName(b.org_name)
    setIssueDate(b.issue_date)
    setSubText(b.sub_text)
    setTemplate(b.template)
    setAccent(b.accent)
    setAccessCode(b.access_code || '')
    setVerifyMode(b.verify_mode)
    loadRecipients(b.id)
  }

  function newBatch() {
    setActiveBatch(null)
    setEventName('')
    setOrgName('')
    setSubText('for successfully completing')
    setTemplate('elegant')
    setAccent('#B8860B')
    setAccessCode('')
    setVerifyMode('name')
    setRecipients([])
    setSaveMsg('')
  }

  async function addNameToDB(name: string) {
    if (!activeBatch) { setSaveMsg('First setup save చేయండి!'); return }
    const { data } = await supabase.from('recipients').insert({ batch_id: activeBatch.id, name }).select().single()
    if (data) setRecipients(prev => [...prev, data as Recipient])
  }

  async function removeRecipient(id: string) {
    await supabase.from('recipients').delete().eq('id', id)
    setRecipients(prev => prev.filter(r => r.id !== id))
  }

  async function clearAllRecipients() {
    if (!activeBatch) return
    await supabase.from('recipients').delete().eq('batch_id', activeBatch.id)
    setRecipients([])
  }

  function handleCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as Record<string, string>[]
        const nameKey = Object.keys(rows[0] || {}).find(k => k.toLowerCase().includes('name')) || Object.keys(rows[0] || {})[0]
        const courseKey = Object.keys(rows[0] || {}).find(k => k.toLowerCase().includes('course') || k.toLowerCase().includes('event'))
        const dateKey = Object.keys(rows[0] || {}).find(k => k.toLowerCase().includes('date'))
        if (courseKey && rows[0][courseKey]) setEventName(rows[0][courseKey])
        if (dateKey && rows[0][dateKey]) setIssueDate(rows[0][dateKey])
        for (const row of rows) {
          const name = row[nameKey]?.trim()
          if (name) await addNameToDB(name)
        }
      }
    })
  }

  async function handleAddManual() {
    if (!manualName.trim()) return
    await addNameToDB(manualName.trim())
    setManualName('')
  }

  // Export functions
  async function exportZIP() {
    if (!recipients.length) return
    setExporting(true); setExportPct(0); setExportMsg('')
    const cfg = certCfg()
    const zip = new JSZip()
    const cv = document.createElement('canvas'); cv.width = 700; cv.height = 495
    for (let i = 0; i < recipients.length; i++) {
      drawCert(cv, recipients[i].name, cfg)
      const d = cv.toDataURL('image/png').split(',')[1]
      zip.file(`certificate_${recipients[i].name.replace(/\s+/g, '_')}.png`, d, { base64: true })
      setExportPct(Math.round((i + 1) / recipients.length * 100))
      await new Promise(r => setTimeout(r, 8))
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'certificates.zip'; a.click()
    setExporting(false); setExportMsg(`✓ ${recipients.length} certificates downloaded!`)
  }

  async function exportPDFAll() {
    if (!recipients.length) return
    setExporting(true); setExportPct(0); setExportMsg('')
    const cfg = certCfg()
    const doc = new jsPDF({ orientation: 'landscape', unit: 'px', format: [700, 495] })
    const cv = document.createElement('canvas'); cv.width = 700; cv.height = 495
    for (let i = 0; i < recipients.length; i++) {
      if (i > 0) doc.addPage([700, 495], 'landscape')
      drawCert(cv, recipients[i].name, cfg)
      doc.addImage(cv.toDataURL('image/png'), 'PNG', 0, 0, 700, 495)
      setExportPct(Math.round((i + 1) / recipients.length * 100))
      await new Promise(r => setTimeout(r, 8))
    }
    doc.save('all_certificates.pdf')
    setExporting(false); setExportMsg(`✓ PDF downloaded!`)
  }

  function exportOne() {
    if (!fullCanvasRef.current || !recipients.length) return
    const a = document.createElement('a')
    a.download = `certificate_${recipients[previewIdx]?.name.replace(/\s+/g, '_')}.png`
    a.href = fullCanvasRef.current.toDataURL('image/png'); a.click()
  }

  const shareLink = activeBatch
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/student?batch=${activeBatch.slug}`
    : ''

  function copyLink() {
    if (shareLink) navigator.clipboard.writeText(shareLink)
  }

  const COLORS = ['#B8860B', '#185FA5', '#0F6E56', '#993C1D', '#533AB7', '#444441']

  if (!authed) {
    return (
      <>
        <Head><title>Admin Login — Certificate Portal</title></Head>
        <div className={s.loginWrap}>
          <div className={s.loginCard}>
            <div className={s.loginIcon}>🔐</div>
            <h2 className={s.loginTitle}>Admin Login</h2>
            <input
              type="password" placeholder="Password enter చేయండి"
              value={pw} onChange={e => setPw(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (pw === ADMIN_PASSWORD ? setAuthed(true) : setPwErr('Incorrect password'))}
              className={s.loginInput}
            />
            <button className={s.loginBtn} onClick={() => {
              if (pw === ADMIN_PASSWORD) { setAuthed(true); setPwErr('') }
              else setPwErr('Incorrect password')
            }}>Login →</button>
            {pwErr && <div className={s.err}>{pwErr}</div>}
            <p className={s.hint}>Demo password: <code>admin123</code></p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Head><title>Admin — Certificate Portal</title></Head>
      <div className={s.shell}>
        {/* Sidebar */}
        <aside className={s.sidebar}>
          <div className={s.sideHeader}>
            <span className={s.sideTitle}>📜 Cert Portal</span>
            <button className={s.logoutBtn} onClick={() => router.push('/')}>← Home</button>
          </div>
          <div className={s.sideSection}>
            <div className={s.sideSectionTitle}>Batches</div>
            <button className={s.newBatchBtn} onClick={newBatch}>+ New Batch</button>
            {batches.map(b => (
              <div
                key={b.id}
                className={`${s.batchItem} ${activeBatch?.id === b.id ? s.batchActive : ''}`}
                onClick={() => loadBatchIntoForm(b)}
              >
                <div className={s.batchName}>{b.event_name}</div>
                <div className={s.batchMeta}>{new Date(b.created_at).toLocaleDateString()}</div>
              </div>
            ))}
            {batches.length === 0 && <div className={s.emptyMsg}>No batches yet</div>}
          </div>
        </aside>

        {/* Main content */}
        <main className={s.main}>
          <div className={s.topBar}>
            <div>
              <h1 className={s.pageTitle}>{activeBatch ? activeBatch.event_name : 'New Batch'}</h1>
              <p className={s.pageSub}>{recipients.length} recipients</p>
            </div>
            <div className={s.topActions}>
              <button className={s.saveBtn} onClick={saveBatch} disabled={saving}>
                {saving ? 'Saving...' : 'Save Batch'}
              </button>
              {saveMsg && <span className={s.saveMsg}>{saveMsg}</span>}
            </div>
          </div>

          <div className={s.tabs}>
            {(['setup', 'names', 'export', 'link'] as Tab[]).map((t, i) => (
              <button key={t} className={`${s.tab} ${tab === t ? s.tabActive : ''}`} onClick={() => setTab(t)}>
                {['1. Setup', '2. Names', '3. Export', '4. Share Link'][i]}
              </button>
            ))}
          </div>

          {/* SETUP TAB */}
          {tab === 'setup' && (
            <div className={s.tabContent}>
              <div className={s.grid2}>
                <div className={s.field}>
                  <label>Event / Course పేరు *</label>
                  <input type="text" value={eventName} onChange={e => setEventName(e.target.value)} placeholder="e.g. Python Workshop 2026" />
                </div>
                <div className={s.field}>
                  <label>Organization</label>
                  <input type="text" value={orgName} onChange={e => setOrgName(e.target.value)} placeholder="e.g. TechHub Hyderabad" />
                </div>
                <div className={s.field}>
                  <label>Issue date</label>
                  <input type="text" value={issueDate} onChange={e => setIssueDate(e.target.value)} placeholder="e.g. March 2026" />
                </div>
                <div className={s.field}>
                  <label>Template style</label>
                  <select value={template} onChange={e => setTemplate(e.target.value)}>
                    <option value="elegant">Elegant (Gold border)</option>
                    <option value="modern">Modern (Minimal)</option>
                    <option value="colorful">Colorful (Blue)</option>
                  </select>
                </div>
              </div>
              <div className={s.field}>
                <label>Sub-text</label>
                <input type="text" value={subText} onChange={e => setSubText(e.target.value)} placeholder="for successfully completing" />
              </div>
              <div className={s.field}>
                <label>Accent color</label>
                <div className={s.colorRow}>
                  {COLORS.map(c => (
                    <div
                      key={c}
                      className={`${s.swatch} ${accent === c ? s.swatchSel : ''}`}
                      style={{ background: c }}
                      onClick={() => setAccent(c)}
                    />
                  ))}
                </div>
              </div>
              <div className={s.field}>
                <label>Live preview</label>
                <canvas ref={liveCanvasRef} width={700} height={495} className={s.previewCanvas} />
              </div>
            </div>
          )}

          {/* NAMES TAB */}
          {tab === 'names' && (
            <div className={s.tabContent}>
              {!activeBatch && (
                <div className={s.warnBox}>⚠️ First "Setup" tab లో save చేయండి, తర్వాత names add చేయండి</div>
              )}
              <div className={s.statsRow}>
                <div className={s.statCard}><div className={s.statNum}>{recipients.length}</div><div className={s.statLbl}>Recipients added</div></div>
                <div className={s.statCard}><div className={s.statNum} style={{ color: '#2e7d32' }}>{recipients.length}</div><div className={s.statLbl}>Ready to generate</div></div>
              </div>
              <div className={s.field}>
                <label>CSV upload (Name column required)</label>
                <label className={s.uploadZone}>
                  <div className={s.uploadIcon}>📄</div>
                  <div className={s.uploadText}>Click to upload CSV</div>
                  <div className={s.uploadHint}>Format: Name, (optional: Course, Date)</div>
                  <input type="file" accept=".csv" onChange={handleCSV} style={{ display: 'none' }} />
                </label>
              </div>
              <div className={s.field}>
                <label>Manually add</label>
                <div className={s.addRow}>
                  <input
                    type="text" value={manualName}
                    onChange={e => setManualName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddManual()}
                    placeholder="Name enter చేయండి"
                  />
                  <button className={s.addBtn} onClick={handleAddManual}>+ Add</button>
                </div>
              </div>
              {recipients.length > 0 && (
                <div className={s.field}>
                  <div className={s.nameListHeader}>
                    <label style={{ margin: 0 }}>Added names</label>
                    <button className={s.clearBtn} onClick={clearAllRecipients}>Clear all</button>
                  </div>
                  <div className={s.nameList}>
                    {recipients.map(r => (
                      <div key={r.id} className={s.nameRow}>
                        <div className={s.nameLeft}>
                          <div className={s.avatar}>{r.name.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase()}</div>
                          <span>{r.name}</span>
                        </div>
                        <button className={s.delBtn} onClick={() => removeRecipient(r.id)}>×</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EXPORT TAB */}
          {tab === 'export' && (
            <div className={s.tabContent}>
              <div className={s.navRow}>
                <button className={s.navBtn} onClick={() => setPreviewIdx(i => Math.max(0, i - 1))}>← Prev</button>
                <span className={s.navLbl}>{recipients.length ? `${previewIdx + 1} of ${recipients.length}` : '— of —'}</span>
                <button className={s.navBtn} onClick={() => setPreviewIdx(i => Math.min(recipients.length - 1, i + 1))}>Next →</button>
              </div>
              <canvas ref={fullCanvasRef} width={700} height={495} className={s.previewCanvas} />
              {exporting && (
                <div className={s.progWrap}>
                  <div className={s.progLabel}>Generating... {exportPct}%</div>
                  <div className={s.progBar}><div className={s.progFill} style={{ width: `${exportPct}%` }} /></div>
                </div>
              )}
              <div className={s.exportBtns}>
                <button className={s.exportBtn} onClick={exportZIP} disabled={exporting || !recipients.length}>⬇ Download ZIP (PNG)</button>
                <button className={s.exportBtnSec} onClick={exportPDFAll} disabled={exporting || !recipients.length}>⬇ All in One PDF</button>
                <button className={s.exportBtnSec} onClick={exportOne} disabled={!recipients.length}>⬇ This Certificate</button>
              </div>
              {exportMsg && <div className={s.successMsg}>{exportMsg}</div>}
            </div>
          )}

          {/* SHARE LINK TAB */}
          {tab === 'link' && (
            <div className={s.tabContent}>
              <div className={s.linkCard}>
                <h3 className={s.linkCardTitle}>Student Self-Service Link</h3>
                <p className={s.linkCardDesc}>
                  Students ఈ link తో వెళ్ళి తమ పేరు enter చేసి certificate download చేసుకోవచ్చు.
                  WhatsApp / Email లో share చేయండి.
                </p>
                {activeBatch ? (
                  <>
                    <label>Student portal link</label>
                    <div className={s.linkBox}>
                      <span className={s.linkText}>{shareLink}</span>
                      <button className={s.copyBtn} onClick={copyLink}>Copy</button>
                    </div>
                    <div className={s.linkActions}>
                      <a
                        href={`https://wa.me/?text=Certificate download link: ${encodeURIComponent(shareLink)}`}
                        target="_blank" rel="noreferrer"
                        className={s.waBtn}
                      >📱 Share on WhatsApp</a>
                    </div>
                  </>
                ) : (
                  <div className={s.warnBox}>⚠️ Batch save అయిన తర్వాత link generate అవుతుంది</div>
                )}
              </div>

              <div className={s.linkCard} style={{ marginTop: '1rem' }}>
                <h3 className={s.linkCardTitle}>Access settings</h3>
                <div className={s.field}>
                  <label>Access code (optional)</label>
                  <input type="text" value={accessCode} onChange={e => setAccessCode(e.target.value)} placeholder="e.g. BATCH2026 (empty = open access)" />
                </div>
                <div className={s.field}>
                  <label>Verification method</label>
                  <select value={verifyMode} onChange={e => setVerifyMode(e.target.value)}>
                    <option value="name">Name match (CSV లో ఉన్న పేరు enter చేయాలి)</option>
                    <option value="code">Access code only</option>
                    <option value="both">Name + Access code both</option>
                  </select>
                </div>
                <button className={s.saveBtn} onClick={saveBatch} disabled={saving}>{saving ? 'Saving...' : 'Save settings'}</button>
                {saveMsg && <span className={s.saveMsg}>{saveMsg}</span>}
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  )
}
