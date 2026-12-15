"""Build the fieldwork handout, charts and audio sketches for demo-library.cjs."""
import math
import sys
import wave
from array import array
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen.canvas import Canvas

out = Path(sys.argv[1])
ink, teal, ochre, paper = "#183640", "#23796F", "#CF643F", "#FAF6ED"
rows = [("Ferry steps", 18, 31), ("Market", 35, 44), ("East arch", 12, 19),
        ("School gate", 42, 24), ("Canal bend", 26, 34), ("Library", 29, 39)]


def chart():
    image = Image.new("RGB", (1120, 720), paper)
    draw = ImageDraw.Draw(image)
    font = lambda n: ImageFont.truetype("arial.ttf", n)
    draw.text((64, 46), "North Quay  /  crossings per 15 minutes", ink, font(41))
    for i, (name, morning, dusk) in enumerate(rows):
        y = 156 + i * 78
        draw.text((64, y), name, ink, font(26))
        for value, color, offset in [(morning, teal, -12), (dusk, ochre, 16)]:
            x = 278 + 16 * value
            draw.rectangle((278, y + offset, x, y + offset + 21), color)
            draw.text((x + 10, y + offset - 2), str(value), ink, font(20))
    draw.text((278, 635), "08.15     Morning", teal, font(24))
    draw.text((638, 635), "16.15     Dusk", ochre, font(24))
    image.save(out / "Paired counts.png")
    (out / "Crossings.csv").write_text("site,morning,dusk\n" + "".join(
        f"{site},{a},{b}\n" for site, a, b in rows), encoding="utf-8")


def plate(filename, colors, phase):
    # Contour study for the print workshop, also used on category cards.
    im = Image.new("RGB", (1200, 640), colors[0])
    draw = ImageDraw.Draw(im)
    draw.ellipse((775, 82, 1015, 322), fill=colors[3])
    for layer in range(3):
        ridge = [(x, int(286 + layer * 92 + 82 * math.sin(x / 190 + phase + layer)
                         + 37 * math.cos(x / 90 + layer))) for x in range(1201)]
        draw.polygon(ridge + [(1200, 640), (0, 640)], colors[1 + layer])
        for d in range(10, 290, 15):
            draw.line([(x, y + d) for x, y in ridge], colors[0], width=2)
    im.save(out / filename, quality=92)


def handout():
    pdf = Canvas(str(out / "Counting at the quay.pdf"), pagesize=(540, 720), invariant=1)
    pdf.setTitle("Counting at the quay")
    pdf.setAuthor("Mira Lind")
    for number, (title, items) in enumerate([
        ("Where to stand", [
            ("01    Find the seam", "Use the joint between the old paving and the new stone.",
             "Face the water. Stay clear of the ramp and the bus queue."),
            ("02    Set the clock", "Start at 08.15 or 16.15 and work for fifteen minutes.",
             "Write the actual start time before making the first mark."),
            ("03    Make one mark", "Count each person who crosses the seam in either direction.",
             "A pair counts twice. Count a waiting person when they cross."),
            ("04    Record interruptions", "Note the minute of a ferry arrival, a delivery or heavy rain.",
             "Leave a gap for lost time. Zero means you watched the whole slot."),
            ("05    Compare sheets", "Compare totals with your partner after the timer stops.",
             "Keep both sheets if they disagree. Initial the envelope.")]),
        ("Reading the pilot", [])], 1):
        pdf.setFillColor(paper)
        pdf.rect(0, 0, 540, 720, fill=1, stroke=0)
        def line(y, text, size=12, face="Helvetica", color=ink):
            pdf.setFillColor(color)
            pdf.setFont(face, size)
            pdf.drawString(44, y, text)
        line(662, "NORTH QUAY     /     OBSERVER GUIDE", 11, "Helvetica-Bold", teal)
        line(600, title, 36, "Times-Bold")
        for index, (heading, first, second) in enumerate(items):
            y = 528 - 91 * index
            line(y, heading, 15, "Helvetica-Bold", teal)
            line(y - 24, first)
            line(y - 41, second)
        if number == 2:
            pdf.drawImage(str(out / "Paired counts.png"), 24, 246, 492, 316)
            line(213, "What happened at the school gate?", 17, "Helvetica-Bold", teal)
            line(182, "This is the only site with fewer crossings at dusk. Check whether")
            line(164, "the morning observation coincided with the first bell. Repeat the")
            line(146, "pair before using these figures in the public walk booklet.")
        pdf.setStrokeColor(ochre)
        pdf.line(44, 86, 496, 86)
        line(58, f"Mira Lind     /     Field methods studio                                      {number}   /   2", 11)
        pdf.showPage()
    pdf.save()


def chimes(name, notes):
    rate = 22050
    with wave.open(str(out / name), "wb") as track:
        track.setparams((1, 2, rate, 0, "NONE", ""))
        for pitch in notes:
            sound = array("h")
            for i in range(rate * 2):
                t = i / rate
                envelope = min(1, t * 9, (2 - t) * 6) * math.exp(-1.6 * t)
                wavelet = math.sin(math.tau * pitch * t) + .28 * math.sin(math.tau * pitch * 2.01 * t)
                sound.append(round(8150 * envelope * wavelet))
            track.writeframes(sound.tobytes())


chart()
plate("Tide lines.jpg", ["#E1EDDF", "#9FC8C1", "#367E82", "#16465B"], 1.8)
plate("Clay proof.webp", ["#FFEAC6", "#EEAD76", "#BE593F", "#762F43"], 4.7)
plate("Evening.png", ["#F6E2EE", "#BFB5DF", "#7A72A7", "#3A385C"], 0.3)
plate("One colour.gif", [paper, ink, ink, ink], 2.1)
plate("Fog bank.avif", ["#ECF4F4", "#BBD0D1", "#98B5B8", "#70888B"], 5.2)
handout()
chimes("Jetty bells.wav", [330, 495, 660, 440, 495, 330, 247, 330])
chimes("Downstream.wav", [392, 330, 294, 196, 247, 196])
