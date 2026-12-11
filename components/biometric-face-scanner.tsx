'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  Camera,
  Check,
  Lock,
  ScanFace,
  ShieldCheck,
  X,
} from 'lucide-react'
import { cues, MotionCheck, type Point } from '@/lib/biometrics/scan-geometry'

export type Gesture = 'left' | 'right' | 'blink'

/* ============================================================================
   MediaPipe Face Landmarker (478 3D Landmarks + 52 ARKit Blendshapes)
   + @vladmandic/face-api (128D ResNet-34 Descriptor for Server Verification)
   ============================================================================ */
type MpLandmark = { x: number; y: number; z: number }
type MpCategory = { categoryName: string; score: number }
type MpResult = {
  faceLandmarks?: MpLandmark[][]
  faceBlendshapes?: Array<{ categories: MpCategory[] }>
}
type MpLandmarker = {
  detectForVideo(video: HTMLVideoElement, timestampMs: number): MpResult
  close?: () => void
}
type MpModule = {
  FilesetResolver: { forVisionTasks(wasmPath: string): Promise<unknown> }
  FaceLandmarker: {
    createFromOptions(vision: unknown, options: Record<string, unknown>): Promise<MpLandmarker>
  }
}

type FaceApiFace = {
  detection: { box: { x: number; y: number; width: number; height: number } }
  landmarks: { positions: Point[] }
  descriptor?: Float32Array
}
type FaceApiNet = { loadFromUri(url: string): Promise<void> }
type FaceApi = {
  nets: { tinyFaceDetector: FaceApiNet; faceLandmark68TinyNet: FaceApiNet; faceRecognitionNet: FaceApiNet }
  TinyFaceDetectorOptions: new (options: { inputSize: number; scoreThreshold: number }) => unknown
  detectAllFaces(
    video: HTMLVideoElement,
    options: unknown
  ): {
    withFaceLandmarks(tiny: boolean): PromiseLike<FaceApiFace[]> & {
      withFaceDescriptors(): PromiseLike<FaceApiFace[]>
    }
  }
}

const LOCAL_FACE_API_DIR = '/biometric-demo/face-api-1.7.15'
const CDN_FACE_API_DIR = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model'
const CDN_FACE_API_SCRIPT = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js'
const FACE_API_SRI = 'sha256-AWD3rzqMeM7ORcfsx2U4O610vs/UOLt4fN1iey1vLPY='

const LOCAL_MP_BUNDLE = '/biometric-demo/mediapipe/vision_bundle.mjs'
const LOCAL_MP_WASM = '/biometric-demo/mediapipe/wasm'
const LOCAL_MP_TASK = '/biometric-demo/mediapipe/face_landmarker.task'

const CDN_MP_BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs'
const CDN_MP_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm'
const CDN_MP_TASK =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

let faceApiPromise: Promise<FaceApi> | undefined
let mediaPipePromise: Promise<MpLandmarker | null> | undefined

async function injectScript(src: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = window.setTimeout(() => {
      script.remove()
      reject(new Error('assets'))
    }, 20_000)
    script.crossOrigin = 'anonymous'
    script.integrity = FACE_API_SRI
    script.src = src
    script.onload = () => {
      window.clearTimeout(timeout)
      resolve()
    }
    script.onerror = () => {
      window.clearTimeout(timeout)
      script.remove()
      reject(new Error('assets'))
    }
    document.head.appendChild(script)
  })
}

function loadFaceApi(): Promise<FaceApi> {
  if (!faceApiPromise) {
    faceApiPromise = (async () => {
      const getApi = () => (window as Window & { faceapi?: FaceApi }).faceapi
      let weightsDir = LOCAL_FACE_API_DIR
      if (!getApi()) {
        try {
          await injectScript(`${LOCAL_FACE_API_DIR}/face-api.js`)
        } catch {
          // Hosted deployments (e.g. Vercel) omit `/public/biometric-demo/`; verify same SRI on official CDN
          weightsDir = CDN_FACE_API_DIR
          await injectScript(CDN_FACE_API_SCRIPT)
        }
      } else {
        const probe = await fetch(`${LOCAL_FACE_API_DIR}/tiny_face_detector_model-weights_manifest.json`, {
          method: 'HEAD',
        }).catch(() => null)
        if (!probe?.ok) weightsDir = CDN_FACE_API_DIR
      }
      const api = getApi()
      if (!api?.nets?.faceLandmark68TinyNet) throw new Error('assets')
      await Promise.all([
        api.nets.tinyFaceDetector.loadFromUri(weightsDir),
        api.nets.faceLandmark68TinyNet.loadFromUri(weightsDir),
        api.nets.faceRecognitionNet.loadFromUri(weightsDir),
      ])
      return api
    })().catch((err) => {
      faceApiPromise = undefined
      throw err
    })
  }
  return faceApiPromise
}

