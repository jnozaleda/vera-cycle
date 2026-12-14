import re,base64,mimetypes,pathlib
from pathlib import Path
src=Path('perfil.html').read_text()
src=src.replace("+' · 0'+[2,6,10].indexOf(n+0).toString().replace('2','3').replace('1','2').replace('0','1')","+' · 0'+([2,6,10].indexOf(n)+1)")
assets={a.name:'data:'+mimetypes.guess_type(str(a))[0]+';base64,'+base64.b64encode(a.read_bytes()).decode() for a in Path('assets').glob('*')}
import json
src=src.replace('<script>', '<script>const files='+json.dumps(assets)+';function hydrate(root){root.querySelectorAll("img").forEach(i=>{let p=i.getAttribute("src");if(p.startsWith("assets/"))i.src=files[p.slice(7)]})};new MutationObserver(()=>hydrate(document)).observe(document.body,{childList:true,subtree:true});')
for k,v in assets.items():
 src=src.replace('url(assets/'+k+')','url('+v+')')
Path('Hera-Instagram.html').write_text(src)
