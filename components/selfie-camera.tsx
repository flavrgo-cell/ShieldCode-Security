'use client'

import React, { useRef, useState, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Camera, RotateCcw, Check, X, Upload, RefreshCw, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

interface SelfieCameraProps {
  onCapture: (imageDataUrl: string) => void
  onCancel: () => void
}

type CameraErrorKind = 'unsupported' | 'denied' | 'not_found' | 'unavailable'

export function SelfieCamera({ onCapture, onCancel }: SelfieCameraProps) {
  const { locale, dir } = useI18n()
  const isAr = locale === 'ar'
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [errorKind, setErrorKind] = useState<CameraErrorKind | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
  }, [])

  const startCamera = useCallback(async () => {
    try {
      setIsLoading(true)
      setErrorKind(null)

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setErrorKind('unsupported')
        return
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      })
      streamRef.current = mediaStream
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (err: unknown) {
      const errorObj = err as { name?: string; message?: string }
      if (errorObj?.name === 'NotAllowedError' || errorObj?.name === 'PermissionDeniedError') {
        setErrorKind('denied')
      } else if (errorObj?.name === 'NotFoundError' || errorObj?.name === 'DevicesNotFoundError') {
        setErrorKind('not_found')
      } else {
        setErrorKind('unavailable')
      }
      console.error('Camera error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    startCamera()
    return () => {
      stopCamera()
    }
  }, [startCamera, stopCamera])

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')

      if (ctx) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0)
        const imageDataUrl = canvas.toDataURL('image/jpeg', 0.8)
        setCapturedImage(imageDataUrl)
        stopCamera()
      }
    }
  }, [stopCamera])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        if (event.target?.result) {
          setCapturedImage(event.target.result as string)
          stopCamera()
          setErrorKind(null)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const retake = useCallback(() => {
    setCapturedImage(null)
    startCamera()
  }, [startCamera])

  const confirmPhoto = useCallback(() => {
    if (capturedImage) {
      onCapture(capturedImage)
    }
  }, [capturedImage, onCapture])

  const errorMessage =
    errorKind === 'unsupported'
      ? isAr
        ? 'الكاميرا غير مدعومة في هذا المتصفح. يمكنك رفع صورة شخصية مباشرة لإتمام التحقق.'
        : 'Camera access is not supported in this browser. Upload a photo directly to complete verification.'
      : errorKind === 'denied'
      ? isAr
        ? 'تم حظر الوصول إلى الكاميرا. اسمح بصلاحية الكاميرا من شريط عنوان المتصفح أو ارفع صورة بدلاً من ذلك.'
        : 'Camera permission was denied. Allow camera access in your browser address bar, or upload a photo instead.'
      : errorKind === 'not_found'
      ? isAr
        ? 'لم يتم العثور على كاميرا متصلة بجهازك. يمكنك رفع صورة شخصية للمتابعة.'
        : 'No camera was detected on this device. Upload a photo directly to continue.'
      : errorKind === 'unavailable'
      ? isAr
        ? 'تعذر تشغيل الكاميرا حالياً. تحقق من عدم استخدامها في تطبيق آخر أو ارفع صورة مباشرة.'
        : 'Unable to start the camera. Check that no other app is using it, or upload a photo instead.'
      : null

  return (
    <div dir={dir} className="flex flex-col items-center gap-4">
      {/* Hidden file input for photo upload fallback */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        aria-label={isAr ? 'رفع صورة شخصية للتحقق' : 'Upload selfie photo for verification'}
        className="hidden"
        onChange={handleFileUpload}
      />

      <div className="relative w-full max-w-md aspect-[4/3] bg-muted rounded-2xl overflow-hidden border border-border">
        {isLoading && !capturedImage && !errorMessage && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        )}

        {errorMessage && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-muted/95 z-10">
            <AlertCircle className="w-10 h-10 text-destructive mb-2" />
            <p className="text-destructive font-bold text-sm mb-1.5 leading-relaxed">{errorMessage}</p>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              {isAr
                ? 'يمكنك المتابعة فوراً برفع صورة واضحة لوجهك من جهازك، أو إعادة محاولة تشغيل الكاميرا.'
                : 'You can continue immediately by uploading a clear face photo from your device, or retry starting the camera.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" variant="outline" className="min-h-[44px] px-4 rounded-xl cursor-pointer" onClick={startCamera}>
                <RefreshCw className="w-3.5 h-3.5 me-1.5" />
                <span>{isAr ? 'إعادة تشغيل الكاميرا' : 'Retry Camera'}</span>
              </Button>
              <Button size="sm" className="min-h-[44px] px-4 rounded-xl cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-3.5 h-3.5 me-1.5" />
                <span>{isAr ? 'رفع صورة من الجهاز' : 'Upload Photo'}</span>
              </Button>
            </div>
          </div>
        )}

        {!capturedImage ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setIsLoading(false)}
            className={cn(
              "w-full h-full object-cover scale-x-[-1] gpu-accelerated",
              (isLoading || !!errorMessage) && "opacity-0"
            )}
          />
        ) : (
          <img
            src={capturedImage}
            alt={isAr ? 'صورة السيلفي الملتقطة للتحقق' : 'Captured selfie for verification'}
            className="w-full h-full object-cover scale-x-[-1] gpu-accelerated"
          />
        )}

        {/* Face guide overlay */}
        {!capturedImage && !errorMessage && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-60 border-2 border-dashed border-primary/50 rounded-full" />
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      <p className="text-sm text-muted-foreground text-center max-w-md leading-relaxed">
        {capturedImage
          ? isAr
            ? 'تأكد من وضوح ملامح الوجه والإضاءة قبل إرسال الصورة لتأكيد الدفع.'
            : 'Check that your face is clearly visible before submitting the photo for payment approval.'
          : isAr
          ? 'ضع وجهك داخل الإطار المنقط والتقط صورة للتحقق من الهوية، أو ارفع صورة من جهازك.'
          : 'Center your face inside the dashed guide and take a photo, or upload an existing photo.'}
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        {!capturedImage ? (
          <>
            <Button variant="outline" className="min-h-[44px] px-4 rounded-xl cursor-pointer" onClick={onCancel}>
              <X className="w-4 h-4 me-2" />
              <span>{isAr ? 'رجوع لطرق الدفع' : 'Back to Payment Methods'}</span>
            </Button>
            <Button variant="secondary" className="min-h-[44px] px-4 rounded-xl cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4 me-2" />
              <span>{isAr ? 'رفع صورة' : 'Upload Photo'}</span>
            </Button>
            <Button className="min-h-[44px] px-5 rounded-xl cursor-pointer" onClick={capturePhoto} disabled={isLoading || !!errorMessage}>
              <Camera className="w-4 h-4 me-2" />
              <span>{isAr ? 'التقاط صورة السيلفي' : 'Take Selfie Photo'}</span>
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" className="min-h-[44px] px-4 rounded-xl cursor-pointer" onClick={retake}>
              <RotateCcw className="w-4 h-4 me-2" />
              <span>{isAr ? 'إلتقاط صورة جديدة' : 'Retake Photo'}</span>
            </Button>
            <Button className="min-h-[44px] px-5 rounded-xl cursor-pointer" onClick={confirmPhoto}>
              <Check className="w-4 h-4 me-2" />
              <span>{isAr ? 'تأكيد الصورة وإرسال الطلب' : 'Confirm Selfie & Submit'}</span>
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
