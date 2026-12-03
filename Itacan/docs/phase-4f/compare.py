"""Derive paired controls, contrast checks and unscaled crops from the fresh runs."""
import csv
import json
import math
from pathlib import Path
import re
from PIL import Image, ImageDraw, ImageFont

base=Path(__file__).resolve().parent
raw=base/'raw'
def load(name):return json.loads((raw/name).read_text('utf8'))
def csv_out(name, rows):
    with (base/name).open('w',encoding='utf8',newline='') as f:
        writer=csv.writer(f,lineterminator='\n');writer.writerows(rows)

# Pair by operation and feature. Some routes have only a related action.
pairs=[
 ('Home route','Home|Home','Home|Home','current route'),
 ('Last document','Home|Last File','Home|Last File','availability differs in the seed'),
 ('Workspace route','Home|Workspace','Home|Workspace','last visited workspace'),
 ('Preset access','Home|Presets','Home|Presets','Hub trailing disclosure'),
 ('Global shortcuts','Home|Overleaf','Home|App shortcuts','individual shortcut vs menu opener'),
 ('Quick Add access','Home|Quick Add','Home|Quick Add','bottom bar'),
 ('Inbox access','Home|Inbox','Home|Inbox','standalone visible count'),
 ('Settings access','Home|Settings','Home|Settings','bottom bar'),
 ('Log progress access','Home|Log progress','Home|Log progress','bottom bar'),
 ('Task creation','Home|Add task','Home|Add task','header icon vs leading icon and label'),
 ('Project creation','Home|New project','Home|New project','header icon vs leading icon and label'),
 ('Return to today','Calendar away|Back to today','Home|Today','visibility/availability follows scroll or calendar period'),
 ('Advance calendar','Calendar away|Next week','Home|Next week','changes displayed period vs appends week'),
 ('Plan entry','Home|Planner','Home|Edit plan','Planner and active Plan editor have different scope'),
 ('Plan completion','Home|Finish Plan','Home|Finish plan','quiet vs framed'),
 ('Task grouping','Home|Group by',None,'standalone has no corresponding task grouping command'),
 ('Expand Tasks','Home|Expand Tasks',None,'standalone has no dashboard panel expansion command'),
 ('Project sorting','Home|Sort projects',None,'standalone uses reorder operations in project context'),
 ('File sorting','Project|Sort by','Project|Sort by','icon-only'),
 ('Create note','Project|Create item in selected folder','Project|New note','chooser vs direct tool'),
 ('Create folder','Project|Create item in selected folder','Project|New folder','chooser vs direct tool'),
 ('Attach resource',None,'Project|Attach Resource folder','no same-place trigger observed in mounted Hub Project'),
 ('File menu delete','File menu|Delete','File menu|Delete','context menu item'),
 ('Rail visibility','Desk|Close folder bar','Desk|Hide workspace rail','available hide action'),
 ('Document close','Desk|Cerrar','Desk|~tab-close','host close wrapper vs separate application button'),
 ('Save document',None,'Document editing|Save','Obsidian uses host persistence'),
 ('Task property','Task editing|Set importance','Task editor|Set importance','full-width disclosure'),
 ('Start removal','Task editing|Delete task','Task editor|Delete task','opens confirmation'),
 ('Task cancel','Task editing|Cancel','Task editor|Cancel','footer'),
 ('Task save','Task editing|Save','Task editor|Save','footer'),
 ('Confirm removal','Confirmation|Remove','Destructive confirmation|Delete','analogous confirmation, different records'),
 ('Capture note tile','Quick Add|Create note...','Quick Add|Create note…','empty composer, disabled'),
 ('Capture files','Quick Add|Choose files','Quick Add|Choose files','full width'),
 ('Capture send','Quick Add|Send to Inbox','Quick Add|Send to Inbox','empty composer, disabled'),
 ('Report save','Log progress|Save progress','Log progress|Save progress','no edited rating'),
 ('Statistics access',None,'Home|Statistics','Hub separate access through Settings'),
 ('Break Oath confirmation',None,'Break Oath confirmation|Break Oath','Hub source-backed status flow; prerequisite window only in fixture'),
]
def find(views,key):
    if key is None:return
    view,name=key.split('|')
    for b in views[view]['controls']:
        if name in (b.get('axName'),b['text'],b['label']) or name.startswith('~') and name[1:] in b['cls'].split():return b
    raise KeyError(key)
def cells(views,key):
    if key is None:return ['']*6
    b=find(views,key)
    return [key,b.get('axName'),str(b['rect'][2:]),b['background'],b['foreground'],b['disabled']]
p=[['operation','scheme','Hub view|lookup','Hub AX name','Hub target px','Hub background','Hub foreground','Hub disabled','Itacan view|lookup','Itacan AX name','Itacan target px','Itacan background','Itacan foreground','Itacan disabled','relationship']]
def lum(rgb):
    vals=[int(s)/255 for s in re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)',rgb).groups()]
    return sum(k*(x/12.92 if x<=0.04045 else ((x+.055)/1.055)**2.4) for x,k in zip(vals,(.2126,.7152,.0722)))
