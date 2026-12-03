"""Lay out unscaled pixels from matched release captures; all coordinates are CSS pixels at 1x."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
here=Path(__file__).resolve().parent
font=ImageFont.truetype('segoeui.ttf',16)
heading=ImageFont.truetype('segoeuib.ttf',20)
states=[('Active first, inactive neighbors','active-first'),('Inactive hover','inactive-hover'),('Active hover','active-hover'),('Active held','active-held'),('Inactive keyboard focus','inactive-focus'),('Active keyboard focus','active-focus'),('Active middle','active-middle'),('Active last','active-last')]
def source(stage,scheme,file,box=None):
    im=Image.open(here/stage/scheme/(file+'.png')).convert('RGB')
    return im.crop(box) if box else im
def sheet(name,title,rows,columns,scheme):
    bg,fg=('#191920','#f6f5f8') if scheme=='dark' else ('#f5f5f7','#23232a')
    widths=[max(im.width for _,ims in rows for im in [ims[i]]) for i in range(len(columns))]
    height=88+sum(36+max(im.height for im in ims)+20 for _,ims in rows)
    out=Image.new('RGB',(sum(widths)+24*(1+len(columns)),height),bg)
    draw=ImageDraw.Draw(out);draw.text((24,12),title,font=heading,fill=fg);x=24
    for c,w in zip(columns,widths):draw.text((x,49),c,font=font,fill=fg);x+=w+24
    y=88
    for label,images in rows:
        draw.text((24,y),label,font=font,fill=fg);y+=29;x=24
        for im,w in zip(images,widths):
            out.paste(im,(x,y));x+=w+24
        y+=max(im.height for im in images)+27
    out.save(here/name,optimize=True)
for scheme in ['dark','light']:
    cols=['4G baseline','4H implementation']
    rows=[(label,[source(stage,scheme,'state-'+state) for stage in ['before','after']]) for label,state in states]
    sheet('selection-'+scheme+'.png','Joined choices · Classic '+scheme.title(),rows,cols,scheme)
    specs=[('Inbox · two selected, second focused','09-inbox-multi',(12,145,465,281)),('Workspace · two selected, second focused','10-file-selection',(296,114,795,230)),('Plan · pending item with keyboard focus','07-long-pick',None)]
    rows=[(label,[source(stage,scheme,file,box) for stage in ['before','after']]) for label,file,box in specs]
    sheet('objects-'+scheme+'.png','Object selection · Classic '+scheme.title(),rows,cols,scheme)
specs=[('History category','03-history',None),('Workspace file selection','10-file-selection',(296,114,795,230)),('Active search result','11-search',(0,0,635,170)),('Plan membership and new pick','06-plan-picks',(17,236,638,394)),('Inbox multiple selection','09-inbox-multi',(12,145,465,281)),('Separate document modes','13-doc-edit',(501,0,854,38))]
sheet('choice-consumers.png','Production selections · Classic Dark',[(label,[source('after','dark',f,b)]) for label,f,b in specs],['Captured in the standalone application'], 'dark')
