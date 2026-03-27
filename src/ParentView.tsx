import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  MapPin, 
  Battery, 
  Smartphone, 
  Lock, 
  Unlock, 
  Bell, 
  Camera, 
  Mic, 
  Volume2, 
  Clock, 
  Activity,
  AlertTriangle,
  Settings,
  User,
  Eye,
  QrCode,
  Copy,
  Check,
  LogOut,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useWebSocket } from './hooks/useWebSocket';
import { cn } from './lib/utils';

export default function ParentView({ deviceId, onBack }: { deviceId: string; onBack?: () => void }) {
  const [pairingCode] = useState(() => Math.floor(100000 + Math.random() * 900000).toString());
  const [pairedWith, setPairedWith] = useState(() => localStorage.getItem('gs_paired_with') || undefined);
  const { sendMessage, remoteState, lastNotification, isConnected, error } = useWebSocket('parent', deviceId, pairingCode, pairedWith);
  const [activeTab, setActiveTab] = useState(pairedWith ? 'dashboard' : 'pairing');
  const [childProfile, setChildProfile] = useState({ name: 'Alex', avatar: 'https://picsum.photos/seed/child/200' });

  useEffect(() => {
    if (remoteState.isPaired && remoteState.pairedWith && !pairedWith) {
      setPairedWith(remoteState.pairedWith);
      localStorage.setItem('gs_paired_with', remoteState.pairedWith);
      setActiveTab('dashboard');
      addLog('Device paired successfully!', 'success');
    }
  }, [remoteState.isPaired, remoteState.pairedWith, pairedWith]);
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [eventLog, setEventLog] = useState<{ id: string; msg: string; time: string; type: 'info' | 'alert' | 'success' }[]>([]);
  const [isCopied, setIsCopied] = useState(false);

  const stats = [
    { label: 'Battery', value: `${remoteState.battery || 0}%`, icon: Battery, color: 'text-green-500' },
    { label: 'Screen Time', value: `${remoteState.screenTimeUsed || 0}m / ${remoteState.screenTimeLimit || 0}m`, icon: Clock, color: 'text-blue-500' },
    { label: 'Status', value: remoteState.isLocked ? 'Locked' : 'Active', icon: remoteState.isLocked ? Lock : Unlock, color: remoteState.isLocked ? 'text-red-500' : 'text-emerald-500' },
  ];

  const addLog = (msg: string, type: 'info' | 'alert' | 'success' = 'info') => {
    setEventLog(prev => [{ id: Math.random().toString(36).substr(2, 9), msg, time: new Date().toLocaleTimeString(), type }, ...prev].slice(0, 20));
  };

  useEffect(() => {
    if (isConnected) addLog('Connection established', 'success');
    else addLog('Connection lost', 'alert');
  }, [isConnected]);

  useEffect(() => {
    if (remoteState.isLocked) addLog('Device locked by parent', 'info');
    if (remoteState.battery !== undefined && remoteState.battery <= 15) addLog('Critical battery level detected', 'alert');
  }, [remoteState.isLocked, remoteState.battery]);

  useEffect(() => {
    // Sync profile to child device when it changes
    sendMessage({ type: 'update_state', state: { childName: childProfile.name, childAvatar: childProfile.avatar } });
  }, [childProfile, sendMessage]);

  const handleCommand = (command: any) => {
    sendMessage({ type: 'command', command });
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(pairingCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-blue-500/30">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-20 md:w-64 bg-[#111] border-r border-white/5 flex flex-col z-50">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div className="hidden md:block">
            <span className="font-bold text-lg tracking-tight block leading-none">GuardianSync</span>
            <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Parents App</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-8">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Activity },
            { id: 'tracking', label: 'Live Tracking', icon: MapPin },
            { id: 'monitoring', label: 'Remote Access', icon: Eye },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'pairing', label: 'Pair Device', icon: QrCode },
            { id: 'builder', label: 'Profile Builder', icon: Settings },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-200 group",
                activeTab === item.id 
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" 
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="hidden md:block font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5 space-y-2">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600" />
            <div className="hidden md:block overflow-hidden">
              <p className="text-sm font-medium truncate">Parent Admin</p>
              <p className="text-xs text-gray-500 truncate">javed@guardian.com</p>
            </div>
          </div>
          {onBack && (
            <button 
              onClick={onBack}
              className="w-full flex items-center gap-4 p-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all group"
            >
              <LogOut className="w-5 h-5" />
              <span className="hidden md:block font-medium">Switch App</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="ml-20 md:ml-64 p-8">
        {!isConnected && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center justify-between"
          >
            <div className="flex items-center gap-3 text-red-500">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="font-bold text-sm">Connection Lost. Attempting to reconnect...</span>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="text-xs font-bold uppercase tracking-widest text-red-500 hover:underline"
            >
              Reload Page
            </button>
          </motion.div>
        )}
        <header className="flex justify-between items-center mb-10">
          <div className="flex items-center gap-4">
            <img 
              src={childProfile.avatar} 
              alt="Child Avatar" 
              className="w-16 h-16 rounded-2xl border-2 border-blue-500/50 object-cover"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{childProfile.name}'s Device</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-emerald-500 animate-pulse" : "bg-red-500")} />
                <span className="text-sm text-gray-400">{isConnected ? 'Live Connection' : 'Disconnected'}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => handleCommand(remoteState.isLocked ? 'unlock' : 'lock')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-semibold flex items-center gap-2 transition-all",
                remoteState.isLocked 
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/20" 
                  : "bg-red-600 hover:bg-red-700 shadow-lg shadow-red-600/20"
              )}
            >
              {remoteState.isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {remoteState.isLocked ? 'Unlock Device' : 'Lock Device'}
            </button>
          </div>
        </header>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {stats.map((stat) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#111] p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex justify-between items-start mb-4">
                <div className={cn("p-3 rounded-xl bg-white/5", stat.color)}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Live</span>
              </div>
              <p className="text-gray-400 text-sm font-medium">{stat.label}</p>
              <p className="text-2xl font-bold mt-1">{stat.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Content Area */}
        {activeTab === 'builder' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#111] p-10 rounded-[40px] border border-white/5 max-w-2xl"
          >
            <h2 className="text-2xl font-bold mb-8">Child Profile Builder</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Child's Name</label>
                <input 
                  type="text" 
                  value={childProfile.name}
                  onChange={(e) => setChildProfile(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Avatar URL</label>
                <input 
                  type="text" 
                  value={childProfile.avatar}
                  onChange={(e) => setChildProfile(prev => ({ ...prev, avatar: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div className="pt-4 border-t border-white/5">
                <h3 className="text-sm font-bold text-red-500 uppercase tracking-widest mb-4">Danger Zone</h3>
                <button 
                  onClick={() => {
                    if (window.confirm('Are you sure you want to unpair this device?')) {
                      sendMessage({ type: 'command', command: 'unpair' });
                      setPairedWith(undefined);
                      localStorage.removeItem('gs_paired_with');
                      setActiveTab('pairing');
                      addLog('Device unpaired', 'alert');
                    }
                  }}
                  className="w-full py-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-2xl font-bold transition-all flex items-center justify-center gap-3"
                >
                  <RefreshCw className="w-5 h-5" />
                  Unpair Child Device
                </button>
              </div>
              <div className="pt-4">
                <p className="text-xs text-gray-500 leading-relaxed">
                  Changes made here will be synced instantly to the child's device. 
                  The avatar and name will be displayed on the child's home screen.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'pairing' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto space-y-8"
          >
            <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center mx-auto border border-blue-500/20">
                <QrCode className="w-10 h-10 text-blue-500" />
              </div>
              <h2 className="text-3xl font-bold">Connect New Device</h2>
              <p className="text-gray-500">Scan the QR code or enter the 6-digit code on the child's device to start monitoring.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-[#111] p-8 rounded-3xl border border-white/5 flex flex-col items-center justify-center text-center">
                <div className="p-4 bg-white rounded-2xl mb-6">
                  <QRCodeSVG 
                    value={`guardiansync:pair:${pairingCode}`} 
                    size={180}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Scan QR Code</p>
              </div>

              <div className="bg-[#111] p-8 rounded-3xl border border-white/5 flex flex-col items-center justify-center text-center">
                <div className="text-5xl font-black tracking-tighter text-blue-500 mb-6 font-mono">
                  {pairingCode}
                </div>
                <button 
                  onClick={handleCopyCode}
                  className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/5"
                >
                  {isCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span className="text-sm font-bold">{isCopied ? 'Copied!' : 'Copy Code'}</span>
                </button>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mt-6">Enter Manually</p>
              </div>
            </div>

            <div className="bg-blue-500/5 border border-blue-500/10 p-6 rounded-3xl flex items-start gap-4">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Shield className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <h4 className="font-bold text-blue-400 mb-1">Secure Pairing</h4>
                <p className="text-sm text-blue-400/60 leading-relaxed">
                  This code is unique to your account and will expire in 15 minutes. Ensure you are pairing with a device you physically own.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {(activeTab === 'dashboard' || activeTab === 'tracking' || activeTab === 'monitoring' || activeTab === 'notifications') && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Tracking & Camera */}
          <div className="lg:col-span-2 space-y-8">
            {/* Live Monitoring Panel */}
            <AnimatePresence>
              {(remoteState.isCameraActive || remoteState.isScreenActive || remoteState.isMicActive) && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#111] rounded-3xl border-2 border-blue-500/30 overflow-hidden mb-8 shadow-2xl shadow-blue-500/10"
                >
                  <div className="p-4 bg-blue-500/10 border-b border-blue-500/20 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-xs font-bold uppercase tracking-widest text-blue-400">Live Monitoring Active</span>
                    </div>
                    <div className="flex gap-2">
                      {remoteState.isCameraActive && <Camera className="w-4 h-4 text-purple-400" />}
                      {remoteState.isScreenActive && <Smartphone className="w-4 h-4 text-blue-400" />}
                      {remoteState.isMicActive && <Mic className="w-4 h-4 text-orange-400" />}
                    </div>
                  </div>
                  <div className="aspect-video bg-black relative flex items-center justify-center group">
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:20px_20px]" />
                    
                    <div className="text-center z-10 p-8">
                      <motion.div 
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="w-20 h-20 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-500/30"
                      >
                        {remoteState.isScreenActive ? <Smartphone className="w-10 h-10 text-blue-500" /> : <Camera className="w-10 h-10 text-purple-500" />}
                      </motion.div>
                      <h3 className="text-xl font-bold mb-2">
                        {remoteState.isScreenActive ? 'Receiving Screen Stream' : 'Receiving Camera Feed'}
                      </h3>
                      <p className="text-sm text-gray-500 max-w-xs mx-auto">
                        Encrypted peer-to-peer connection established. Monitoring {childProfile.name}'s device in real-time.
                      </p>
                    </div>

                    {/* Scanning Animation */}
                    <motion.div 
                      animate={{ top: ['0%', '100%', '0%'] }}
                      transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                      className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50 blur-sm z-20"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Map Simulation */}
            <div className="bg-[#111] rounded-3xl border border-white/5 overflow-hidden h-[400px] relative">
              <div className="absolute inset-0 bg-blue-900/10 flex items-center justify-center">
                <div className="relative">
                  <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping" />
                  <div className="relative w-12 h-12 bg-blue-600 rounded-full border-4 border-white flex items-center justify-center shadow-2xl">
                    <Smartphone className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="absolute bottom-6 left-6 bg-black/80 backdrop-blur-md p-4 rounded-2xl border border-white/10">
                  <p className="text-xs text-gray-400 uppercase font-bold tracking-widest mb-1">Current Location</p>
                  <p className="text-sm font-medium">
                    {remoteState.location 
                      ? `${remoteState.location.lat.toFixed(4)}, ${remoteState.location.lng.toFixed(4)}` 
                      : '1600 Amphitheatre Pkwy, Mountain View, CA'}
                  </p>
                  <p className="text-[10px] text-blue-400 mt-1">Updated {remoteState.location ? 'Just now' : '2m ago'}</p>
                </div>
              </div>
              <div className="absolute top-6 right-6 flex flex-col gap-2">
                <button className="p-3 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 hover:bg-black/80 transition-colors">
                  <MapPin className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Remote Access Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#111] p-6 rounded-3xl border border-white/5">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">Remote Camera</h3>
                  </div>
                </div>
                <button 
                  onClick={() => handleCommand(remoteState.isCameraActive ? 'stop_camera' : 'start_camera')}
                  className={cn(
                    "w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-3 transition-all",
                    remoteState.isCameraActive 
                      ? "bg-red-500/10 text-red-500 border border-red-500/20" 
                      : "bg-white/5 hover:bg-white/10 text-white border border-white/5"
                  )}
                >
                  {remoteState.isCameraActive ? 'Stop Stream' : 'Start Stream'}
                </button>
              </div>

              <div className="bg-[#111] p-6 rounded-3xl border border-white/5">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 rounded-xl bg-orange-500/10 text-orange-500">
                    <Mic className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">Sound Around</h3>
                  </div>
                </div>
                <button 
                  onClick={() => handleCommand(remoteState.isMicActive ? 'stop_mic' : 'start_mic')}
                  className={cn(
                    "w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-3 transition-all",
                    remoteState.isMicActive 
                      ? "bg-red-500/10 text-red-500 border border-red-500/20" 
                      : "bg-white/5 hover:bg-white/10 text-white border border-white/5"
                  )}
                >
                  {remoteState.isMicActive ? 'Stop Listening' : 'Start Listening'}
                </button>
              </div>

              <div className="bg-[#111] p-6 rounded-3xl border border-white/5">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 rounded-xl bg-blue-500/10 text-blue-500">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">Screen Viewer</h3>
                  </div>
                </div>
                <button 
                  onClick={() => handleCommand(remoteState.isScreenActive ? 'stop_screen' : 'start_screen')}
                  className={cn(
                    "w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-3 transition-all",
                    remoteState.isScreenActive 
                      ? "bg-red-500/10 text-red-500 border border-red-500/20" 
                      : "bg-white/5 hover:bg-white/10 text-white border border-white/5"
                  )}
                >
                  {remoteState.isScreenActive ? 'Stop Viewer' : 'Start Viewer'}
                </button>
              </div>
            </div>

            {/* Live Activity Log */}
            <div className="bg-[#111] p-8 rounded-3xl border border-white/5">
              <h3 className="font-bold text-xl mb-6 flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-500" />
                Live Activity Log
              </h3>
              <div className="space-y-4 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                <AnimatePresence initial={false}>
                  {eventLog.map((log) => (
                    <motion.div 
                      key={log.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-4 p-3 rounded-xl bg-white/5 border border-white/5"
                    >
                      <span className="text-[10px] font-mono text-gray-500">{log.time}</span>
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        log.type === 'success' ? "bg-emerald-500" : log.type === 'alert' ? "bg-red-500" : "bg-blue-500"
                      )} />
                      <p className="text-sm font-medium text-gray-300">{log.msg}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {eventLog.length === 0 && (
                  <p className="text-sm text-gray-600 italic">Waiting for activity...</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Notifications & Quick Actions */}
          <div className="space-y-8">
            {/* Notifications */}
            <div className="bg-[#111] rounded-3xl border border-white/5 flex flex-col h-[500px]">
              <div className="p-6 border-b border-white/5 flex justify-between items-center">
                <h3 className="font-bold flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-500" />
                  Live Notifications
                </h3>
                <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-1 rounded-full font-bold uppercase tracking-wider">Real-time</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <AnimatePresence mode="popLayout">
                  {(remoteState.notifications || []).map((notif: any) => (
                    <motion.div 
                      key={notif.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="bg-white/5 p-4 rounded-2xl border border-white/5"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">{notif.app}</span>
                        <span className="text-[10px] text-gray-500">Just now</span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">{notif.content}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {(!remoteState.notifications || remoteState.notifications.length === 0) && (
                  <div className="h-full flex flex-col items-center justify-center text-gray-600 text-center px-6">
                    <Bell className="w-12 h-12 mb-4 opacity-20" />
                    <p className="text-sm">No recent notifications synced from child's device</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-3xl shadow-2xl shadow-blue-600/20">
              <h3 className="font-bold text-xl mb-6">Emergency Actions</h3>
              <div className="space-y-4">
                <button 
                  onClick={() => handleCommand('alarm')}
                  className="w-full py-4 bg-white text-blue-600 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors"
                >
                  <Volume2 className="w-5 h-5" />
                  Play Loud Signal
                </button>
                <AnimatePresence>
                  {remoteState.battery !== undefined && remoteState.battery <= 15 && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                      className="p-4 bg-red-500/20 rounded-2xl border border-red-500/30 overflow-hidden"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className="relative">
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                          <motion.div 
                            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="absolute inset-0 bg-red-400 rounded-full blur-sm"
                          />
                        </div>
                        <span className="text-sm font-bold text-red-400">Critical Battery Alert</span>
                      </div>
                      <p className="text-xs text-red-200/80 leading-relaxed">
                        Child's device is at <span className="font-bold text-white">{remoteState.battery}%</span>. 
                        The device may shut down soon.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
          </div>
        )}
      </main>
    </div>
  );
}
