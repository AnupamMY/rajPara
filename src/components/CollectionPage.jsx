import { useRef, useState } from 'react'

export default function CollectionPage({ collection }) {
 const [selectedId,setSelectedId]=useState(collection.items[0]?.id)
 const [zoom,setZoom]=useState(1)
 const [failed,setFailed]=useState(false)
 const [notice,setNotice]=useState('')
 const [menuOpen,setMenuOpen]=useState(true)
 const viewer=useRef(null)
 const selected=collection.items.find(item=>item.id===selectedId) || collection.items[0]
 const ready=Boolean(selected?.image) && !failed
 const plan=collection.icon==='plans'

 async function fullscreen(){
  try {
   if(document.fullscreenElement) await document.exitFullscreen()
   else await viewer.current.requestFullscreen()
  } catch {setNotice('Fullscreen is unavailable in this browser.')}
 }
 return <main id="main-content" ref={viewer} className={`tour-stage collection-stage ${plan?'is-plan':''}`} tabIndex={-1}>
 <div className="tour-image-stage" style={{overflow:zoom>1?'auto':'hidden'}}>
 {ready ? <img key={selected.id} src={selected.image} alt={selected.alt || selected.title} className="tour-scene-image" style={{width:`${zoom*100}%`,height:`${zoom*100}%`}} onError={()=>setFailed(true)}/> :
 <div className="tour-placeholder"><div className="placeholder-orbit" aria-hidden="true"><span/><span/><span/></div><span className="eyebrow">{plan?'Spatial collection':'Visual collection'}</span><h2>{selected.title}</h2><p>{failed?'This image is unavailable. Please select another view.':'Your next perspective is taking shape.'}</p><span className="placeholder-label">{failed?'Image unavailable':'Project imagery coming soon'}</span></div>}
 </div>
 <div className="tour-vignette" aria-hidden="true"/>
 <header className="tour-heading"><p className="eyebrow">{collection.eyebrow}</p><h1>{collection.title}</h1><p className="tour-subtitle">{selected.title}</p></header>
 <div className="tour-tools" aria-label="View controls">
 {plan && <><button type="button" disabled={!ready || zoom<=1} aria-label="Zoom out" onClick={()=>setZoom(value=>Math.max(1,value-.25))}>−</button><button type="button" disabled={!ready} onClick={()=>setZoom(1)} aria-label="Reset zoom">{Math.round(zoom*100)}%</button><button type="button" disabled={!ready || zoom>=3} aria-label="Zoom in" onClick={()=>setZoom(value=>Math.min(3,value+.25))}>+</button></>}
 <button type="button" onClick={fullscreen} aria-label="Toggle fullscreen">⛶</button>
 </div>
 <aside className={`scene-panel${menuOpen?' is-open':''}`}>
 <button type="button" className="scene-panel-toggle" aria-expanded={menuOpen} aria-controls="scene-list" onClick={()=>setMenuOpen(value=>!value)}><span>{collection.menu}</span><span aria-hidden="true">{menuOpen?'−':'+'}</span></button>
 <nav id="scene-list" aria-label={collection.menu} hidden={!menuOpen}>
 {collection.items.map((item,index)=><button key={item.id} type="button" aria-pressed={selected.id===item.id} onClick={()=>{setSelectedId(item.id);setZoom(1);setFailed(false);setNotice('')}}>
 <span className="scene-number">{String(index+1).padStart(2,'0')}</span>
 {item.image && <img src={item.thumbnail || item.image} alt="" loading="lazy"/>}
 <span>{item.title}</span><span className="scene-indicator" aria-hidden="true"/></button>)}
 </nav></aside>
 <div className="tour-corner-note">{String(collection.items.findIndex(item=>item.id===selected.id)+1).padStart(2,'0')} <span>/ {String(collection.items.length).padStart(2,'0')} VIEWS</span></div>
 {notice && <p className="tour-status" role="status">{notice}</p>}
 </main>
}
