"""Place measured production crops at device scale one. Text above each strip is editorial."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root=Path(__file__).resolve().parent
def font(size):
    try:return ImageFont.truetype('segoeui.ttf',size)
    except OSError:return ImageFont.load_default(size=size)

for scheme in ('light','dark'):
    light=scheme=='light'
    background='#f3f2ef' if light else '#232323'
    ink='#242321' if light else '#eceae6'
    sub='#575653' if light else '#b6b5b1'
    pairs=[
        ('Required Name · empty', 'Name empty',44),
        ('Required Name · populated', 'Name modal',70),
        ('Task description · ordinary textarea', 'Description field',89),
        ('Theme · native select', 'Theme field',44),
        ('Native date and time · default locale', 'Task Start date',84),
        ('Task checkbox · unchecked / checked / focused unchecked / focused checked', None,30),
        ('Workspace search · resting join', 'Resting project seam',50),
        ('Workspace scope · keyboard focus', 'Scope focus 1440 seam',50),
        ('Workspace search · keyboard focus', 'Project search 1440 seam',50),
        ('Roadmap milestone · native date', 'Roadmap milestone date',132),
        ('Roadmap phase · start date', 'Roadmap phase date',135),
    ]
    width=1280
    canvas=Image.new('RGB',(width,84+sum(h+35 for _,_,h in pairs)),background)
    draw=ImageDraw.Draw(canvas)
    draw.text((14,8),'Classic '+scheme.title()+'  /  Input review',font=font(23),fill=ink)
    draw.text((14,48),'Before',font=font(16),fill=sub)
    draw.text((648,48),'Implementation',font=font(16),fill=sub)
    y=80
    for label,name,height in pairs:
        draw.text((14,y),label,font=font(14),fill=ink)
        for side,x in [('before',14),('after',648)]:
            source=root/side/scheme
            if name:
                im=Image.open(source/(name+'.png')).convert('RGB')
                if name=='Name modal':
                    j=json.loads((source/'observations.json').read_text('utf8'))
                    row=next(s for s in j['samples'] if s['view']=='New project')['controls'][0]
                    xx,yy,ww,hh=row['labelBox'];left=round(xx-(1440-im.width)/2);top=round(yy-(900-im.height)/2)
                    im=im.crop((left-2,top-2,left+round(ww)+2,top+round(hh)+3))
                crop=im.crop((0,0,min(620,im.width),min(height,im.height)))
                canvas.paste(crop,(x,y+23))
            else:
                for i,f in enumerate(['checkbox-Theme default-false','checkbox-Theme default-true','task-focused-false','task-focused-true']):
                    im=Image.open(source/(f+'.png'));canvas.paste(im,(x+i*44,y+23))
        y+=height+35
    canvas.save(root/('classic-'+scheme+'.png'))

    gallery=Image.new('RGB',(850,326),background)
    gd=ImageDraw.Draw(gallery)
    gd.text((12,8),'Feature-owned textarea sizes',font=font(19),fill=ink)
    samples=json.loads((root/'after'/scheme/'observations.json').read_text('utf8'))['samples']
    y=42
    for view,title in [('Quick Add','Quick Add'),('Log progress','Progress Report'),('Edit plan','Plan notes')]:
        im=Image.open(root/'after'/scheme/(view+' full.png')).convert('RGB')
        sample=next(s for s in samples if s['view']==view)
        c=next(c for c in sample['controls'] if c['tag']=='textarea')
        x,cy,w,h=c['box'];left=round(x-(1440-im.width)/2);top=round(cy-(900-im.height)/2)
        gd.text((12,y),title+'  /  '+str(round(h))+' px',font=font(14),fill=sub)
        gallery.paste(im.crop((left,top,left+round(w),top+round(h))),(183,y))
        y+=round(h)+25
    gallery.save(root/('specialized-'+scheme+'.png'))
