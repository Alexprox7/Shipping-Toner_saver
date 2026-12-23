"""Fictitious shipping labels for the tests and README pictures (pip install reportlab)."""
import os
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.graphics.barcode import code128, qr
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures')

def label(c, x, y, w, h, code, name, city):
    """Framed label with its lower-left corner at x, y."""
    c.setLineWidth(1.2); c.rect(x, y, w, h)
    c.setFillGray(0); c.rect(x, y + h - 16*mm, w, 16*mm, fill=1)
    c.setFillGray(1); c.setFont('Helvetica-Bold', 20); c.drawString(x + 5*mm, y + h - 11*mm, 'SAMPLE EXPRESS')
    c.setFillGray(0); c.setFont('Helvetica', 9)
    c.drawString(x + 5*mm, y + h - 23*mm, 'Mittente / Sender: Demo Shop, 00000 Esempio')
    c.setFont('Helvetica-Bold', 13)
    c.drawString(x + 5*mm, y + h - 32*mm, 'Destinatario / Recipient')
    c.setFont('Helvetica', 13)
    for i, t in enumerate([name, 'Locker DEMO01', city]):
        c.drawString(x + 5*mm, y + h - (39 + 6*i)*mm, t)
    q = qr.QrCodeWidget(code, barLevel='M'); b = q.getBounds(); s = 30*mm
    d = Drawing(s, s, transform=[s/(b[2]-b[0]), 0, 0, s/(b[3]-b[1]), 0, 0]); d.add(q)
    renderPDF.draw(d, c, x + w - 34*mm, y + h - 58*mm)
    bar = code128.Code128(code, barHeight=24*mm, barWidth=0.42*mm)
    bar.drawOn(c, x + (w - bar.width)/2, y + 11*mm)
    c.setFont('Courier-Bold', 11); c.drawCentredString(x + w/2, y + 5*mm, 'Tracking ' + code)

def half_page(fn, code, name, city, rotate=0):
    c = canvas.Canvas(os.path.join(OUT, fn), pagesize=(210*mm, 297*mm), invariant=1)
    if rotate:
        # landscape paper whose /Rotate shows it upright
        c.setPageRotation(rotate)  # reportlab swaps the MediaBox sides by itself
        c.translate(0, 210*mm); c.rotate(-90)
    c.setFont('Helvetica-Bold', 18); c.drawString(15*mm, 275*mm, 'Come spedire / How to ship')
    c.setFont('Helvetica', 12)
    for i, t in enumerate(['1. Stampa questa pagina / Print this page', '2. Ritaglia l\'etichetta / Cut the label',
                           '3. Piega e incolla sul pacco / Fold and stick it on the parcel', '4. Porta il pacco al locker / Drop off the parcel']):
        c.drawString(15*mm, (262 - 9*i)*mm, t)
    c.setFillGray(.3); c.rect(15*mm, 160*mm, 180*mm, 60*mm, fill=1); c.setFillGray(0)
    label(c, 12*mm, 12*mm, 186*mm, 112*mm, code, name, city)
    c.save()

def full_page(fn, code, name, city):
    c = canvas.Canvas(os.path.join(OUT, fn), pagesize=(100*mm, 150*mm), invariant=1)
    label(c, 3*mm, 3*mm, 94*mm, 144*mm, code, name, city)
    c.save()

os.makedirs(OUT, exist_ok=True)
half_page('half-1.pdf', 'DEMO00000001', 'Mario Rossi', '00000 Esempio (XX)')
half_page('half-2.pdf', 'DEMO00000002', 'Jane Doe', '99999 Sampletown')
half_page('rotated.pdf', 'DEMO00000003', 'Anna Bianchi', '00000 Esempio (XX)', rotate=270)
full_page('small.pdf', 'DEMO0004', 'John Smith', '99999 Sampletown')
