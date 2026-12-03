"""Assemble original-pixel crops from production and laboratory screenshots."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
font = ImageFont.truetype('segoeui.ttf', 15)
def production():
    folder = root/'after/dark'
    entries = [
        ('Task footer', 'task', (0, 462, 560, 548)),
        ('Break this Oath?', 'break-oath', (0, 100, 416, 184)),
        ('Quick Add destinations', 'quick-add', (0, 190, 560, 344)),
        ('Quick Add with files', 'quick-add-mixed', None),
        ('Project file tools', 'file-tools', None),
        ('Document rail toggle', 'rail-toggle', None),
        ('Bottom commands at 380 px', 'bottom-380', None)]
    rows = []
    for label, name, bounds in entries:
        image = Image.open(folder/(name+'.png')).convert('RGB')
        rows.append((label, image.crop(bounds) if bounds else image))
    sheet = Image.new('RGB',(584,sum(36+img.height for _,img in rows)+10),'#202020')
    draw = ImageDraw.Draw(sheet)
    y = 8
    for label,img in rows:
        draw.text((12,y),label,font=font,fill='white')
        sheet.paste(img,(12,y+23));y += img.height+36
    sheet.save(root/'production-details.png')

def appearance(source):
    for theme in ['light','dark']:
        dark = theme == 'dark'
        sheet = Image.new('RGB',(912,256),'#202020' if dark else '#ffffff')
        draw = ImageDraw.Draw(sheet)
        ink = 'white' if dark else '#202020'
        for i,col in enumerate(['Ordinary','Principal','Quiet','Framed destructive','Filled confirmation']):
            x = 132+i*155
            draw.text((x,8),col,font=font,fill=ink)
            for j,state in enumerate(['rest','hover','held','focus']):
                y = 39+j*54
                if i == 0:draw.text((10,y+6),['Rest','Pointer hover','Pointer held','Keyboard focus'][j],font=font,fill=ink)
                sheet.paste(Image.open(source/theme/(str(i)+'-'+state+'.png')).convert('RGB'),(x,y))
        sheet.save(root/('appearance-'+theme+'.png'))

production()
if len(sys.argv)>1:appearance(Path(sys.argv[1]))
