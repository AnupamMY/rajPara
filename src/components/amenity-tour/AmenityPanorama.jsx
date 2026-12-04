import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createFlatTour } from '../../lib/flatTour.js';
import { AMENITY_SCENES } from '../../data/amenityTour.js';

export default function AmenityPanorama({ initialIndex, onTour, onState }) {
  const host = useRef(null);
  const latest = useRef({ onTour, onState });
  useEffect(() => { latest.current = { onTour, onState }; });
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let renderer, tour, observer, unsubscribe;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ visible: false });
    const building = new THREE.Mesh(geometry, material);
    try {
      const mount = host.current;
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
      mount.appendChild(renderer.domElement);
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, .1, 1000);
      const render = () => renderer.render(scene, camera);
      const resize = () => { const w = mount.clientWidth || 1, h = mount.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render(); };
      resize(); observer = new ResizeObserver(resize); observer.observe(mount);
      tour = createFlatTour({ scene, camera, renderer, building, panoramaOnly: true,
        floor: { bottom: 0, top: 1 }, flatRect: { x: [-.5,.5], z: [-.5,.5] },
        id: 'rajpara-amenities', title: 'Amenities', rooms: AMENITY_SCENES, startRoom: initialIndex,
        storageKey: 'rajpara-amenity-panorama-pointers-v1', panoFov: 72, textureCacheSize: 3,
        maxTextureSize: window.innerWidth < 700 ? 2048 : 4096, requestRender: render });
      unsubscribe = tour.onChange(state => latest.current.onState(state));
      latest.current.onTour(tour); void tour.open();
    } catch { setError('The 360 viewer could not start. Check that WebGL is available, then try again.'); }
    return () => { unsubscribe?.(); tour?.dispose(); observer?.disconnect(); geometry.dispose(); material.dispose(); renderer?.dispose(); renderer?.domElement.remove(); latest.current.onTour(null); };
  }, [initialIndex, attempt]);
  return <><div className="am-panorama" ref={host} aria-label="Interactive amenities panorama: drag to look around" />
    {error && <div className="am-status" role="alert">{error}<button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Try again</button></div>}</>;
}
