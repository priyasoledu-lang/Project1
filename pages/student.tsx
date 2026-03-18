import { useState, useRef, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, type Batch, type Recipient } from '../lib/supabase'
import { drawCert } from '../lib/drawCert'
import { jsPDF } from 'jspdf'
import s from './student.module.css'

export default function StudentPage() {
  const router = useRouter()
  const { batch: batchSlug } = router.query

  const [batch, setBatch] = useState<Batch | null>(null)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [found, setFound] = useState<Recipient | null>(null)
  const [certReady, setCertReady] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Load batch details when slug is available
  useEffect(() => {
    if (!batchSlug) return
    loadBatch(batchSlug as string)
  }, [batchSlug])

  async function loadBatch(slug: string) {
    setLoading(true)
    const { data } = await supabase.from('batches').select('*').eq('slug', slug).single()
    if (data) setBatch(data as Batch)
    setLoading(false)
  }

  async function findCertificate() {
    if (!name.trim()) { setMsg('పేరు enter చేయండి'); return }
    if (!batch) { setMsg('Invalid batch link'); return }

    // Access code check
    if ((batch.verify_mode === 'code' || batch.verify_mode === 'both') && batch.access_code) {
      if (code.trim() !== batch.access_code) {
        setMsg('Access code incorrect. Batch coordinator ని అడగండి.')
        return
      }
    }

    setMsg('')
    setLoading(true)

    if (batch.verify_mode === 'code') {
      // No name check needed, just render
      renderCertificate(name.trim())
      setLoading(false)
      return
    }

    // Name match from DB
    const { data } = await supabase
      .from('recipients')
      .select('*')
      .eq('batch_id', batch.id)
      .ilike('name', name.trim())

    setLoading(false)

    if (data && data.length > 0) {
      const recipient = data[0] as Recipient
      setFound(recipient)
      renderCertificate(recipient.name)

      // Log download
      await supabase.from('downloads').insert({
        batch_id: batch.id,
        recipient_id: recipient.id,
      })
    } else {
      setMsg('Certificate found కాలేదు. మీ పేరు exactly registration లో ఉన్నట్లు enter చేయండి.')
    }
  }

  function renderCertificate(recipientName: string) {
    setCertReady(true)
    setTimeout(() => {
      if (!canvasRef.current || !batch) return
      drawCert(canvasRef.current, recipientName, {
        event: batch.event_name,
        org: batch.org_name,
        date: batch.issue_date,
        sub: batch.sub_text,
        tmpl: batch.template,
        accent: batch.accent,
      })
    }, 100)
  }

  function downloadPNG() {
    if (!canvasRef.current) return
    const nm = (found?.name || name).replace(/\s+/g, '_')
    const a = document.createElement('a')
    a.download = `certificate_${nm}.png`
    a.href = canvasRef.current.toDataURL('image/png')
    a.click()
  }

  function downloadPDF() {
    if (!canvasRef.current) return
    const nm = (found?.name || name).replace(/\s+/g, '_')
    const doc = new jsPDF({ orientation: 'landscape', unit: 'px', format: [700, 495] })
    doc.addImage(canvasRef.current.toDataURL('image/png'), 'PNG', 0, 0, 700, 495)
    doc.save(`certificate_${nm}.pdf`)
  }

  if (!batchSlug) {
    return (
      <>
        <Head><title>Student Portal — Certificate Portal</title></Head>
        <div className={s.page}>
          <div className={s.card}>
            <div className={s.icon}>🎓</div>
            <h2 className={s.title}>Student Portal</h2>
            <p className={s.desc}>
              మీ admin నుండి certificate link పొందండి.<br />
              Link format: <code>/student?batch=your-batch-id</code>
            </p>
            <button className={s.backBtn} onClick={() => router.push('/')}>← Home కి వెళ్ళండి</button>
          </div>
        </div>
      </>
    )
  }

  if (loading && !batch) {
    return (
      <div className={s.page}>
        <div className={s.card}>
          <div className={s.spinner}>⏳</div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if (!batch) {
    return (
      <div className={s.page}>
        <div className={s.card}>
          <div className={s.icon}>❌</div>
          <h2 className={s.title}>Batch not found</h2>
          <p className={s.desc}>Link expired అయి ఉండవచ్చు. Admin ని contact చేయండి.</p>
          <button className={s.backBtn} onClick={() => router.push('/')}>← Home</button>
        </div>
      </div>
    )
  }

  return (
    <>
      <Head>
        <title>{batch.event_name} — Certificate Portal</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className={s.page}>
        <div className={s.header}>
          <button className={s.homeBtn} onClick={() => router.push('/')}>← Home</button>
        </div>

        <div className={s.hero}>
          <div className={s.heroIcon}>🎓</div>
          <h1 className={s.heroTitle}>{batch.event_name}</h1>
          <p className={s.heroSub}>Issued by {batch.org_name}{batch.issue_date ? ` · ${batch.issue_date}` : ''}</p>
        </div>

        {!certReady ? (
          <div className={s.formWrap}>
            <div className={s.formCard}>
              <h2 className={s.formTitle}>మీ Certificate పొందండి</h2>
              <div className={s.field}>
                <label>మీ పూర్తి పేరు (registration లో ఉన్నట్లు)</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && findCertificate()}
                  placeholder="e.g. Ravi Kumar"
                  className={s.input}
                />
              </div>
              {(batch.verify_mode === 'code' || batch.verify_mode === 'both') && (
                <div className={s.field}>
                  <label>Access code</label>
                  <input
                    type="text"
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    placeholder="Batch coordinator ఇచ్చిన code"
                    className={s.input}
                  />
                </div>
              )}
              <button
                className={s.findBtn}
                onClick={findCertificate}
                disabled={loading}
              >
                {loading ? 'Searching...' : 'Find My Certificate →'}
              </button>
              {msg && <div className={s.errMsg}>{msg}</div>}
            </div>
          </div>
        ) : (
          <div className={s.certWrap}>
            <div className={s.successBanner}>✓ Certificate ready! Download చేసుకోండి.</div>
            <canvas
              ref={canvasRef}
              width={700}
              height={495}
              className={s.certCanvas}
            />
            <div className={s.downloadBtns}>
              <button className={s.dlBtnPrimary} onClick={downloadPNG}>⬇ Download PNG</button>
              <button className={s.dlBtnSec} onClick={downloadPDF}>⬇ Download PDF</button>
              <button className={s.dlBtnSec} onClick={() => { setCertReady(false); setFound(null); setName(''); setMsg('') }}>
                ← Search again
              </button>
            </div>
          </div>
        )}

        {/* Hidden canvas for before certReady */}
        {certReady && <canvas ref={canvasRef} width={700} height={495} style={{ display: 'none' }} />}
      </div>
    </>
  )
}
