import { useRef, useState } from 'react'
import { Link,useLocation } from 'react-router-dom'
import { BRAND,TOUR_MENU } from '../../data/tour'
export default function TourExperience(){
 const directory=useRef(null), guide=useRef(null)
 const {pathname}=useLocation()
 const [notice,setNotice]=useState('')
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{setNotice('Fullscreen is unavailable in this browser.')}}
 return <>
 <div className="experience-actions">
    {/* <button type="button" onClick={()=>guide.current.showModal()} aria-label="How to explore the tour">
        ?
    </button> */}
    {/* <button type="button" onClick={fullscreen} aria-label="Toggle fullscreen">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>
    </svg>
    </button> */}
    {/* <button type="button" className="explore-trigger" aria-haspopup="dialog" onClick={()=>directory.current.showModal()}>
        Explore 
    <span aria-hidden="true">&#9776;</span>
    </button> */}
  </div>
 


 <dialog ref={directory} className="directory-dialog" aria-labelledby="directory-title"><div className="dialog-topline"><span className="eyebrow">{BRAND.name} / Discover</span><button type="button" onClick={()=>directory.current.close()} aria-label="Close Explore menu">Close &times;</button></div><h2 id="directory-title">Where would you<br/>like to explore?</h2>
 <nav aria-label="Explore the tour">{TOUR_MENU.map((item,index)=><div className="directory-group" key={item.to}><Link viewTransition to={item.to} aria-current={pathname===item.to?'page':undefined} onClick={()=>directory.current.close()}><span>{String(index+1).padStart(2,'0')}</span>
   <div>
    <strong>{item.label}</strong>
    <small>{item.description}</small>
   </div>
   <span aria-hidden="true">&#8599;</span>
   </Link>{item.filters && <div className="directory-filters" aria-label={item.label+' shortcuts'}>{item.filters.map(([label,to])=><Link viewTransition key={to} to={to} onClick={()=>directory.current.close()}>{label}</Link>)}</div>}</div>)}</nav><p className="directory-note">Take your time. Explore at your own pace.</p></dialog>
   <dialog ref={guide} className="guide-dialog" aria-labelledby="guide-title">
    <div className="dialog-topline">
        <span className="eyebrow">A little guidance</span>
        <button type="button" onClick={()=>guide.current.close()} aria-label="Close tour guide">Close &times;</button>
    </div>
    <h2 id="guide-title">Make yourself at home.</h2>
    <ol>
        <li>
            <strong>Find your perspective</strong>
            <p>Drag the building or panorama to look around. Arrow buttons work with the keyboard too.</p>
        </li>
        <li>
            <strong>Choose your outlook</strong>
            <p>In Window Views, select your floor and switch between Day, Evening, and Night.</p>
        </li>
        <li>
            <strong>Discover your space</strong>
            <p>In Plans, choose Typical plans or Unit plans, then select a drawing. Zoom in and scroll to inspect the details.</p>
        </li>
    </ol>
    <button type="button" className="enter-tour" onClick={()=>guide.current.close()}>Continue exploring <span aria-hidden="true">&#8599;</span></button>
  </dialog>
 {notice && <button type="button" className="experience-notice" onClick={()=>setNotice('')}>{notice} &times;</button>}
 </>
}
