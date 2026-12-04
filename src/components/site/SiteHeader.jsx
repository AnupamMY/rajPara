import { useEffect } from "react";
import { preload } from "react-dom";
import { Link,NavLink,useLocation } from "react-router-dom";
import { SITE } from "../../data/site";


export default function SiteHeader({showGroup = true}){
   const {pathname} = useLocation();
   useEffect(()=>{
    preload("/amenities")
   },[])
   return (
    <>
      <Link viewTransition onPointerEnter={() => preloadPage('/')} onFocus={() => preloadPage('/')} onClick={(event) => preparePageTransition(event, pathname, '/')} className="site-brand" to="/" aria-label="rajPara home">
        <img src={assetUrl(SITE.logo)} alt="" />
      </Link>
      {showGroup && <img className="site-group" src={assetUrl(SITE.groupLogo)} alt="Rajvi Group" />}
      <nav className="site-dock" aria-label="Main navigation">
        <ul className="site-dock__list">
          {NAV_MENU.map((item) => (
            <li key={item.to}>
              <NavLink viewTransition
                to={item.to}
                onPointerEnter={() => preloadPage(item.to)}
                onFocus={() => preloadPage(item.to)}
                onTouchStart={() => preloadPage(item.to)}
                onClick={(event) => preparePageTransition(event, pathname, item.to)}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `site-dock__item${isActive ? ' is-active' : ''}`
                }
              >
                <span className="site-dock__icon" aria-hidden="true" style={{ viewTransitionName: `menu-icon-${item.icon}` }}>
                  <NavIcon name={item.icon} />
                </span>
                <span className="site-dock__label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <PagePager />
    </>
  )
}