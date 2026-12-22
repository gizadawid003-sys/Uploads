# robust motion: % of graphic-zone pixels whose bright/dark state flips per 1/10 s (immune to background flicker/gamma)
import subprocess,sys,numpy as np
def load(p,crop,ss=0,t=None,fps=10):
    vf=(f"crop={crop}," if crop else "")+f"fps={fps},scale=180:320,format=gray"
    c=["ffmpeg","-v","error","-ss",str(ss)]+(["-t",str(t)] if t else [])+["-i",p,"-vf",vf,"-f","rawvideo","-"]
    return np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.uint8).reshape(-1,320,180).astype(int)
def rep(n,x):
    g=x[:,109:272]; print(n,"bg median",np.median(g)," frame-mean flicker",round(float(np.abs(np.diff(np.median(g,axis=(1,2)))).mean()),2))
    m=(np.abs(np.diff(g,axis=0))>40).mean((1,2))*100
    s=[m[i:i+10].mean() for i in range(0,len(m),10)]
    run=best=0
    for v in m: run=run+1 if v<.05 else 0; best=max(best,run)
    print(f"   changed px/step {m.mean():.2f}% | first 3s {m[:30].mean():.2f}% | static steps {(m<.05).mean()*100:.0f}% longest {best/10:.1f}s"); print("   "," ".join(f"{v:.1f}" for v in s))
if __name__=="__main__":
    if sys.argv[1]!="-": rep("reference",load(sys.argv[1],"490:872:0:130",1.2,49))
    for p in sys.argv[2:]: rep(p.split('/')[-1],load(p,None))
