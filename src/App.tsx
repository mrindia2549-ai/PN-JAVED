import React, { useState } from 'react';
import ParentView from './ParentView';
import ChildView from './ChildView';
import { Shield, Smartphone, User } from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [role, setRole] = useState<'parent' | 'child' | null>(null);
  const [deviceId] = useState(() => {
    let id = localStorage.getItem('gs_device_id');
    if (!id) {
      id = Math.random().toString(36).substring(2, 15);
      localStorage.setItem('gs_device_id', id);
    }
    return id;
  });

  if (role === 'parent') return <ParentView deviceId={deviceId} onBack={() => setRole(null)} />;
  if (role === 'child') return <ChildView deviceId={deviceId} onBack={() => setRole(null)} />;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center p-6 font-sans">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="md:col-span-2 text-center mb-8">
          <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-blue-600/20">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black tracking-tight mb-4">GuardianSync</h1>
          <p className="text-gray-400 text-lg max-w-md mx-auto">
            Select your app mode to begin. Use one device as Parents App and another as Child App.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02, y: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setRole('parent')}
          className="bg-[#111] p-10 rounded-[40px] border border-white/5 hover:border-blue-500/50 transition-all text-left group relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 blur-3xl -mr-16 -mt-16 group-hover:bg-blue-600/20 transition-all" />
          <div className="p-4 bg-blue-600/10 rounded-2xl text-blue-500 w-fit mb-6">
            <User className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Parents App</h2>
          <p className="text-gray-500 leading-relaxed">
            Monitor location, manage screen time, and access remote security features.
          </p>
          <div className="mt-8 flex items-center gap-2 text-blue-500 font-bold text-sm uppercase tracking-widest">
            Enter Dashboard
            <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>→</motion.span>
          </div>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02, y: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setRole('child')}
          className="bg-[#111] p-10 rounded-[40px] border border-white/5 hover:border-emerald-500/50 transition-all text-left group relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/10 blur-3xl -mr-16 -mt-16 group-hover:bg-emerald-600/20 transition-all" />
          <div className="p-4 bg-emerald-600/10 rounded-2xl text-emerald-500 w-fit mb-6">
            <Smartphone className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Child App</h2>
          <p className="text-gray-500 leading-relaxed">
            Register this device for protection and real-time safety syncing.
          </p>
          <div className="mt-8 flex items-center gap-2 text-emerald-500 font-bold text-sm uppercase tracking-widest">
            Register Device
            <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>→</motion.span>
          </div>
        </motion.button>

        <div className="md:col-span-2 text-center mt-12">
          <p className="text-xs text-gray-600 font-bold uppercase tracking-[0.2em]">
            Secured by GuardianSync Protocol v2.4
          </p>
        </div>
      </div>
    </div>
  );
}
