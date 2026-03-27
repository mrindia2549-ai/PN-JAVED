import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Lock, 
  Battery, 
  Wifi, 
  Clock, 
  Smartphone,
  AlertOctagon,
  Camera,
  Mic,
  Volume2,
  QrCode,
  Scan,
  Keyboard,
  ArrowRight,
  CheckCircle2,
  Settings,
  RefreshCw,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useWebSocket } from './hooks/useWebSocket';
import { cn } from './lib/utils';

export default function ChildView({ deviceId, onBack }: { deviceId: string; onBack?: () => void }) {
  const [pairedWith, setPairedWith] = useState(() => localStorage.getItem('gs_paired_with') || undefined);
  const { sendMessage, remoteState, isConnected, error: wsError } = useWebSocket('child', deviceId, undefined, pairedWith);
  const [battery, setBattery] = useState(85);
  const [isLocked, setIsLocked] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isScreenActive, setIsScreenActive] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showAlarm, setShowAlarm] = useState(false);
  const [isPaired, setIsPaired] = useState(() => localStorage.getItem('gs_paired') === 'true');
  const [pairingCode, setPairingCode] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [pairingError, setPairingError] = useState('');
  const [isPairing, setIsPairing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLVideoElement>(null);

  // QR Scanner Logic
  useEffect(() => {
    if (!isPaired && isScanning) {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      );

      scanner.render((decodedText) => {
        if (decodedText.startsWith('guardiansync:pair:')) {
          const code = decodedText.split(':')[2];
          handlePair(code);
          scanner.clear();
        }
      }, (error) => {
        // console.warn(error);
      });

      return () => {
        scanner.clear().catch(err => console.error("Failed to clear scanner", err));
      };
    }
  }, [isPaired, isScanning]);

  const handlePair = (code: string) => {
    if (code.length === 6) {
      setIsPairing(true);
      setPairingError('');
      sendMessage({ type: 'pair_request', code });
    } else {
      setPairingError('Invalid code. Please enter 6 digits.');
    }
  };

  // Listen for pairing success
  useEffect(() => {
    const handleSuccess = (e: any) => {
      const parentId = e.detail;
      setIsPaired(true);
      setIsPairing(false);
      setPairedWith(parentId);
      localStorage.setItem('gs_paired', 'true');
      localStorage.setItem('gs_paired_with', parentId);
    };
    window.addEventListener('gs-pair-success', handleSuccess);
    return () => window.removeEventListener('gs-pair-success', handleSuccess);
  }, []);

  // Sync WS error to pairing error
  useEffect(() => {
    if (wsError) {
      setPairingError(wsError);
      setIsPairing(false);
    }
  }, [wsError]);

  const handleUnpair = () => {
    setIsPaired(false);
    setPairedWith(undefined);
    localStorage.removeItem('gs_paired');
    localStorage.removeItem('gs_paired_with');
  };

  // Real-time Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => console.error("Geolocation error", error),
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // Simulate battery drain
  useEffect(() => {
    const interval = setInterval(() => {
      setBattery(prev => Math.max(0, prev - 1));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Sync state to parent
  useEffect(() => {
    const stateUpdate = {
      battery,
      isLocked,
      isCameraActive,
      isMicActive,
      isScreenActive,
      location,
      screenTimeUsed: 45,
      screenTimeLimit: 120,
      notifications: [
        { id: '1', app: 'WhatsApp', content: 'Hey, are you coming to the park?', timestamp: Date.now() },
        { id: '2', app: 'Instagram', content: 'New photo from @friend', timestamp: Date.now() - 500000 },
      ]
    };
    sendMessage({ type: 'update_state', state: stateUpdate });
  }, [battery, isLocked, isCameraActive, isMicActive, isScreenActive, location, sendMessage]);

  // Handle incoming commands
  useEffect(() => {
    const handleCommand = (e: any) => {
      const command = e.detail;
      if (command === 'lock') setIsLocked(true);
      if (command === 'unlock') setIsLocked(false);
      if (command === 'alarm') {
        setShowAlarm(true);
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play();
        setTimeout(() => setShowAlarm(false), 5000);
      }
      if (command === 'start_camera') setIsCameraActive(true);
      if (command === 'stop_camera') setIsCameraActive(false);
      if (command === 'start_mic') setIsMicActive(true);
      if (command === 'stop_mic') setIsMicActive(false);
      if (command === 'start_screen') setIsScreenActive(true);
      if (command === 'stop_screen') setIsScreenActive(false);
      if (command === 'unpair') handleUnpair();
    };

    window.addEventListener('gs-command', handleCommand);
    return () => window.removeEventListener('gs-command', handleCommand);
  }, []);

  // Camera stream
  useEffect(() => {
    if (isCameraActive && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(err => console.error("Camera access denied", err));
    } else if (!isCameraActive && videoRef.current) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
    }
  }, [isCameraActive]);

  // Screen stream
  useEffect(() => {
    if (isScreenActive && screenRef.current) {
      navigator.mediaDevices.getDisplayMedia({ video: true })
        .then(stream => {
          if (screenRef.current) screenRef.current.srcObject = stream;
          stream.getVideoTracks()[0].onended = () => setIsScreenActive(false);
        })
        .catch(err => {
          console.error("Screen access denied", err);
          setIsScreenActive(false);
        });
    } else if (!isScreenActive && screenRef.current) {
      const stream = screenRef.current.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
    }
  }, [isScreenActive]);

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden font-sans">
      {!isConnected && (
        <div className="fixed top-0 left-0 w-full bg-red-600 text-white text-[10px] font-bold py-1 text-center z-[100] animate-pulse">
          CONNECTION LOST - RECONNECTING...
        </div>
      )}
      <AnimatePresence mode="wait">
        {!isPaired ? (
          <motion.div 
            key="pairing"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex-1 flex flex-col items-center justify-center p-8 space-y-8"
          >
            <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-blue-600 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-2xl shadow-blue-600/20">
                <Shield className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Connect to Parent</h1>
              <p className="text-gray-500 max-w-xs mx-auto">Link this device to your parent's account to start protection.</p>
              {onBack && (
                <button 
                  onClick={onBack}
                  className="text-xs font-bold text-blue-500 uppercase tracking-widest hover:underline"
                >
                  Switch App Mode
                </button>
              )}
            </div>

            <div className="w-full max-w-sm bg-[#111] p-8 rounded-[40px] border border-white/5 space-y-8">
              {!isScanning ? (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 text-center">Enter 6-Digit Code</label>
                    <input 
                      type="text" 
                      maxLength={6}
                      value={pairingCode}
                      onChange={(e) => setPairingCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-center text-2xl font-black tracking-[0.5em] focus:border-blue-500 outline-none transition-all placeholder:opacity-20"
                    />
                    {pairingError && <p className="text-xs text-red-500 text-center font-bold">{pairingError}</p>}
                  </div>

                  <button 
                    onClick={() => handlePair(pairingCode)}
                    disabled={pairingCode.length !== 6 || isPairing}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-lg shadow-blue-600/20"
                  >
                    {isPairing ? (
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      >
                        <RefreshCw className="w-5 h-5" />
                      </motion.div>
                    ) : (
                      <ArrowRight className="w-5 h-5" />
                    )}
                    <span>{isPairing ? 'Connecting...' : 'Connect Device'}</span>
                  </button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-white/5"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                      <span className="bg-[#111] px-4 text-gray-600">Or</span>
                    </div>
                  </div>

                  <button 
                    onClick={() => setIsScanning(true)}
                    className="w-full py-4 bg-white/5 hover:bg-white/10 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all border border-white/5"
                  >
                    <Scan className="w-5 h-5" />
                    Scan QR Code
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div id="qr-reader" className="overflow-hidden rounded-2xl border border-white/10 bg-black"></div>
                  <button 
                    onClick={() => setIsScanning(false)}
                    className="w-full py-4 bg-white/5 hover:bg-white/10 rounded-2xl font-bold text-sm transition-all"
                  >
                    Cancel Scanning
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 text-gray-600">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-xs font-medium">End-to-end encrypted connection</span>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col overflow-hidden"
          >
            {/* Status Bar */}
            <div className="px-6 py-2 flex justify-between items-center bg-black/50 backdrop-blur-md z-50">
        <span className="text-sm font-bold">9:41</span>
        <div className="flex items-center gap-3">
          <Wifi className="w-4 h-4" />
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold">{battery}%</span>
            <Battery className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 relative flex flex-col items-center justify-center p-8">
        <AnimatePresence>
          {isLocked ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center text-center p-10"
            >
              <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mb-8">
                <Lock className="w-12 h-12 text-red-500" />
              </div>
              <h2 className="text-3xl font-bold mb-4">Device Locked</h2>
              <p className="text-gray-400 max-w-xs leading-relaxed">
                Your parent has remotely locked this device. Please focus on your offline activities.
              </p>
              <div className="mt-12 p-4 bg-white/5 rounded-2xl border border-white/10 w-full max-w-xs">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-gray-500 uppercase font-bold tracking-widest">Screen Time</span>
                  <span className="text-xs text-blue-400 font-bold">45m / 120m</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 w-[37.5%]" />
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="unlocked"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-md space-y-8"
            >
              <div className="text-center space-y-2 relative">
                <div className="absolute -top-4 -right-4 flex gap-2">
                  <button 
                    onClick={handleUnpair}
                    className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-gray-400 transition-all border border-white/5"
                    title="Unpair Device"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  {onBack && (
                    <button 
                      onClick={onBack}
                      className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-gray-400 transition-all border border-white/5"
                      title="Switch Mode"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="relative mx-auto mb-6 w-24 h-24">
                  <img 
                    src={remoteState.childAvatar || 'https://picsum.photos/seed/child/200'} 
                    alt="Profile" 
                    className="w-full h-full rounded-3xl object-cover border-2 border-blue-500/50"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center border-2 border-black">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                </div>
                <h1 className="text-2xl font-bold">{remoteState.childName || 'Child'}'s Device</h1>
                <p className="text-gray-500">This device is protected by Child App</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#111] p-6 rounded-3xl border border-white/5 flex flex-col items-center text-center">
                  <div className={cn("p-3 rounded-2xl mb-4", isCameraActive ? "bg-red-500/20 text-red-500" : "bg-white/5 text-gray-500")}>
                    <Camera className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest mb-1">Camera</span>
                  <span className="text-sm font-medium">{isCameraActive ? 'Live' : 'Idle'}</span>
                </div>
                <div className="bg-[#111] p-6 rounded-3xl border border-white/5 flex flex-col items-center text-center">
                  <div className={cn("p-3 rounded-2xl mb-4", isScreenActive ? "bg-red-500/20 text-red-500" : "bg-white/5 text-gray-500")}>
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest mb-1">Screen</span>
                  <span className="text-sm font-medium">{isScreenActive ? 'Live' : 'Idle'}</span>
                </div>
              </div>

              {isMicActive && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-3xl flex items-center gap-4"
                >
                  <div className="p-3 bg-orange-500 rounded-2xl animate-pulse">
                    <Mic className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-orange-500">Microphone Active</p>
                    <p className="text-[10px] text-orange-500/70 uppercase tracking-widest font-bold">Remote listening in progress</p>
                  </div>
                </motion.div>
              )}

              {isCameraActive && (
                <div className="rounded-3xl overflow-hidden border-2 border-red-500/50 shadow-2xl shadow-red-500/20 aspect-video bg-gray-900 relative">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1 bg-red-500 rounded-full">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Live Remote Feed</span>
                  </div>
                </div>
              )}

              {isScreenActive && (
                <div className="rounded-3xl overflow-hidden border-2 border-red-500/50 shadow-2xl shadow-red-500/20 aspect-video bg-gray-900 relative">
                  <video ref={screenRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1 bg-red-500 rounded-full">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Live Screen Stream</span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Alarm Overlay */}
        <AnimatePresence>
          {showAlarm && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.5 }}
              className="fixed inset-0 z-[100] bg-red-600 flex flex-col items-center justify-center text-center p-10"
            >
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
                className="w-40 h-40 bg-white rounded-full flex items-center justify-center mb-10 shadow-2xl"
              >
                <Volume2 className="w-20 h-20 text-red-600" />
              </motion.div>
              <h2 className="text-5xl font-black uppercase tracking-tighter mb-4">Loud Signal</h2>
              <p className="text-xl font-bold text-red-100">Your parent is trying to reach you!</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

        {/* Bottom Nav Simulation */}
            <div className="p-6 bg-black/50 backdrop-blur-md flex justify-center gap-12 border-t border-white/5">
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                <Smartphone className="w-6 h-6 text-gray-500" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                <Clock className="w-6 h-6 text-gray-500" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
