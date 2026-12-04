import { NavLink } from 'react-router-dom'
import { TOUR_MENU } from '../../data/tour'
import './FluidCapsuleNavbar.css'
export default function FluidCapsuleNavbar(){
 return <nav className="capsule-nav" aria-label="Main navigation">{TOUR_MENU.map(item=><NavLink viewTransition key={item.to} to={item.to} end={item.to==='/'} aria-label={item.label} className={({isActive})=>'capsule-nav__item'+(isActive?' is-active':'')}><svg className="capsule-nav__icon" viewBox="0 0 24 24" aria-hidden="true"><path d={item.path}/></svg><span className="capsule-nav__label">{item.label}</span></NavLink>)}</nav>
}
