# dip.py name line:dB ... -> lowers everything except the voice under the given lines
import sys,json,subprocess,numpy as np
n=sys.argv[1]; SR=48000
ld=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
mix=ld(f'out/{n}-audio.wav'); vo=ld(f'public/{n}/vo.wav'); m=min(len(mix),len(vo)); vo=np.pad(vo,((0,max(0,len(mix)-len(vo))),(0,0)))[:len(mix)]
g0=np.sum(mix[:m]*vo[:m])/np.sum(vo[:m]**2); print('voice gain %.3f'%g0); rest=mix-vo
d=json.load(open(f'src/{n}/vo.json')); L={l['id']:l for l in d['lines']}; g=np.ones(len(mix)); r=int(.12*SR)
for a in sys.argv[2:]:
    k,db=a.split(':'); s,e=int(L[k]['start']*SR)-r,int(L[k]['end']*SR)+r; w=np.ones(e-s); w[:r]=np.linspace(0,1,r); w[-r:]=np.linspace(1,0,r); e2=min(e,len(g)); g[s:e2]*=10**(-float(db)*w[:e2-s]/20)
out=(vo+rest*g[:,None]).astype(np.float32)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_f32le',f'out/{n}-audio.wav'],input=out.tobytes(),check=True)
