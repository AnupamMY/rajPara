import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { gsap } from 'gsap'
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function PanoramaView({ src, label, autoRotate = false, onReady }) {
    const mount = useRef(null), engine = useRef(null)
    const options = useRef({ autoRotate, onReady }); options.current = { autoRotate, onReady }
    const [state, setState] = useState({ src, status: 'loading' })
    const [attempt, setAttempt] = useState(0)
    useEffect(() => {
        const host = mount.current
        let renderer
        try { 
            renderer = new THREE.WebGLRenderer({
                 antialias: true 
                }) 
            } 
        catch { 
            setState({ src: null, status: 'unsupported' }); 
            return 
        }
        
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; host.appendChild(renderer.domElement)
        const scene = new THREE.Scene(); 
        scene.background = new THREE.Color('#101c2c')
        const camera = new THREE.PerspectiveCamera(75, 1, .01, 100);
        camera.position.set(0, 0, .1)
        const controls = new OrbitControls(camera, renderer.domElement)
        controls.enablePan = false; 
        controls.enableZoom = false; 
        controls.rotateSpeed = -.25; 
        controls.enableDamping = !reduce(); 
        controls.dampingFactor = .065; 
        controls.minPolarAngle = .35; 
        controls.maxPolarAngle = Math.PI - .35
        const geometry = new THREE.SphereGeometry(50, 64, 32); 
        geometry.scale(-1, 1, 1)
        const material = new THREE.MeshBasicMaterial({ color: 0xffffff })
        const mesh = new THREE.Mesh(geometry, material);
        mesh.visible = false;
        scene.add(mesh)
        const render = () => renderer.render(scene, camera)
        controls.addEventListener('change', render)
        let frame = 0, interacting = false, resumeAt = 0, lastTime = performance.now()
        controls.autoRotateSpeed = .35
        const tick = () => { const now = performance.now(); const delta = Math.min((now - lastTime) / 1000, .05); lastTime = now;
        controls.autoRotate = options.current.autoRotate && mesh.visible && !interacting && now >= resumeAt && !reduce(); controls.update(delta);
        frame = requestAnimationFrame(tick) }
        frame = requestAnimationFrame(tick)
        const observer = new ResizeObserver(() => { 
            const { width, height } = host.getBoundingClientRect();
            renderer.setSize(width, height); 
            camera.aspect = width / Math.max(height, 1); 
            camera.updateProjectionMatrix(); render() 
        }); 
        observer.observe(host)
        let zoomTween, turnTween
        const zoom = delta => { 
            zoomTween?.kill(); 
            zoomTween = gsap.to(camera, { 
                fov: THREE.MathUtils.clamp(camera.fov + delta, 40, 90), 
                duration: reduce() ? 0 : .65, 
                ease: 'power3.out', 
                onUpdate: () => { 
                    camera.updateProjectionMatrix(); render() 
                } 
            }) 
        }
        const turn = direction => { 
            turnTween?.kill();
            const start = camera.position.clone();
            const angle = { value: 0 }; 
            turnTween = gsap.to(angle, { 
                value: direction * .3, 
                duration: reduce() ? 0 : .8, ease: 'power3.out', 
                onUpdate: () => { camera.position.copy(start).applyAxisAngle(new THREE.Vector3(0, 1, 0),
                    angle.value); 
                    controls.update(); 
                    render() 
                } 
            }) 
        }
        const stopTurn = () => { turnTween?.kill(); interacting = true }; controls.addEventListener('start', stopTurn)
        controls.addEventListener('end', () => { interacting = false; resumeAt = performance.now() + 1800 })
        const wheel = event => { event.preventDefault(); zoom(Math.sign(event.deltaY) * 4) }; host.addEventListener('wheel', wheel, { passive: false })
        const current = { renderer, camera, scene, geometry, controls, material, mesh, render, zoom, turn, cancelTransition: null }; engine.current = current
        return () => { engine.current = null; current.cancelTransition?.(); zoomTween?.kill(); turnTween?.kill(); cancelAnimationFrame(frame); observer.disconnect(); host.removeEventListener('wheel', wheel); controls.dispose(); material.map?.dispose(); material.dispose(); geometry.dispose(); renderer.dispose(); renderer.domElement.remove() }
    }, [])

    useEffect(() => {
        const current = engine.current
        if (!current) return
        let disposed = false, cancelFade = null
        const image = new Image()
        image.onload = () => {
            if (disposed) return
            try {
                const width = Math.min(image.naturalWidth, 4096, current.renderer.capabilities.maxTextureSize)
                const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = Math.round(image.naturalHeight * width / image.naturalWidth); canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
                const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace
                if (!current.mesh.visible || reduce()) {
                    current.material.map?.dispose(); current.material.map = texture; current.material.needsUpdate = true; current.mesh.visible = true; current.render()
                } else {
                    const overlayMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false, depthTest: false })
                    const overlay = new THREE.Mesh(current.geometry, overlayMaterial); overlay.renderOrder = 2; current.scene.add(overlay)
                    const finish = () => { const previous = current.material.map; current.material.map = texture; current.material.needsUpdate = true; current.scene.remove(overlay); overlayMaterial.dispose(); previous?.dispose(); current.render(); current.cancelTransition = null; cancelFade = null }
                    const tween = gsap.to(overlayMaterial, { opacity: 1, duration: .7, ease: 'power2.inOut', onUpdate: current.render, onComplete: finish })
                    cancelFade = () => { cancelFade = null; tween.kill(); current.scene.remove(overlay); overlayMaterial.dispose(); texture.dispose(); current.render(); current.cancelTransition = null }
                    current.cancelTransition = cancelFade
                }
                setState({ src, status: 'ready' }); options.current.onReady?.(src); image.onload = null; image.onerror = null; image.src = ''
            } catch { 
                setState({ src, status: 'error' }) 
            }
        }
        image.onerror = () => { if (!disposed) setState({ src, status: 'error' }) }; image.src = src
        return () => { disposed = true; image.onload = null; image.onerror = null; image.src = ''; cancelFade?.() }
    }, [src, attempt])
    
    const status = state.status === 'unsupported' ? 'unsupported' : state.src === src ? state.status : 'loading'
    return <>
    <div className="panorama-mount" ref={mount} role="img" aria-label={label} />
      <div className="panorama-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => engine.current?.zoom(-6)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => engine.current?.zoom(6)}>&minus;</button>
      </div>
      {status !== 'ready' && <div className="panorama-message" role="status">{status === 'loading' ? 'Opening your view...' : status === 'unsupported' ? 'Your browser could not start the 360° viewer.' : 'This view could not be loaded.'}
      {status === 'error' && <button type="button" onClick={() => { setState({ src, status: 'loading' }); 
      setAttempt(value => value + 1) }}>Try again</button>}</div>}</>
}
