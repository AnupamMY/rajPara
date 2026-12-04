import { useEffect, useRef, useState } from 'react'
import frames from './buildingFrames.json'

const homeVideo = import.meta.env.BASE_URL + 'assets/home/dayToNight.mp4'

export default function Home() {
 const [videoFailed, setVideoFailed] = useState(false)

 return <main id="main-content" className="tour-stage home-stage" tabIndex={-1}>
  {videoFailed ? <BuildingOrbit /> : <>
   <video className="home-video" src={homeVideo} aria-label="rajPara exterior at night"
    autoPlay muted playsInline loop onError={() => setVideoFailed(true)} />
  </>}
 </main>
}

function BuildingOrbit() {
 const canvasRef = useRef(null)
 const [frame,setFrame] = useState(0)
 const [status,setStatus] = useState('Loading building view...')
 const drag = useRef(null)
 const cache = useRef(new Map())
 const index = ((frame % frames.length) + frames.length) % frames.length

 useEffect(() => {
  const canvas=canvasRef.current
  const context=canvas.getContext('2d')
  let disposed=false
  function draw(image){
   if(disposed) return
   const {width,height}=canvas.getBoundingClientRect()
   const ratio=Math.min(window.devicePixelRatio || 1,2)
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
   context.setTransform(ratio,0,0,ratio,0,0)
   const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight)
   context.clearRect(0,0,width,height)
   context.drawImage(image,(width-image.naturalWidth*scale)/2,(height-image.naturalHeight*scale)/2,image.naturalWidth*scale,image.naturalHeight*scale)
   setStatus('')
  }
  function load(i){
   if(cache.current.has(i)) return cache.current.get(i)
   const image=new Image()
   image.src=import.meta.env.BASE_URL+frames[i]
   cache.current.set(i,image)
   return image
  }
  const image=load(index)
  const paint=()=>draw(image)
  const fail=()=>{if(!disposed) setStatus('This view could not be loaded. Try another angle.')}
  image.addEventListener('load',paint);image.addEventListener('error',fail)
  if(image.complete && image.naturalWidth) paint()
  else if(image.complete) fail()
  else setStatus('Loading building view...')
  const observer=new ResizeObserver(()=>{if(image.naturalWidth) paint()})
  observer.observe(canvas)
  for(const offset of [-2,-1,1,2]) load((index+offset+frames.length)%frames.length)
  for(const key of cache.current.keys()) {
   const distance=Math.min(Math.abs(key-index),frames.length-Math.abs(key-index))
   if(distance>6) cache.current.delete(key)
  }
  return ()=>{disposed=true;observer.disconnect();image.removeEventListener('load',paint);image.removeEventListener('error',fail)}
 },[index])

 return <>
 <canvas ref={canvasRef} className="tour-canvas" role="img" aria-label={`Building exterior, angle ${index+1} of ${frames.length}`}
 onPointerDown={event=>{drag.current={x:event.clientX,frame};event.currentTarget.setPointerCapture(event.pointerId)}}
 onPointerMove={event=>{if(drag.current) setFrame(drag.current.frame+Math.round((drag.current.x-event.clientX)/28))}}
 onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} />
 <div className="tour-vignette" aria-hidden="true"/>
 <header className="tour-heading"><p className="eyebrow">The exterior collection</p><h1>Explore rajPara</h1><p className="tour-subtitle">Drag to explore the building.</p></header>
 {status && <p className="tour-status" role="status">{status}</p>}
 <div className="angle-control"><span className="eyebrow">Building orbit</span><div><button type="button" aria-label="Previous building angle" onClick={()=>setFrame(value=>value-1)}>&larr;</button><span>{String(index+1).padStart(2,'0')} <small>/ {frames.length}</small></span><button type="button" aria-label="Next building angle" onClick={()=>setFrame(value=>value+1)}>&rarr;</button></div><p>Drag to explore</p></div>
 <div className="tour-corner-note">EXTERIOR <span>360 COLLECTION</span></div>
 </>
}
