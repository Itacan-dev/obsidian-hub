"""Compose native-scale crops from the Electron review. Run after the before/approved captures."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).parent
approved=root/'approved/dark'
font=ImageFont.truetype('segoeui.ttf',14)
def canvas(size):
    im=Image.new('RGB',size,'#252525')
    return im,ImageDraw.Draw(im)
def text(draw,x,y,value):
    draw.text((x,y),value,font=font,fill='#eeeeee')
im,d=canvas((564,447))
for title,file,rect,xy in [
    ('Document tab and close','desk',(565,0,709,40),(12,32)),
    ('Expanded and collapsed folders','tree',(6,151,192,370),(358,32)),
    ('Task properties','task',(456,385,788,513),(12,105)),
    ('Quick Add destinations','quick-add',(459,441,983,520),(12,302))]:
    x,y=xy;text(d,x,y-23,title)
    im.paste(Image.open(approved/(file+'.png')).crop(rect),xy)
im=im.crop((0,0,564,392))
im.save(root/'production-details.png')
samples=['add','quick-create','new-folder','append','sort','calendar','flag','repeat','description','folder','note','file','dismiss','tab-close','rail-hide','rail-show','closed','open','tree-right','tree-down','period-previous','period-next']
im,d=canvas((652,448))
for col in range(2):
    x=col*325
    for label,offset in [('Intent',10),('Before',143),('Dark',209),('Light',269)]:text(d,x+offset,8,label)
    for row,name in enumerate(samples[col*11:col*11+11]):
        y=37+row*36;text(d,x+10,y+3,{'quick-create':'create note'}.get(name,name))
        for folder,cx in [('before/dark',166),('approved/dark',229),('approved/light',286)]:
            glyph=Image.open(root/folder/('glyph-'+name+'.png'))
            im.paste(glyph,(x+cx-glyph.width//2,y+12-glyph.height//2))
im.save(root/'drawing-comparison.png')