def ratio(fg,bg):
    a,b=sorted([lum(fg),lum(bg)]);return round((b+.05)/(a+.05),3)
contrast=[['scheme','view','AX name','condition','pair','foreground','effective background','ratio','threshold','result']]
def check(theme,view,name,state,pair,fg,bg,threshold):
    value=ratio(fg,bg)
    contrast.append([theme,view,name,state,pair,fg,bg,value,threshold,'pass' if value>=threshold else 'review'])
states=[['implementation','scheme','view','evidence','name','state','foreground','background','backing','focus_colour','outline_width','outline_offset','pseudo_surface']]
widths=[['scheme','viewport_width','viewport_height','text_size','footer_width','peer_gap','allocation','button','width','height','top','center_hit','inside_viewport']]
for scheme in ['dark','light']:
    standalone=load('standalone-'+scheme+'.json')
    sv={s['view']:s for s in standalone['samples']}
    prefix='light-' if scheme=='light' else ''
    hv={s['view']:s for s in load(prefix+'prototype.json')['samples']+load(prefix+'prototype-windows.json')}
    for side,views in [('Hub',hv),('Itacan',sv)]:
        for view,sample in views.items():
            for control in sample['controls']:
                for state,values in control.get('forced',{}).items():
                    evidence='isolated window' if side=='Hub' and sample.get('mounted') else 'mounted production'
                    states.append([side,scheme,view,evidence,control.get('axName') or control['label'] or control['text'],state,*values])
    for trial in standalone['widthTrials']:
        for policy in ['intrinsic','equal']:
            for button in trial[policy]:
                widths.append([scheme,*trial['viewport'],trial['textSize'],trial['width'],trial['gap'],policy,button['text'],button['width'],button['height'],button['top'],button['hit'],button['visible']])
    for title,h,a,comment in pairs:p.append([title,scheme,*cells(hv,h),*cells(sv,a),comment])
    for key in ['Home|Add task','Home|App shortcuts','Home|Reports','Task editor|Save','Destructive confirmation|Delete','Break Oath confirmation|Keep Oath','Break Oath confirmation|Break Oath','Saved Compact Extra large Blue|Add task']:
        b=find(sv,key)
        assert not b['disabled'] and b['opacity']=='1',key
        for state,(fg,_,bg,ring,_,_,_) in b['forced'].items():
            check(scheme,*key.split('|'),state,'text',fg,bg,4.5)
            if 'Focus' in state:check(scheme,*key.split('|'),state,'inset focus',ring,bg,3)
    for pref in standalone['preferenceChecks']:
        for b in pref['controls']:
            if b['disabled'] or not b['surfaces']:continue
            bg=b['surfaces'][0][0]
            key=' / '.join(pref[s] for s in ['density','textSize','accent'])
            check(scheme,'Task editor',b['axName'],key,'glyph' if b['axName']=='Close dialog' else 'text',b['foreground'],bg,3 if b['axName']=='Close dialog' else 4.5)

    # Crops use original screen coordinates and unchanged source pixels.
    def crop(file,views,keys):
        rectangles=[find(views,k)['rect'] for k in keys]
        box=(math.floor(min(r[0] for r in rectangles))-6,math.floor(min(r[1] for r in rectangles))-5,
             math.ceil(max(r[0]+r[2] for r in rectangles))+6,math.ceil(max(r[1]+r[3] for r in rectangles))+5)
        with Image.open(raw/file) as image:return image.crop(box).convert('RGB')
    images=[
        (crop(prefix+'hub-home.png',hv,['Home|Add task']),crop(scheme+'-home.png',sv,['Home|Add task'])),
        (crop(prefix+'hub-task.png',hv,['Task editing|Delete task','Task editing|Save']),crop(scheme+'-task.png',sv,['Task editor|Delete task','Task editor|Save']))]
    sheet=Image.new('RGB',(740,210),'#f4f4f4')
    draw=ImageDraw.Draw(sheet)
    font=ImageFont.truetype('segoeui.ttf',15)
    for x,label in [(12,'Obsidian Hub'),(377,'Standalone Itacan')]:draw.text((x,8),label,font=font,fill='#222222')
    for y,descr,(left,right) in zip((37,119),('Dashboard · Add task','Task editor · footer'),images):
        draw.text((12,y),descr,font=font,fill='#474747');sheet.paste(left,(12,y+23));sheet.paste(right,(377,y+23))
    sheet.save(base/('comparison-'+scheme+'.png'))
csv_out('paired-controls.csv',p)
csv_out('contrast.csv',contrast)
csv_out('state-paint.csv',states)
csv_out('footer-widths.csv',widths)
