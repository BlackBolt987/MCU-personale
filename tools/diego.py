import asyncio, edge_tts, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import imageio_ffmpeg
os.chdir(Path(__file__).resolve().parents[1])
out=Path('audio/diego')
out.mkdir(exist_ok=True,parents=True)
cache=Path(os.environ.get('DIEGO_CACHE',tempfile.gettempdir()))/'diego-v2'
cache.mkdir(exist_ok=True,parents=True)
manifest=out/'versioni.json'
saved=json.loads(manifest.read_text()) if manifest.exists() else {}
names=json.loads(Path('tools/pronunce.json').read_text(encoding='utf-8-sig'))
lookup={k.casefold():v for k,v in names.items()}
pattern=re.compile(r"(?<!\w)(?:"+'|'.join(map(re.escape,sorted(names,key=len,reverse=True)))+r")(?!\w)",re.I)
sem=asyncio.Semaphore(3)
def prepare(text):
 text=text.replace('**','').replace('â€™',"'").replace('|',', ')
 text=re.sub(r'(?im)^atto +([ivx]+)\b',lambda m:'Atto '+{'i':'primo','ii':'secondo','iii':'terzo','iv':'quarto','v':'quinto'}.get(m[1].lower(),m[1]),text)
 for acronym,voice in [('SHIELD','ScÃ¬ld'),('AIM','Ãˆim'),('MODOK','MÃ²dok'),('HYDRA','ÃŒdra')]:
  text=re.sub(r'(?<!\w)'+r'\.?'.join(acronym)+r'(?!\w)\.?',lambda m:voice+('.' if m[0].endswith('.') and re.match(r'[ \t]*(?:[A-ZÃ€-Ãœ]|\n|$)',text[m.end():]) else ''),text)
 text=pattern.sub(lambda m:lookup[m[0].casefold()],text)
 chunks=[]
 for line in text.splitlines():
  line=re.sub(r'^[-â€¢]\s*','',line.strip()).replace(' â€“ ', ', ').replace(' â€” ', ', ')
  if not line: continue
  if line[-1] not in '.!?â€¦:;':line+='.'
  for sentence in re.split(r'(?<=[.!?â€¦])\s+',line):
   if chunks and len(chunks[-1])+len(sentence)<1050:chunks[-1]+=' '+sentence
   else:chunks.append(sentence)
 return chunks
async def synth(s):
 mp=cache/(hashlib.sha256(s.encode()).hexdigest()+'.mp3')
 if not mp.exists():
  for attempt in range(5):
   try:
    async with sem:
     buf=bytearray()
     async for part in edge_tts.Communicate(s,'it-IT-DiegoNeural',rate='+11%').stream():
      if part['type']=='audio':buf.extend(part['data'])
    if len(buf)<len(s)*115:raise ValueError('Audio incompleto')
    mp.write_bytes(buf)
    break
   except Exception:
    if attempt==4:raise
    await asyncio.sleep(2**attempt)
 return mp.read_bytes()
async def render(f):
 key=f['id']
 assert re.fullmatch('[a-z0-9-]+',key)
 pieces=prepare('\n'.join(filter(None,[f['story'],f.get('credits')])))
 digest=hashlib.sha256(json.dumps(pieces).encode()).hexdigest()[:16]
 path=out/(key+'.mp3')
 if path.exists() and saved.get(key)==digest:return
 data=b''.join([await synth(s) for s in pieces])
 tmp=path.with_suffix('.tmp.mp3')
 tmp.write_bytes(data)
 subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-xerror','-i',tmp,'-f','null','-'],check=True)
 tmp.replace(path)
 saved[key]=digest
 print(key,len(data),flush=True)
async def main():
 films=json.loads(subprocess.check_output(['node','tools/estrai.cjs']))
 if not films:raise RuntimeError('Catalogo vuoto')
 await asyncio.gather(*(render(f) for f in films))
 manifest.write_text(json.dumps(saved,sort_keys=True,indent=2)+'\n')
if __name__=='__main__': asyncio.run(main())
