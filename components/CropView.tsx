import React, { useState, useRef, useEffect } from 'react';
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import { Check, RotateCw, Sparkles, AlertCircle, Camera } from 'lucide-react';
import { getCroppedImg } from '../utils/canvasUtils';
import { detectCardBoundaries } from '../services/geminiService';
import { DetectedRect } from '../types';

interface CropViewProps {
  imageSrc: string;
  initialCrop?: DetectedRect; // New prop for OpenCV rect
  onConfirm: (croppedImage: string) => void;
  onCancel: () => void;
}

export const CropView: React.FC<CropViewProps> = ({ imageSrc, initialCrop, onConfirm, onCancel }) => {
  const [imgSrc, setImgSrc] = useState(imageSrc);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [rotation, setRotation] = useState(0); 
  const [isProcessing, setIsProcessing] = useState(false);
  const [detectionStatus, setDetectionStatus] = useState<'idle' | 'detecting' | 'found' | 'failed'>('idle');
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let active = true;

    // If we already have a detection from the camera (OpenCV), use it!
    if (initialCrop) {
        setDetectionStatus('found');
        setCrop({
            unit: '%',
            x: initialCrop.x,
            y: initialCrop.y,
            width: initialCrop.width,
            height: initialCrop.height
        });
        return;
    }

    // Fallback to Gemini if no initial crop
    const detect = async () => {
      setDetectionStatus('detecting');
      try {
        const bounds = await detectCardBoundaries(imageSrc);
        
        if (active && bounds && imgRef.current) {
          const { xmin, ymin, xmax, ymax } = bounds;
          const width = xmax - xmin;
          const height = ymax - ymin;
          
          if (width > 5 && height > 5 && width < 101 && height < 101) {
            const newCrop: Crop = {
              unit: '%',
              x: Math.max(0, xmin),
              y: Math.max(0, ymin),
              width: Math.min(100 - xmin, width),
              height: Math.min(100 - ymin, height)
            };

            setCrop(newCrop);
            setDetectionStatus('found');
          } else {
             setDetectionStatus('failed');
          }
        } else {
             if (active) setDetectionStatus('failed');
        }
      } catch (e) {
        console.error("Auto-crop failed", e);
        if (active) setDetectionStatus('failed');
      }
    };

    detect();
    return () => { active = false; };
  }, [imageSrc, initialCrop]);

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    
    // If crop is already set (by initialCrop or Gemini effect running fast), update completedCrop pixels
    if (crop) {
       setCompletedCrop({
          unit: 'px',
          x: (crop.x / 100) * width,
          y: (crop.y / 100) * height,
          width: (crop.width / 100) * width,
          height: (crop.height / 100) * height
       });
       return;
    }

    // Default center crop if nothing found yet
    if (detectionStatus === 'idle' || detectionStatus === 'failed') {
      const cropWidthInPercent = 80;
      const aspectCrop = makeAspectCrop(
        {
          unit: '%',
          width: cropWidthInPercent,
        },
        3.5 / 2, 
        width,
        height
      );
      const centeredCrop = centerCrop(aspectCrop, width, height);
      setCrop(centeredCrop);
      setCompletedCrop({
          unit: 'px',
          x: (centeredCrop.x / 100) * width,
          y: (centeredCrop.y / 100) * height,
          width: (centeredCrop.width / 100) * width,
          height: (centeredCrop.height / 100) * height
      });
    }
  }

  const handleRotate90 = async () => {
     setIsProcessing(true);
     try {
       const image = new Image();
       image.src = imgSrc;
       await new Promise((resolve) => { image.onload = resolve; });
       
       const canvas = document.createElement('canvas');
       canvas.width = image.height;
       canvas.height = image.width;
       const ctx = canvas.getContext('2d');
       if (ctx) {
         ctx.translate(canvas.width / 2, canvas.height / 2);
         ctx.rotate(90 * Math.PI / 180);
         ctx.drawImage(image, -image.width / 2, -image.height / 2);
         setImgSrc(canvas.toDataURL());
         setRotation(0); 
         setCrop(undefined); 
         setDetectionStatus('idle'); 
       }
     } catch(e) {
       console.error("Rotation failed", e);
     } finally {
       setIsProcessing(false);
     }
  };

  const handleSave = async () => {
    if (completedCrop && imgRef.current) {
      setIsProcessing(true);
      try {
        const image = imgRef.current;
        const scaleX = image.naturalWidth / image.width;
        const scaleY = image.naturalHeight / image.height;

        const pixelCrop = {
          x: completedCrop.x * scaleX,
          y: completedCrop.y * scaleY,
          width: completedCrop.width * scaleX,
          height: completedCrop.height * scaleY,
        };

        const croppedImage = await getCroppedImg(imgSrc, pixelCrop, rotation);
        onConfirm(croppedImage);
      } catch (e) {
        console.error(e);
        onConfirm(imgSrc); 
      } finally {
        setIsProcessing(false);
      }
    } else {
      onConfirm(imgSrc);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950/80 backdrop-blur-xl text-white z-50 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="p-4 flex items-center justify-between z-10 shrink-0 bg-white/5 border-b border-white/5 backdrop-blur-md">
        <h2 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">Edit Card</h2>
        
        {detectionStatus === 'detecting' && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] uppercase tracking-wider font-medium animate-pulse">
            <Sparkles className="w-3 h-3" />
            Auto-Detecting...
          </div>
        )}
        
        {detectionStatus === 'found' && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] uppercase tracking-wider font-medium animate-in zoom-in duration-300">
            <Check className="w-3 h-3" />
            Card Found
          </div>
        )}

        {detectionStatus === 'failed' && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] uppercase tracking-wider font-medium animate-in zoom-in duration-300">
            <AlertCircle className="w-3 h-3" />
            Manual Crop
          </div>
        )}

        {detectionStatus === 'idle' && (
           <div className="px-3 py-1 rounded-full bg-white/10 border border-white/5 text-[10px] uppercase tracking-wider text-slate-300 font-medium">
             Drag corners
           </div>
        )}
      </div>

      <div className="relative flex-1 bg-black/40 overflow-hidden flex items-center justify-center p-4">
         <div className="relative max-h-full max-w-full shadow-2xl">
            {isProcessing && (
               <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md rounded-lg">
                 <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
               </div>
            )}
            
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              className="max-h-[70vh]"
              style={{ overflow: 'visible' }} 
            >
              <img
                ref={imgRef}
                alt="Crop me"
                src={imgSrc}
                onLoad={onImageLoad}
                style={{ transform: `rotate(${rotation}deg)`, transition: 'transform 0.1s ease-out' }}
                className="max-h-[65vh] w-auto object-contain shadow-2xl"
                crossOrigin="anonymous" 
              />
            </ReactCrop>
         </div>
      </div>

      <div className="p-6 pb-8 bg-slate-950/90 border-t border-white/5 backdrop-blur-xl flex flex-col gap-5 shrink-0">
        <div className="flex items-center gap-4 px-2 py-2 bg-white/5 rounded-2xl border border-white/5">
           <span className="text-[10px] text-emerald-400 font-mono w-8 text-right font-bold">
             {rotation > 0 ? `+${rotation}` : rotation}°
           </span>
           <input 
             type="range" 
             min="-45" 
             max="45" 
             value={rotation} 
             onChange={(e) => setRotation(Number(e.target.value))}
             className="flex-1 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:rounded-full hover:[&::-webkit-slider-thumb]:bg-emerald-400 [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all"
           />
           <button 
             onClick={handleRotate90}
             className="p-2 rounded-xl bg-white/5 hover:bg-emerald-500/20 hover:text-emerald-400 text-slate-400 transition-colors border border-white/5"
             title="Rotate 90°"
           >
             <RotateCw className="w-4 h-4" />
           </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <button 
            onClick={onCancel}
            className="flex-1 py-3.5 bg-white/5 border border-white/10 rounded-2xl text-slate-300 font-medium hover:bg-white/10 transition-colors flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Camera className="w-4 h-4" />
            Retake
          </button>

          <button 
            onClick={handleSave}
            disabled={isProcessing}
            className="flex-1 py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-400 text-black font-bold rounded-2xl hover:shadow-[0_0_20px_rgba(52,211,153,0.3)] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Check className="w-4 h-4" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
};