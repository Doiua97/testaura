from pathlib import Path
import base64,json
p=Path(__file__).parent
ids=['abyss','astral','blood','dragon','ice','time','phoenix','storm','reaper','grove','rider']
data={id:['data:image/webp;base64,'+base64.b64encode((p/'art'/(id+s+'.webp')).read_bytes()).decode('ascii') for s in ('','-name')] for id in ids}
module=(p/'upgrade.js').read_text(encoding='utf-8').replace('/*__TEXTURES__*/null',json.dumps(data,separators=(',',':')))
script=(p/'installer-template.js').read_text(encoding='utf-8').replace('/*__UPGRADE__*/',module)
script=script.replace('/*__PIXEL__*/',(p/'pixel.js').read_text(encoding='utf-8'))
(p.parent/'aura.user.js').write_text(script,encoding='utf-8')
print('Built',p.parent/'aura.user.js',len(script))