function loadMediaPipe(): Promise<MpLandmarker | null> {
  if (!mediaPipePromise) {
    mediaPipePromise = (async () => {
      // MediaPipe WASM prints harmless C++ "INFO: Created TensorFlow Lite XNNPACK delegate" via console.error
      const origError = console.error
      console.error = (...args: unknown[]) => {
        const first = typeof args[0] === 'string' ? args[0] : ''
        if (first.startsWith('INFO:') || first.includes('XNNPACK') || first.includes('absl::InitializeLog')) return
        origError.apply(console, args)
      }
      try {
        let mod: MpModule
        let wasmDir = LOCAL_MP_WASM
        let taskModel = LOCAL_MP_TASK
        try {
          mod = (await import(/* webpackIgnore: true */ LOCAL_MP_BUNDLE)) as MpModule
        } catch {
          mod = (await import(/* webpackIgnore: true */ CDN_MP_BUNDLE)) as MpModule
          wasmDir = CDN_MP_WASM
          taskModel = CDN_MP_TASK
        }
        const vision = await mod.FilesetResolver.forVisionTasks(wasmDir)
        for (const delegate of ['GPU', 'CPU'] as const) {
          try {
            return await mod.FaceLandmarker.createFromOptions(vision, {
              baseOptions: { modelAssetPath: taskModel, delegate },
              runningMode: 'VIDEO',
              numFaces: 2,
              minFaceDetectionConfidence: 0.5,
              minFacePresenceConfidence: 0.5,
              minTrackingConfidence: 0.5,
              outputFaceBlendshapes: true,
              outputFacialTransformationMatrixes: false,
            })
          } catch {
            // Fall through to CPU delegate if GPU WebGL2 is unavailable
          }
        }
        return null
      } catch {
        return null
      } finally {
        console.error = origError
      }
    })()
  }
  return mediaPipePromise
}

/* ============================================================================
   Subtle Apple-Style Synthesized Chime + Mobile Haptic Feedback
   ============================================================================ */
function playChime(ctx: AudioContext | null, kind: 'step' | 'done') {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'done' ? [25, 45, 40] : 22)
    }
    if (!ctx || ctx.state !== 'running') return
    const now = ctx.currentTime
    const freqs = kind === 'done' ? [523.25, 659.25, 1046.5] : [783.99, 1174.66]
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, now + idx * 0.065)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.065)
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.065 + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.065)
      osc.stop(now + idx * 0.065 + 0.26)
    })
  } catch {
    // Non-fatal on muted/restricted devices
  }
}

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

/* ============================================================================
   60-Bar Apple Face ID Portrait Oval Radial Geometry
   SVG viewBox: 320 x 400 | Center: (160, 200) | Oval: rx=104, ry=138
   ============================================================================ */
const TICK_COUNT = 60
const CX = 160
const CY = 200
const RX = 104
const RY = 138

const RADIAL_BARS = Array.from({ length: TICK_COUNT }, (_, idx) => {
  // Angle 0 at 12 o'clock (-PI/2), moving clockwise
  const angle = -Math.PI / 2 + (idx / TICK_COUNT) * Math.PI * 2
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  // Normalized side sector: cos < -0.35 = physical LEFT arc, cos > 0.35 = physical RIGHT arc
  const sector: 'left' | 'right' | 'top' | 'bottom' =
    cos < -0.35 ? 'left' : cos > 0.35 ? 'right' : sin < 0 ? 'top' : 'bottom'
  return { idx, cos, sin, sector, pct: (idx / TICK_COUNT) * 100 }
})

type AlignIssue =
  | 'ok'
  | 'no_face'
  | 'multiple'
  | 'too_far'
  | 'too_close'
  | 'move_left'
  | 'move_right'
  | 'move_up'
  | 'move_down'
  | 'too_dark'
  | 'look_straight'

type ScannerPhase =
  | 'idle'
  | 'loading'
  | 'align'
  | 'left'
  | 'right'
  | 'blink'
  | 'sample'
  | 'done'
  | 'assets'
  | 'camera'
  | 'expired'

type HudState = {
  phase: ScannerPhase
  issue: AlignIssue
  returning: boolean
  turnRatio: number // 0..1 progress into the target turn direction
  progress: number // 0..100 overall
  completedSteps: number // 0..actions.length
  calibrated: boolean
  samples: number // 0..3
  engine: '3d' | 'fallback'
}

const INITIAL_HUD: HudState = {
  phase: 'idle',
  issue: 'no_face',
  returning: false,
  turnRatio: 0,
  progress: 0,
  completedSteps: 0,
  calibrated: false,
  samples: 0,
  engine: '3d',
}

