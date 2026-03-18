export type CertConfig = {
  event: string
  org: string
  date: string
  sub: string
  tmpl: string
  accent: string
}

export function drawCert(canvas: HTMLCanvasElement, name: string, c: CertConfig) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width, H = canvas.height
  ctx.clearRect(0, 0, W, H)
  const ac = c.accent

  // Background
  if (c.tmpl === 'colorful') {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#f0f6ff')
    g.addColorStop(1, '#e8f0ff')
    ctx.fillStyle = g
  } else if (c.tmpl === 'modern') {
    ctx.fillStyle = '#ffffff'
  } else {
    ctx.fillStyle = '#fffdf5'
  }
  ctx.fillRect(0, 0, W, H)

  // Outer border
  ctx.strokeStyle = ac
  ctx.lineWidth = c.tmpl === 'modern' ? 4 : 2
  ctx.strokeRect(18, 18, W - 36, H - 36)

  // Inner border
  if (c.tmpl !== 'modern') {
    ctx.lineWidth = 0.7
    ctx.strokeStyle = ac + '66'
    ctx.strokeRect(28, 28, W - 56, H - 56)
  }

  // Corner ornaments for elegant
  if (c.tmpl === 'elegant') {
    const corners: [number, number][] = [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]]
    corners.forEach(([x, y]) => {
      const sx = x === 18 ? 1 : -1
      const sy = y === 18 ? 1 : -1
      ctx.beginPath()
      ctx.moveTo(x, y); ctx.lineTo(x + sx * 36, y)
      ctx.moveTo(x, y); ctx.lineTo(x, y + sy * 36)
      ctx.strokeStyle = ac
      ctx.lineWidth = 2.5
      ctx.stroke()
    })
  }

  ctx.textAlign = 'center'

  // Header
  ctx.fillStyle = ac
  ctx.font = 'bold 12px Georgia, serif'
  ctx.fillText('C E R T I F I C A T E', W / 2, 50)
  ctx.fillRect(W / 2 - 100, 56, 200, 1.5)
  ctx.fillStyle = '#666'
  ctx.font = '11px Georgia, serif'
  ctx.fillText('OF PARTICIPATION', W / 2, 72)
  ctx.fillStyle = ac
  ctx.fillRect(W / 2 - 100, 78, 200, 0.8)

  // Body
  ctx.fillStyle = '#666'
  ctx.font = 'italic 14px Georgia, serif'
  ctx.fillText('This is to certify that', W / 2, 128)

  ctx.fillStyle = '#111'
  const ns = name.length > 28 ? 30 : name.length > 20 ? 36 : 42
  ctx.font = `bold ${ns}px Georgia, serif`
  ctx.fillText(name, W / 2, 183)

  const nw = ctx.measureText(name).width
  ctx.strokeStyle = ac + '55'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(W / 2 - nw / 2, 191)
  ctx.lineTo(W / 2 + nw / 2, 191)
  ctx.stroke()

  ctx.fillStyle = '#666'
  ctx.font = 'italic 14px Georgia, serif'
  ctx.fillText(c.sub, W / 2, 222)

  ctx.fillStyle = '#111'
  ctx.font = 'bold 20px Georgia, serif'
  ctx.fillText(c.event, W / 2, 263)

  ctx.fillStyle = '#888'
  ctx.font = '13px Georgia, serif'
  ctx.fillText(`Issued by: ${c.org}`, W / 2, 306)
  if (c.date) ctx.fillText(`Date: ${c.date}`, W / 2, 328)

  // Divider
  ctx.strokeStyle = ac + '33'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(80, 358); ctx.lineTo(W - 80, 358)
  ctx.stroke()

  // Signatures
  ctx.fillStyle = '#aaa'
  ctx.font = '11px Georgia, serif'
  ctx.textAlign = 'left'
  ctx.fillText('_____________________', 80, 420)
  ctx.fillText('Authorized Signature', 92, 438)
  ctx.textAlign = 'right'
  ctx.fillText('_____________________', W - 80, 420)
  ctx.fillText('Date', W - 130, 438)
  ctx.textAlign = 'center'

  // Colorful decorations
  if (c.tmpl === 'colorful') {
    ctx.fillStyle = ac + '18'
    ctx.beginPath(); ctx.arc(W - 55, 55, 38, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(55, H - 55, 28, 0, Math.PI * 2); ctx.fill()
  }
}
