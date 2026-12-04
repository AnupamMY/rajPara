import { Link } from 'react-router-dom'
import { BRAND } from '../../data/tour'
export default function TourChrome() {
    return (
    <div className="tour-brand-bar">
        <Link viewTransition to="/" className="tour-brand project-brand" aria-label={BRAND.name + ' home'}>
          <img src={import.meta.env.BASE_URL + BRAND.logo.slice(1)} alt={BRAND.name} />
        </Link>
    </div>
)}