const copy = {
  ar: {
    brand: 'ShieldCode Face ID',
    startTitle: 'المسح البيومتري ثلاثي الأبعاد',
    startSub: 'تتبّع حي لملامح الوجه والحيوية خلال 4 ثوانٍ — دون حفظ أي صورة.',
    startBtn: 'بدء المسح البيومتري',
    retryBtn: 'إعادة المحاولة',
    loadingTitle: 'جارٍ تجهيز محرك المسح ثلاثي الأبعاد…',
    loadingSub: 'تأكّد من السماح بالوصول إلى الكاميرا الأمامية',
    alignTitle: 'ضع وجهك داخل الإطار البيضوي',
    alignSub: 'انظر مباشرة إلى الكاميرا في إضاءة متوازنة',
    no_face: 'وجّه وجهك نحو الكاميرا',
    multiple: 'يظهر أكثر من وجه — يجب وجودك بمفردك فقط',
    too_far: 'اقترب قليلاً من الكاميرا',
    too_close: 'ابتعد قليلاً عن الشاشة',
    move_left: 'حرّك وجهك قليلاً نحو اليسار',
    move_right: 'حرّك وجهك قليلاً نحو اليمين',
    move_up: 'ارفع وجهك قليلاً للأعلى',
    move_down: 'اخفض وجهك قليلاً للأسفل',
    too_dark: 'الإضاءة منخفضة — قرّب الشاشة لتنير وجهك',
    look_straight: 'انظر للأمام مباشرة بعيون مفتوحة',
    leftTitle: 'أدر رأسك ببطء نحو اليسار',
    leftSub: 'اتبع اتجاه السهم حتى يكتمل القوس الأخضر',
    rightTitle: 'أدر رأسك ببطء نحو اليمين',
    rightSub: 'اتبع اتجاه السهم حتى يكتمل القوس الأخضر',
    returnTitle: 'ممتاز! عُد بنظرك إلى المنتصف',
    returnSub: 'أرجع رأسك ببطء للأمام مباشرة',
    blinkTitle: 'ارمش بعينيك رمشة واحدة',
    blinkSub: 'انظر للكاميرا وأغلق عينيك ثم افتحهما بهدوء',
    sampleTitle: 'اثبت لحظة… جارٍ التوثيق',
    sampleSub: 'يتم استخراج بصمة الوجه المشفّرة 128D',
    doneTitle: 'تم التحقق من الحيوية بنجاح',
    doneSub: 'جارٍ مطابقة البصمة المشفّرة على الخادم…',
    assetsTitle: 'ملفات المحرك غير متاحة',
    assetsSub: 'تأكّد من تثبيت ملفات النموذج المحلية قبل التشغيل.',
    cameraTitle: 'تعذّر تشغيل الكاميرا',
    cameraSub: 'اسمح بإذن الكاميرا من إعدادات المتصفح ثم أعد المحاولة.',
    expiredTitle: 'انتهت مهلة جلسة المسح',
    expiredSub: 'أغلق النافذة وابدأ محاولة تحقق جديدة.',
    footer: 'معالجة فورية على جهازك • لا تُحفظ أي صورة أو فيديو لوجهك',
    close: 'إغلاق',
  },
  en: {
    brand: 'ShieldCode Face ID',
    startTitle: '3D Biometric Face Verification',
    startSub: 'Live 4-second liveness & identity scan — zero photos ever stored.',
    startBtn: 'Start biometric scan',
    retryBtn: 'Try again',
    loadingTitle: 'Initializing 3D vision engine…',
    loadingSub: 'Allow front camera access when prompted',
    alignTitle: 'Position your face in the oval',
    alignSub: 'Look straight at the camera with balanced light',
    no_face: 'Face the camera directly',
    multiple: 'Multiple faces detected — only you should be in frame',
    too_far: 'Move a little closer',
    too_close: 'Move slightly back',
    move_left: 'Move your face slightly left',
    move_right: 'Move your face slightly right',
    move_up: 'Raise your face slightly up',
    move_down: 'Lower your face slightly down',
    too_dark: 'Room is dim — hold screen closer for fill light',
    look_straight: 'Look straight ahead with eyes open',
    leftTitle: 'Slowly turn your head left',
    leftSub: 'Follow the arrow until the green arc fills',
    rightTitle: 'Slowly turn your head right',
    rightSub: 'Follow the arrow until the green arc fills',
    returnTitle: 'Great! Look back to the center',
    returnSub: 'Slowly face straight ahead',
    blinkTitle: 'Blink naturally once',
    blinkSub: 'Look straight ahead, close and open your eyes',
    sampleTitle: 'Hold still… finalizing',
    sampleSub: 'Extracting encrypted 128D face signature',
    doneTitle: 'Liveness verified',
    doneSub: 'Matching encrypted signature on server…',
    assetsTitle: 'Vision engine assets missing',
    assetsSub: 'Install local model files before starting.',
    cameraTitle: 'Camera unavailable',
    cameraSub: 'Enable camera permission in your browser and try again.',
    expiredTitle: 'Session expired',
    expiredSub: 'Close and start a fresh verification attempt.',
    footer: 'Processed locally on your device • Zero photos or video stored',
    close: 'Close',
  },
} as const

