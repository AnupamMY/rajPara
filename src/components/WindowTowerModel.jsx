import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import TimeOfDayBackground from './TimeOfDayBackground.jsx'
import { WINDOW_BUILDING as B } from '../data/windowFloorShapes'

const LIGHT = {
  day: { sky: '#9cc9df', ambient: 2.4, sun: 3.2, color: '#fff2dd', windows: 0 },
  evening: { sky: '#466b85', ambient: 1.3, sun: 2.1, color: '#ffb674', windows: .2 },
  night: { sky: '#091629', ambient: .65, sun: .7, color: '#a8bcff', windows: .42 },
}

// The camera uses the same 2576 × 1303 reference plane as the floor hit areas.
// Keep it fixed: orbiting would detach those controls from their floors.
export default function WindowTowerModel({ time }) {
  const host = useRef(null)
  const controls = useRef(null)
  const latestTime = useRef(time)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    latestTime.current = time
    controls.current?.setTime(time)
  }, [time])

  useEffect(() => {
    const container = host.current
    let renderer, observer, model, frame = 0, disposed = false
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera()
    const ambient = new THREE.HemisphereLight('#c5d9ef', '#594735', 1.3)
    const sun = new THREE.DirectionalLight('#ffb674', 2.1)
    sun.position.set(-80, 150, 100)
    scene.add(ambient, sun)
    const windowAmount = { value: 0 }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let transitionStart = 0, from, target
    const current = { sky: new THREE.Color(), color: new THREE.Color(), ambient: 0, sun: 0, windows: 0 }

    function draw(now) {
      frame = 0
      if (disposed || !model) return
      const progress = reducedMotion.matches ? 1 : Math.min(1, (now - transitionStart) / 1600)
      const t = progress * progress * (3 - 2 * progress)
      current.sky.copy(from.sky).lerp(target.sky, t)
      current.color.copy(from.color).lerp(target.color, t)
      for (const key of ['ambient', 'sun', 'windows']) current[key] = THREE.MathUtils.lerp(from[key], target[key], t)
      scene.background = current.sky
      ambient.intensity = current.ambient
      sun.intensity = current.sun
      sun.color.copy(current.color)
      windowAmount.value = current.windows
      model.traverse(object => {
        if (!object.isMesh) return
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (material.name === 'shopGlass' || material.name === 'gold') material.emissiveIntensity = current.windows * 3
        }
      })
      renderer.render(scene, camera)
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function setTime(mode, immediate = false) {
      const settings = LIGHT[mode] || LIGHT.evening
      target = { ...settings, sky: new THREE.Color(settings.sky), color: new THREE.Color(settings.color) }
      if (immediate) Object.assign(current, target, { sky: target.sky.clone(), color: target.color.clone() })
      from = { ...current, sky: current.sky.clone(), color: current.color.clone() }
      transitionStart = performance.now() - (immediate ? 1600 : 0)
      requestDraw()
    }
    function disposeModel(object) {
      object.traverse(child => {
        child.geometry?.dispose()
        if (child.material) for (const material of Array.isArray(child.material) ? child.material : [child.material]) material.dispose()
      })
    }
    function contextLost(event) {
      event.preventDefault()
      cancelAnimationFrame(frame)
      setReady(false)
    }
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.15
      renderer.domElement.setAttribute('aria-hidden', 'true')
      renderer.domElement.addEventListener('webglcontextlost', contextLost)
      container.appendChild(renderer.domElement)
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      loader.load(import.meta.env.BASE_URL + 'assets/360View/rajParaTower/rajpara_tower_color.glb', gltf => {
        if (disposed) { disposeModel(gltf.scene); return }
        model = gltf.scene
        model.updateMatrixWorld(true)
        const bounds = new THREE.Box3().setFromObject(model)
        const height = bounds.max.y - bounds.min.y
        const pixelsPerUnit = (1184 - 147) / height
        const facade = model.getObjectByName('frame') || model
        const facadeBounds = new THREE.Box3().setFromObject(facade)
        // Match the shaft width independently of the wider podium and paving.
        const xScale = 370 / ((facadeBounds.max.x - facadeBounds.min.x) * pixelsPerUnit)
        const centerX = (facadeBounds.min.x + facadeBounds.max.x) / 2
        const aligned = new THREE.Group()
        aligned.scale.x = xScale
        aligned.position.set(-centerX * xScale, -bounds.min.y, 0)
        aligned.add(model)
        scene.add(aligned)
        const worldW = B.width / pixelsPerUnit, worldH = B.height / pixelsPerUnit
        camera.left = -1288 / pixelsPerUnit
        camera.right = camera.left + worldW
        camera.top = 1184 / pixelsPerUnit
        camera.bottom = camera.top - worldH
        camera.near = .1
        camera.far = 2000
        camera.position.set(0, 0, 500)
        camera.updateProjectionMatrix()
        model.traverse(object => {
          if (!object.isMesh) return
          object.material.flatShading = true
          if (object.material.name !== 'glass') return
          object.material.onBeforeCompile = shader => {
            shader.uniforms.windowAmount = windowAmount
            shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBuildingPosition;')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBuildingPosition = (modelMatrix * vec4(position, 1.0)).xyz;')
            shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBuildingPosition;\nuniform float windowAmount;')
              .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                vec2 cell = floor(vBuildingPosition.xy / vec2(1.8, 3.05));
                float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
                float lit = 1.0 - smoothstep(windowAmount - 0.015, windowAmount, seed);
                totalEmissiveRadiance += vec3(1.0, 0.48, 0.14) * lit * 1.4;
              `)
          }
        })
        const resize = () => {
          renderer.setSize(container.clientWidth, container.clientHeight, false)
          requestDraw()
        }
        observer = new ResizeObserver(resize)
        observer.observe(container)
        controls.current = { setTime }
        setTime(latestTime.current, true)
        resize()
        // Render before revealing the canvas, preserving the image on load failure.
        renderer.render(scene, camera)
        setReady(true)
      }, undefined, () => { /* Preserve the image fallback if the GLB cannot load. */ })
    } catch {
      // WebGL unavailable: the existing image and floor controls remain usable.
    }
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer?.disconnect()
      controls.current = null
      if (model) disposeModel(model)
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', contextLost)
        renderer.dispose()
        renderer.domElement.remove()
      }
    }
  }, [])

  return <div className={'wfp-model' + (ready ? ' is-ready' : '')}>
    <TimeOfDayBackground time={time} images={{ evening: B.image }} />
    <div ref={host} className="wfp-model-canvas" />
  </div>
}