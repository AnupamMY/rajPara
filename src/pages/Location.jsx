import LandMarkPanaroma from '../components/location-map/LandMark/LandMarkPanaroma'
export default function Location() { 
    return <main id="main-content" className="location-page" aria-label="Explore the project location" tabIndex={-1}>
        <LandMarkPanaroma placementMode={false} />
        </main> 
    }