/* Minimalist Apple/Revolut Motion Glyph displayed calmly ABOVE the oval */
function MotionCoachIcon({
  phase,
  issue,
  returning,
}: {
  phase: ScannerPhase
  issue: AlignIssue
  returning: boolean
}) {
  if (phase === 'done') {
    return (
      <div className="flex size-11 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md shadow-emerald-500/25">
        <Check className="size-6 stroke-[2.8]" />
      </div>
    )
  }

  if (phase === 'left' || phase === 'right') {
    if (returning) {
      return (
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <path d="M8 20 H22 M17 14 L23 20 L17 26" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <animateTransform attributeName="transform" type="translate" values="-3 0; 2 0; -3 0" dur="1s" repeatCount="indefinite" />
          </path>
          <circle cx="32" cy="20" r="5" fill="#10b981" />
          <path d="M56 20 H42 M47 14 L41 20 L47 26" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <animateTransform attributeName="transform" type="translate" values="3 0; -2 0; 3 0" dur="1s" repeatCount="indefinite" />
          </path>
        </svg>
      )
    }
    const isLeft = phase === 'left'
    return (
      <svg viewBox="0 0 88 42" className="h-10 w-20" aria-hidden="true">
        {/* Curved 3D-feel sweep arrow pointing LEFT or RIGHT */}
        {isLeft ? (
          <g>
            <path d="M72 28 Q44 10 18 22" fill="none" stroke="#0d9488" strokeWidth="3.2" strokeLinecap="round" opacity="0.3" />
            <path d="M62 25 Q42 12 16 22" fill="none" stroke="#0d9488" strokeWidth="3.5" strokeLinecap="round">
              <animate attributeName="stroke-dasharray" values="0 80; 64 80; 64 80" dur="1.25s" repeatCount="indefinite" />
            </path>
            <path d="M25 14 L14 22 L26 29" fill="none" stroke="#0d9488" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <animateTransform attributeName="transform" type="translate" values="6 0; -3 0; 6 0" dur="1.25s" repeatCount="indefinite" />
            </path>
          </g>
        ) : (
          <g>
            <path d="M16 28 Q44 10 70 22" fill="none" stroke="#0d9488" strokeWidth="3.2" strokeLinecap="round" opacity="0.3" />
            <path d="M26 25 Q46 12 72 22" fill="none" stroke="#0d9488" strokeWidth="3.5" strokeLinecap="round">
              <animate attributeName="stroke-dasharray" values="0 80; 64 80; 64 80" dur="1.25s" repeatCount="indefinite" />
            </path>
            <path d="M63 14 L74 22 L62 29" fill="none" stroke="#0d9488" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <animateTransform attributeName="transform" type="translate" values="-6 0; 3 0; -6 0" dur="1.25s" repeatCount="indefinite" />
            </path>
          </g>
        )}
      </svg>
    )
  }

  if (phase === 'blink') {
    return (
      <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
        <path d="M10 20 Q32 4 54 20 Q32 36 10 20 Z" fill="none" stroke="#0d9488" strokeWidth="2.8" strokeLinejoin="round">
          <animate
            attributeName="d"
            values="M10 20 Q32 4 54 20 Q32 36 10 20 Z; M10 20 Q32 4 54 20 Q32 36 10 20 Z; M10 20 Q32 21 54 20 Q32 21 10 20 Z; M10 20 Q32 4 54 20 Q32 36 10 20 Z"
            keyTimes="0; 0.45; 0.62; 1"
            dur="1.7s"
            repeatCount="indefinite"
          />
        </path>
        <circle cx="32" cy="20" r="5.5" fill="#0d9488">
          <animate
            attributeName="ry"
            values="5.5; 5.5; 0.5; 5.5"
            keyTimes="0; 0.45; 0.62; 1"
            dur="1.7s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="1; 1; 0.1; 1"
            keyTimes="0; 0.45; 0.62; 1"
            dur="1.7s"
            repeatCount="indefinite"
          />
        </circle>
      </svg>
    )
  }

  if (phase === 'sample') {
    return (
      <div className="flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
        <ShieldCheck className="size-6 animate-pulse" />
      </div>
    )
  }

  if (issue === 'multiple' || phase === 'camera' || phase === 'assets' || phase === 'expired') {
    return (
      <div className="flex size-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-200">
        <AlertTriangle className="size-6" />
      </div>
    )
  }

  return (
    <div className="flex size-11 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-teal-200">
      <ScanFace className="size-6" />
    </div>
  )
}

