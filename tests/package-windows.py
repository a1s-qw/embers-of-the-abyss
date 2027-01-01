"""Split a tested portable release for transport via a verification branch."""
import pathlib, hashlib, zipfile, json
p=pathlib.Path('portable')
p.mkdir(exist_ok=True)
exe=pathlib.Path('src-tauri/target/release/Embers.exe')
assert exe.read_bytes()[:2]==b'MZ'
with zipfile.ZipFile('Embers-5.2-win64.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    z.write(exe,'Embers.exe')
    z.write('docs/CLIENT_52.md','README.md')
    z.write('dist/THIRD_PARTY_V31.md','THIRD_PARTY_V31.md')
data=pathlib.Path('Embers-4.2-win64.zip').read_bytes()
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest=dict(exe=sha(exe.read_bytes()),zip=sha(data),parts=[])
for i in range(0,len(data),600000):
    chunk=data[i:i+600000]
    name='part-%03d.bin'%(i//600000)
    (p/name).write_bytes(chunk)
    manifest['parts'].append(sha(chunk))
(p/'manifest.json').write_text(json.dumps(manifest))
print('RESULT',len(data),manifest['exe'])
