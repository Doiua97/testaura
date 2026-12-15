"""Exact RGBA comparisons on the same Chromium backend, including both layers and fractional scales."""

from browser import ROOT, prepare
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

script = """async n=>{
 const {presets}=await import('/src/catalog.js');
 const {createRenderer}=await import('/dist/pixel.js');
 const r=createRenderer(), frame={self:true,height:48,scale:1};
 const canvas=document.createElement('canvas');
 canvas.width=320;canvas.height=300;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const hashes={};
 for(const p of presets.filter(p=>p.kind==='pixel')){
   const bytes=new Uint8Array(32*n);
   for(let tick=0;tick<n;tick++){
      const t=(tick+0.001)/30;
      g.resetTransform();g.clearRect(0,0,320,300);
      frame.scale=[1,0.65,1.45,1][tick%4];
      g.setTransform(frame.scale,0,0,frame.scale,160,185);
      r.paint(g,p,t,false,frame);r.paint(g,p,t,true,frame);
      const data=g.getImageData(0,0,320,300).data;
      bytes.set(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),32*tick);
   }
   // Each candidate preserves the scale sequence. One mismatch rules out a lossless short loop.
   const cycles=[12,16,24].filter(k=>n>=2*k && bytes.subarray(32*k).every((v,i)=>v===bytes[i]));
   hashes[p.id]={digest:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))),cycles};
   r.reset();
 }
 return hashes;
}"""
if __name__ == "__main__":
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"]
        )
        results = []
        frames = int(os.getenv("FRAMES", "120"))
        for root in [Path(os.environ["BASELINE"]).resolve(), ROOT]:
            page = prepare(browser, errors, root)
            results.append(page.evaluate(script, frames))
            page.close()
        changes = [k for k in results[0] if results[0][k] != results[1].get(k)]
        assert not changes and not errors, (changes, errors)
        print(
            "PASS",
            frames * len(results[0]),
            "pixel animation frames with identical RGBA",
        )
        if frames >= 48:
            for period in (12, 16, 24):
                matches = [p for p, r in results[1].items() if period in r["cycles"]]
                print("Exact loops in sample", period, matches)
        browser.close()