export function BiometricFaceScanner({
  isAr,
  actions,
  expiresAt,
  onFrames,
  disabled,
}: {
  isAr: boolean
  actions: readonly Gesture[]
  expiresAt: string
  disabled?: boolean
  onFrames: (frames: number[][]) => Promise<void>
}) {
  const t = isAr ? copy.ar : copy.en
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const generation = useRef(0)
  const running = useRef(false)

  const [studioOpen, setStudioOpen] = useState(false)
  const [hud, setHud] = useState<HudState>(INITIAL_HUD)
  const [secondsLeft, setSecondsLeft] = useState(90)

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }

  const closeStudio = () => {
    generation.current++
    running.current = false
    stopCamera()
    setStudioOpen(false)
    setHud((prev) => (prev.phase === 'done' ? prev : INITIAL_HUD))
  }

  // Countdown inside full-screen studio modal
  useEffect(() => {
    if (!studioOpen) return
    const tick = () => {
      const rem = Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000))
      setSecondsLeft(Number.isFinite(rem) ? rem : 0)
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [studioOpen, expiresAt])

  // Lock body scroll when full-screen studio sheet is open
  useEffect(() => {
    if (!studioOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [studioOpen])

  useEffect(
    () => () => {
      generation.current++
      running.current = false
      stopCamera()
      audioCtxRef.current?.close().catch(() => {})
    },
    []
  )

  const startScan = async () => {
    const deadline = Date.parse(expiresAt)
    if (running.current || disabled) return
    if (!Number.isFinite(deadline) || Date.now() >= deadline) {
      setStudioOpen(true)
      setHud({ ...INITIAL_HUD, phase: 'expired' })
      return
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStudioOpen(true)
      setHud({ ...INITIAL_HUD, phase: 'camera' })
      return
    }

    // Unlock subtle chime AudioContext directly inside user gesture
    try {
      const AudioCtor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtor && !audioCtxRef.current) audioCtxRef.current = new AudioCtor()
      if (audioCtxRef.current?.state === 'suspended') void audioCtxRef.current.resume()
    } catch {
      // Optional audio feedback
    }

    setStudioOpen(true)
    running.current = true
    const epoch = ++generation.current
    const alive = () => generation.current === epoch

    setHud({ ...INITIAL_HUD, phase: 'loading', progress: 4 })

    const frames: number[][] = []
    let cameraReady = false
    let missStreak = 0
    let prevStep = 0
    let prevCalibrated = false
    let smoothYaw = 0.5

    const expireTimer = window.setTimeout(() => {
      if (!alive()) return
      generation.current++
      running.current = false
      stopCamera()
      setHud({ ...INITIAL_HUD, phase: 'expired' })
    }, Math.max(0, deadline - Date.now()))

    try {
      // Request portrait-friendly front camera immediately while models warm up in parallel
      const streamPromise = navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 720 },
          height: { ideal: 960 },
        },
      })

      // Kick off 128D recognition net in background while MediaPipe loads fast
      const faceApiBackground = loadFaceApi()
      const [stream, landmarker] = await Promise.all([streamPromise, loadMediaPipe()])

      if (!alive()) {
        stream.getTracks().forEach((tr) => tr.stop())
        return
      }

      // Wait a tick for the modal video element to mount cleanly
      await delay(40)
      const video = videoRef.current
      if (!alive() || !video) {
        stream.getTracks().forEach((tr) => tr.stop())
        return
      }

      streamRef.current = stream
      video.srcObject = stream
      await video.play()
      cameraReady = true

      const use3D = Boolean(landmarker)
      let faceApi: FaceApi | null = use3D ? null : await faceApiBackground
      if (!alive()) return

      const brightCanvas = document.createElement('canvas')
      brightCanvas.width = 20
      brightCanvas.height = 20
      const brightCtx = brightCanvas.getContext('2d', { willReadFrequently: true })

      let motion = new MotionCheck(actions)
      let lastVideoTime = -1
      let lastFaceApiAt = 0

      setHud({ ...INITIAL_HUD, phase: 'align', progress: 8, engine: use3D ? '3d' : 'fallback' })

      // 60 FPS requestAnimationFrame-paced loop for silky Apple Face ID dial responsiveness
      while (alive() && Date.now() < deadline && frames.length < 3) {
        await new Promise<void>((r) => window.requestAnimationFrame(() => r()))
        if (!alive()) return
        if (video.readyState < 2 || video.videoWidth === 0) continue

        const nowMs = performance.now()
        const sampleStage = motion.step >= actions.length

        let faceCount = 0
        let yaw = 0.5
        let ear = 0.34
        let faceWidthRatio = 0.45
        let mirroredCx = 0.5
        let cy = 0.5
        let cropBox = { x: 0, y: 0, w: video.videoWidth, h: video.videoHeight }

        if (use3D && landmarker) {
          if (video.currentTime === lastVideoTime && !sampleStage) continue
          lastVideoTime = video.currentTime

          const res = landmarker.detectForVideo(video, nowMs)
          const detected = res.faceLandmarks ?? []
          faceCount = detected.length

          if (faceCount === 1) {
            const lm = detected[0]
            // Key 3D MediaPipe indices: 1=nose tip, 234=sensor-left cheek, 454=sensor-right cheek, 10=forehead, 152=chin
            const leftCheek = lm[234]
            const rightCheek = lm[454]
            const nose = lm[1]
            const top = lm[10]
            const bottom = lm[152]

            const span = Math.max(0.01, rightCheek.x - leftCheek.x)
            const rawYaw = (nose.x - leftCheek.x) / span
            smoothYaw = smoothYaw * 0.42 + rawYaw * 0.58
            yaw = smoothYaw

            faceWidthRatio = span
            const sensorCx = (leftCheek.x + rightCheek.x) / 2
            mirroredCx = 1 - sensorCx
            cy = (top.y + bottom.y) / 2

            cropBox = {
              x: Math.max(0, Math.floor(leftCheek.x * video.videoWidth)),
              y: Math.max(0, Math.floor(top.y * video.videoHeight)),
              w: Math.max(1, Math.floor(span * video.videoWidth)),
              h: Math.max(1, Math.floor(Math.abs(bottom.y - top.y) * video.videoHeight)),
            }

            // ARKit neural blendshape blink detection (super accurate even with glasses or dim room!)
            const cats = res.faceBlendshapes?.[0]?.categories
            if (cats && cats.length > 0) {
              const bl = cats.find((c) => c.categoryName === 'eyeBlinkLeft')?.score ?? 0
              const br = cats.find((c) => c.categoryName === 'eyeBlinkRight')?.score ?? 0
              const blinkAvg = (bl + br) / 2
              // Smooth mapping into MotionCheck's open/closed ear range
              ear = blinkAvg >= 0.42 ? 0.14 : blinkAvg <= 0.25 ? 0.34 : 0.34 - ((blinkAvg - 0.25) / 0.17) * 0.2
            }
          }
        } else {
          // Graceful fallback if WebGL/MediaPipe wasn't available
          if (!faceApi) faceApi = await faceApiBackground
          if (nowMs - lastFaceApiAt < 45) continue
          lastFaceApiAt = nowMs
          const opts = new faceApi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.42 })
          const found = await faceApi.detectAllFaces(video, opts).withFaceLandmarks(true)
          if (!alive()) return
          faceCount = found.length
          if (faceCount === 1) {
            const f = found[0]
            const b = f.detection.box
            faceWidthRatio = b.width / video.videoWidth
            mirroredCx = 1 - (b.x + b.width / 2) / video.videoWidth
            cy = (b.y + b.height / 2) / video.videoHeight
            cropBox = { x: Math.max(0, Math.floor(b.x)), y: Math.max(0, Math.floor(b.y)), w: Math.max(1, Math.floor(b.width)), h: Math.max(1, Math.floor(b.height)) }
            const look = cues(f.landmarks.positions)
            if (look) {
              smoothYaw = smoothYaw * 0.4 + look.yaw * 0.6
              yaw = smoothYaw
              ear = look.ear
            }
          }
        }

        if (faceCount === 1) {
          // Face-crop brightness check (ignores dark room background)
          let brightness = 120
          if (brightCtx) {
            const cw = Math.min(video.videoWidth - cropBox.x, cropBox.w)
            const ch = Math.min(video.videoHeight - cropBox.y, cropBox.h)
            if (cw > 2 && ch > 2) {
              brightCtx.drawImage(video, cropBox.x, cropBox.y, cw, ch, 0, 0, 20, 20)
              const px = brightCtx.getImageData(0, 0, 20, 20).data
              let sum = 0
              for (let i = 0; i < px.length; i += 4) sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]
              brightness = sum / (px.length / 4)
              px.fill(0)
            }
          }

          let issue: AlignIssue = 'ok'
          if (faceWidthRatio < 0.20) issue = 'too_far'
          else if (faceWidthRatio > 0.88) issue = 'too_close'
          else if (mirroredCx < 0.22) issue = 'move_right'
          else if (mirroredCx > 0.78) issue = 'move_left'
          else if (cy < 0.20) issue = 'move_down'
          else if (cy > 0.80) issue = 'move_up'
          else if (brightness < 20) issue = 'too_dark'

          if (issue === 'ok') {
            missStreak = 0
            motion.read(nowMs, yaw, ear)

            if (motion.calibrated && !prevCalibrated) {
              prevCalibrated = true
              playChime(audioCtxRef.current, 'step')
            }
            if (motion.step > prevStep) {
              prevStep = motion.step
              playChime(audioCtxRef.current, 'step')
            }

            const nowSampling = motion.step >= actions.length
            let phase: ScannerPhase = !motion.calibrated ? 'align' : nowSampling ? 'sample' : (actions[motion.step] ?? 'sample')

            if (!motion.calibrated && (yaw < 0.39 || yaw > 0.61 || ear <= 0.17)) {
              issue = 'look_straight'
            }

            // Compute smooth 0..1 directional progress into current head turn
            let turnRatio = 0
            if (phase === 'left') {
              turnRatio = motion.returningToCenter ? 1 : Math.max(0, Math.min(1, (yaw - 0.5) / 0.13))
            } else if (phase === 'right') {
              turnRatio = motion.returningToCenter ? 1 : Math.max(0, Math.min(1, (0.5 - yaw) / 0.13))
            }

            // Final 128D neural vector extraction once liveness steps pass & user faces forward
            if (nowSampling && nowMs - lastFaceApiAt >= 120) {
              if (yaw >= 0.38 && yaw <= 0.62 && ear > 0.18) {
                lastFaceApiAt = nowMs
                if (!faceApi) faceApi = await faceApiBackground
                if (!alive()) return
                const opts = new faceApi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.32 })
                const res128 = await faceApi.detectAllFaces(video, opts).withFaceLandmarks(true).withFaceDescriptors()
                if (!alive()) {
                  for (const item of res128) item.descriptor?.fill(0)
                  return
                }
                if (res128.length === 1 && res128[0].descriptor?.length === 128) {
                  frames.push(Array.from(res128[0].descriptor))
                }
                for (const item of res128) item.descriptor?.fill(0)
              } else {
                issue = 'look_straight'
              }
            }

            const overallProgress = !motion.calibrated
              ? 12
              : Math.min(
                  98,
                  22 + motion.step * 28 + (motion.returningToCenter ? 14 : turnRatio * 12) + frames.length * 8
                )

            setHud({
              phase,
              issue,
              returning: motion.returningToCenter,
              turnRatio,
              progress: overallProgress,
              completedSteps: motion.step,
              calibrated: motion.calibrated,
              samples: frames.length,
              engine: use3D ? '3d' : 'fallback',
            })
          } else {
            missStreak++
            setHud((prev) => ({ ...prev, issue }))
            if (missStreak >= 18) {
              motion = new MotionCheck(actions)
              prevStep = 0
              prevCalibrated = false
              for (const fr of frames.splice(0)) fr.fill(0)
              setHud({ ...INITIAL_HUD, phase: 'align', issue, progress: 6, engine: use3D ? '3d' : 'fallback' })
            }
          }
        } else {
          const isMultiple = faceCount > 1
          missStreak = isMultiple ? 99 : missStreak + 1
          if (isMultiple || missStreak >= 18) {
            motion = new MotionCheck(actions)
            prevStep = 0
            prevCalibrated = false
            for (const fr of frames.splice(0)) fr.fill(0)
            setHud({
              ...INITIAL_HUD,
              phase: 'align',
              issue: isMultiple ? 'multiple' : 'no_face',
              progress: 0,
              engine: use3D ? '3d' : 'fallback',
            })
          }
        }
      }

      if (!alive()) return
      if (frames.length !== 3) {
        setHud({ ...INITIAL_HUD, phase: 'expired' })
        return
      }

      window.clearTimeout(expireTimer)
      playChime(audioCtxRef.current, 'done')
      setHud((prev) => ({
        ...prev,
        phase: 'done',
        issue: 'ok',
        progress: 100,
        samples: 3,
        completedSteps: actions.length,
      }))
      stopCamera()
      // Let user appreciate the crisp green confirmation checkmark briefly before closing modal
      await delay(550)
      if (!alive()) return
      setStudioOpen(false)
      await onFrames(frames)
    } catch {
      if (alive()) {
        setHud({ ...INITIAL_HUD, phase: cameraReady ? 'camera' : 'assets' })
      }
    } finally {
      window.clearTimeout(expireTimer)
      for (const fr of frames) fr.fill(0)
      if (alive()) {
        stopCamera()
        running.current = false
      }
    }
  }

  // Derive calm, world-class primary title + subtitle
  const { title, subtitle, isWarning, isError } = (() => {
    const p = hud.phase
    if (p === 'loading') return { title: t.loadingTitle, subtitle: t.loadingSub, isWarning: false, isError: false }
    if (p === 'done') return { title: t.doneTitle, subtitle: t.doneSub, isWarning: false, isError: false }
    if (p === 'assets') return { title: t.assetsTitle, subtitle: t.assetsSub, isWarning: false, isError: true }
    if (p === 'camera') return { title: t.cameraTitle, subtitle: t.cameraSub, isWarning: false, isError: true }
    if (p === 'expired') return { title: t.expiredTitle, subtitle: t.expiredSub, isWarning: false, isError: true }
    if (hud.issue === 'multiple') return { title: t.multiple, subtitle: t.alignSub, isWarning: false, isError: true }
    if (hud.issue !== 'ok' && (p === 'align' || hud.issue === 'too_far' || hud.issue === 'too_close' || hud.issue === 'too_dark')) {
      return { title: t[hud.issue], subtitle: t.alignSub, isWarning: true, isError: false }
    }
    if (p === 'left') {
      return hud.returning
        ? { title: t.returnTitle, subtitle: t.returnSub, isWarning: false, isError: false }
        : { title: t.leftTitle, subtitle: t.leftSub, isWarning: false, isError: false }
    }
    if (p === 'right') {
      return hud.returning
        ? { title: t.returnTitle, subtitle: t.returnSub, isWarning: false, isError: false }
        : { title: t.rightTitle, subtitle: t.rightSub, isWarning: false, isError: false }
    }
    if (p === 'blink') return { title: t.blinkTitle, subtitle: t.blinkSub, isWarning: false, isError: false }
    if (p === 'sample') {
      return hud.issue === 'look_straight'
        ? { title: t.look_straight, subtitle: t.sampleSub, isWarning: true, isError: false }
        : { title: t.sampleTitle, subtitle: t.sampleSub, isWarning: false, isError: false }
    }
    return { title: t.alignTitle, subtitle: t.alignSub, isWarning: false, isError: false }
  })()

  const totalDots = actions.length + 2
  const activeDot = hud.phase === 'done' ? totalDots : !hud.calibrated ? 0 : hud.completedSteps + 1

  return (
    <section aria-label={t.startTitle} className="space-y-3">
      {/* Clean Launch Card inside /edahabia or /store */}
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/80 bg-gradient-to-b from-card to-muted/30 p-6 text-center shadow-sm">
        <div className="relative flex size-16 items-center justify-center rounded-2xl bg-teal-500/12 text-teal-600 ring-1 ring-teal-500/25 dark:text-teal-300">
          <ScanFace className="size-8" />
          <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
            <Lock className="size-3.5" />
          </span>
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-foreground">{t.startTitle}</h3>
          <p className="mx-auto max-w-sm text-xs leading-relaxed text-muted-foreground">{t.startSub}</p>
        </div>
        <button
          type="button"
          disabled={disabled || hud.phase === 'expired'}
          onClick={() => void startScan()}
          className="inline-flex min-h-12 w-full max-w-xs touch-manipulation select-none items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition-transform duration-150 hover:bg-teal-500 active:scale-[0.97] disabled:opacity-50"
        >
          <Camera className="size-4" />
          <span>{hud.phase === 'done' ? t.retryBtn : t.startBtn}</span>
        </button>
      </div>

      {/* Full-Screen Luminous Studio Modal Portaled to document.body (fixes Radix Dialog transform clipping in /store!) */}
      {studioOpen && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.brand}
          className="fixed inset-0 z-[9999] flex h-[100dvh] w-full flex-col justify-between overflow-hidden overscroll-none bg-white text-slate-900 select-none"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top))',
            paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {/* 1. Minimalist Top Navigation Bar */}
          <header className="mx-auto flex w-full max-w-md items-center justify-between px-5">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                <ShieldCheck className="size-4" />
              </div>
              <span className="text-sm font-extrabold tracking-tight text-slate-900">{t.brand}</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Calm Step Progress Pills */}
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: totalDots }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx < activeDot
                        ? 'w-4 bg-emerald-500'
                        : idx === activeDot
                        ? 'w-6 bg-teal-600'
                        : 'w-1.5 bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              <span className="font-mono text-xs font-bold tabular-nums text-slate-500" dir="ltr">
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>

              <button
                type="button"
                onClick={closeStudio}
                aria-label={t.close}
                className="flex size-9 touch-manipulation items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-transform duration-150 active:scale-95"
              >
                <X className="size-5" />
              </button>
            </div>
          </header>

          {/* 2. Center Biometric Stage (Calm Coaching Header + Portrait Oval + 60-Bar Dynamic Apple Dial) */}
          <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 px-5">
            {/* Coaching Headline & Animated Vector Motion Glyph */}
            <div className="flex min-h-[104px] flex-col items-center justify-center gap-2 text-center">
              <MotionCoachIcon phase={hud.phase} issue={hud.issue} returning={hud.returning} />
              <h2
                role="status"
                className={`text-xl font-extrabold tracking-tight transition-colors duration-200 sm:text-2xl ${
                  isError ? 'text-rose-600' : isWarning ? 'text-amber-600' : hud.phase === 'done' ? 'text-emerald-600' : 'text-slate-900'
                }`}
              >
                {title}
              </h2>
              <p className="max-w-xs text-xs font-medium leading-relaxed text-slate-500 sm:text-sm">{subtitle}</p>
            </div>

            {/* Portrait Oval Camera Frame Surrounded by 60-Bar Apple Face ID Radial Dial */}
            <div className="relative flex items-center justify-center" style={{ width: 296, height: 372 }}>
              {/* Pure Unobstructed Portrait Video Clipped inside Oval */}
              <div
                className="relative overflow-hidden bg-slate-900 shadow-[0_12px_40px_rgba(15,23,42,0.14)]"
                style={{ width: 208, height: 276, borderRadius: '50% / 50%' }}
              >
                <video
                  ref={videoRef}
                  className="size-full object-cover -scale-x-100"
                  muted
                  playsInline
                  aria-hidden="true"
                />

                {/* Loading Spinner Overlay */}
                {hud.phase === 'loading' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
                    <div className="size-10 animate-spin rounded-full border-[3px] border-teal-400/30 border-t-teal-400" />
                  </div>
                )}

                {/* Crisp Apple Checkmark Completion Overlay */}
                {hud.phase === 'done' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-emerald-500/25 backdrop-blur-[2px]">
                    <div className="flex size-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/40">
                      <Check className="size-11 stroke-[3]" />
                    </div>
                  </div>
                )}
              </div>

              {/* 60-Bar Dynamic Apple Face ID Radial Dial + Directional Edge Chevrons */}
              <svg
                viewBox="0 0 320 400"
                className="pointer-events-none absolute inset-0 size-full"
                aria-hidden="true"
              >
                {/* Thin Inner Framing Halo */}
                <ellipse
                  cx={CX}
                  cy={CY}
                  rx={RX + 3}
                  ry={RY + 3}
                  fill="none"
                  stroke={
                    isError ? '#f43f5e' : isWarning ? '#f59e0b' : hud.phase === 'done' ? '#10b981' : '#e2e8f0'
                  }
                  strokeWidth="2"
                />

                {/* 60 Radial Bars that dynamically grow & illuminate per sector */}
                {RADIAL_BARS.map((bar) => {
                  const isTargetLeft = hud.phase === 'left' && !hud.returning && bar.sector === 'left'
                  const isTargetRight = hud.phase === 'right' && !hud.returning && bar.sector === 'right'
                  const isTargetSector = isTargetLeft || isTargetRight

                  // For active turn sector, fill bars proportionally to live 3D head turnRatio!
                  const sectorLit =
                    isTargetSector &&
                    (hud.turnRatio > 0.15 &&
                      ((isTargetLeft && bar.idx >= 36 && bar.idx <= 54 && (bar.idx - 36) / 18 <= hud.turnRatio) ||
                        (isTargetRight && bar.idx >= 6 && bar.idx <= 24 && (bar.idx - 6) / 18 <= hud.turnRatio)))

                  const globalLit = hud.phase === 'done' || hud.progress > bar.pct
                  const extended = hud.phase === 'done' || sectorLit || (hud.phase === 'sample' && globalLit)

                  const rInner = 11
                  const rOuter = extended ? 24 : isTargetSector ? 19 : 17

                  const x1 = CX + (RX + rInner) * bar.cos
                  const y1 = CY + (RY + rInner) * bar.sin
                  const x2 = CX + (RX + rOuter) * bar.cos
                  const y2 = CY + (RY + rOuter) * bar.sin

                  const stroke = isError
                    ? '#f43f5e'
                    : isWarning
                    ? '#f59e0b'
                    : hud.phase === 'done' || sectorLit || (hud.returning && globalLit)
                    ? '#10b981'
                    : isTargetSector
                    ? '#38bdf8'
                    : globalLit
                    ? '#0d9488'
                    : '#e2e8f0'

                  return (
                    <line
                      key={bar.idx}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={stroke}
                      strokeWidth={extended ? '3.4' : '2.6'}
                      strokeLinecap="round"
                      style={{ transition: 'stroke 120ms ease-out, stroke-width 120ms ease-out' }}
                    />
                  )
                })}

                {/* Crisp Edge Directional Chevrons right beside the oval */}
                {((hud.phase === 'left' && !hud.returning) || hud.issue === 'move_left') && (
                  <g transform="translate(22, 200)">
                    <path d="M12,-14 L0,0 L12,14" fill="none" stroke={hud.issue === 'move_left' ? '#f59e0b' : '#0d9488'} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
                      <animateTransform attributeName="transform" type="translate" values="4 0; -4 0; 4 0" dur="1s" repeatCount="indefinite" />
                    </path>
                  </g>
                )}
                {((hud.phase === 'right' && !hud.returning) || hud.issue === 'move_right') && (
                  <g transform="translate(298, 200)">
                    <path d="M-12,-14 L0,0 L-12,14" fill="none" stroke={hud.issue === 'move_right' ? '#f59e0b' : '#0d9488'} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
                      <animateTransform attributeName="transform" type="translate" values="-4 0; 4 0; -4 0" dur="1s" repeatCount="indefinite" />
                    </path>
                  </g>
                )}
                {hud.issue === 'move_up' && (
                  <g transform="translate(160, 22)">
                    <path d="M-12,10 L0,-2 L12,10" fill="none" stroke="#f59e0b" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
                {hud.issue === 'move_down' && (
                  <g transform="translate(160, 378)">
                    <path d="M-12,-10 L0,2 L12,-10" fill="none" stroke="#f59e0b" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </svg>
            </div>

            {/* Retry button inside studio only on hard camera/asset error */}
            {(hud.phase === 'camera' || hud.phase === 'assets' || hud.phase === 'expired') && (
              <button
                type="button"
                onClick={hud.phase === 'expired' ? closeStudio : () => { running.current = false; void startScan() }}
                className="inline-flex min-h-11 touch-manipulation items-center justify-center rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
              >
                {hud.phase === 'expired' ? t.close : t.retryBtn}
              </button>
            )}
          </main>

          {/* 3. Calm Privacy Trust Footer */}
          <footer className="mx-auto flex w-full max-w-md items-center justify-center gap-2 px-5 text-center text-[11px] font-medium text-slate-400">
            <Lock className="size-3.5 shrink-0 text-teal-600" />
            <span>{t.footer}</span>
          </footer>
        </div>,
        document.body
      )}
    </section>
  )
}
