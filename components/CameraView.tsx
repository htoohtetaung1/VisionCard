import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Scan, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { DetectedRect } from '../types';

interface CameraViewProps {
  onCapture: (imageData: string, detectedRect?: DetectedRect) => void;
}

export const CameraView: React.FC<CameraViewProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [shutterActive, setShutterActive] = useState(false);
  const [error, setError] = useState<string>('');
  
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
        track.enabled = false;
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = useCallback(async () => {
    stopCamera(); 

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920 }, // Higher quality for OCR
          height: { ideal: 1080 } 
        },
        audio: false,
      });
      
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => console.error("Play error:", e));
        };
      }
    } catch (err) {
      console.error("Camera access denied:", err);
      setError("Camera access denied. Please check permissions.");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera]);

  const handleCapture = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    setShutterActive(true);
    if (navigator.vibrate) navigator.vibrate(50);
    setTimeout(() => setShutterActive(false), 200);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      
      stopCamera();
      
      // Pass null for rect initially, processing happens in App.tsx now
      onCapture(dataUrl); 
    }
  }, [onCapture]);

  const handleGalleryClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          stopCamera();
          onCapture(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="relative h-full w-full bg-black overflow-hidden flex flex-col items-center justify-center">
      <canvas ref={canvasRef} className="hidden" />
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover"
      />

      <input 
        type="file" 
        ref={fileInputRef} 
        accept="image/*" 
        className="hidden" 
        onChange={handleFileChange}
      />

      <div 
        className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-150 ${shutterActive ? 'opacity-90' : 'opacity-0'}`} 
        style={{ zIndex: 60 }}
      />

      {error && (
        <div className="absolute top-20 left-0 w-full flex justify-center z-50">
          <div className="bg-red-500/80 backdrop-blur-xl text-white px-6 py-3 rounded-full text-sm font-medium shadow-lg flex items-center gap-2 border border-red-500/20">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        </div>
      )}

      {/* Glassy Control Bar */}
      <div className="absolute bottom-0 left-0 w-full p-8 pb-[85px] bg-gradient-to-t from-black via-black/60 to-transparent flex justify-center items-center z-20">
         
         <button 
           onClick={handleGalleryClick}
           className="absolute left-10 bottom-[85px] p-3 rounded-2xl bg-white/5 backdrop-blur-2xl border border-white/10 text-white hover:bg-white/20 transition-all active:scale-95 shadow-lg group hover:border-white/30"
         >
           <ImageIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
         </button>

         <button
           onClick={handleCapture}
           className="group relative flex items-center justify-center transition-transform duration-300 active:scale-95"
         >
            <div className="w-16 h-16 rounded-full border border-white/30 transition-all duration-300 bg-white/5 backdrop-blur-md"></div>
            <div className="absolute w-12 h-12 rounded-full transition-all group-active:scale-90 bg-white"></div>
            <Scan className="absolute w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-900" />
         </button>
      </div>
    </div>
  );
};