import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, 
  Folder, 
  ChevronRight, 
  Plus, 
  Settings, 
  Monitor, 
  Trash2, 
  Copy, 
  Move, 
  RefreshCw, 
  ArrowUp,
  X,
  Save,
  Cpu,
  HardDrive,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileItem, DirectoryContent, CustomButtons, ConsoleLog, SysInfo } from './types';

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>('');
  const [logs, setLogs] = useState<ConsoleLog[]>([]);
  const [config, setConfig] = useState<CustomButtons>({});
  const [sysInfo, setSysInfo] = useState<SysInfo | null>(null);
  const [command, setCommand] = useState('');
  const [activeTab, setActiveTab] = useState<string>('Allgemein');
  const [showNC, setShowNC] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInitialData();
    const interval = setInterval(fetchSysInfo, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const fetchInitialData = async () => {
    try {
      const configRes = await fetch('/api/config');
      const configData = await configRes.json();
      setConfig(configData);
      
      const filesRes = await fetch('/api/files');
      const filesData = await filesRes.json();
      setCurrentPath(filesData.path);
      
      fetchSysInfo();
      addLog('System initialized. Welcome to PowerDash.', 'info');
    } catch (err) {
      addLog('Failed to initialize system.', 'error');
    }
  };

  const fetchSysInfo = async () => {
    try {
      const res = await fetch('/api/sysinfo');
      setSysInfo(await res.json());
    } catch (err) {}
  };

  const addLog = (message: string, type: ConsoleLog['type'] = 'info') => {
    setLogs(prev => [...prev, {
      message,
      type,
      timestamp: new Date().toLocaleTimeString()
    }]);
  };

  const executeCommand = async (cmd: string) => {
    if (!cmd.trim()) return;
    addLog(`> ${cmd}`, 'command');
    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd, cwd: currentPath })
      });
      const data = await res.json();
      if (data.stdout) addLog(data.stdout, 'info');
      if (data.stderr) addLog(data.stderr, 'error');
      if (data.error) addLog(data.error, 'error');
      
      // If cd command, update path
      if (cmd.startsWith('cd ')) {
        const filesRes = await fetch(`/api/files?path=${encodeURIComponent(data.cwd)}`);
        const filesData = await filesRes.json();
        setCurrentPath(filesData.path);
      }
    } catch (err) {
      addLog('Execution failed.', 'error');
    }
  };

  const handleQuickAction = (cmd: string) => {
    executeCommand(cmd);
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 bg-sky-500/20 rounded-lg">
            <Terminal className="w-6 h-6 text-sky-400" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">PowerDash</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <h2 className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-3 px-2">Navigation</h2>
            <div className="space-y-1">
              <SidebarButton 
                icon={<ArrowUp className="w-4 h-4" />} 
                label="CD Up" 
                onClick={() => handleQuickAction('cd ..')} 
              />
              <SidebarButton 
                icon={<Plus className="w-4 h-4" />} 
                label="Create VENV" 
                onClick={() => handleQuickAction('python -m venv venv')} 
              />
              <SidebarButton 
                icon={<Monitor className="w-4 h-4" />} 
                label="System Info" 
                onClick={() => handleQuickAction('systeminfo')} 
              />
              <SidebarButton 
                icon={<HardDrive className="w-4 h-4" />} 
                label="Norton Commander" 
                variant="accent"
                onClick={() => setShowNC(true)} 
              />
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-3 px-2">
              <h2 className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Custom Tabs</h2>
              <button onClick={() => setShowAddModal(true)} className="p-1 hover:bg-slate-800 rounded transition-colors">
                <Plus className="w-3 h-3 text-sky-400" />
              </button>
            </div>
            
            <div className="flex flex-wrap gap-1 mb-4">
              {Object.keys(config).map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveTab(cat)}
                  className={`px-2 py-1 text-[10px] font-medium rounded border transition-all ${
                    activeTab === cat 
                    ? 'bg-sky-500/10 border-sky-500/50 text-sky-400' 
                    : 'border-slate-800 text-slate-500 hover:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              {config[activeTab] && Object.entries(config[activeTab]).map(([name, cmd]) => (
                <SidebarButton 
                  key={name}
                  icon={<ChevronRight className="w-3 h-3" />} 
                  label={name} 
                  onClick={() => handleQuickAction(cmd as string)} 
                />
              ))}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/80">
          <SidebarButton 
            icon={<Settings className="w-4 h-4" />} 
            label="Manage Buttons" 
            onClick={() => setShowManageModal(true)} 
          />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative">
        {/* Top Bar */}
        <header className="h-16 border-b border-slate-800 flex items-center px-6 justify-between bg-slate-950/50 backdrop-blur-sm z-10">
          <div className="flex items-center gap-4 flex-1 max-w-2xl">
            <span className="text-xs font-mono text-slate-500 whitespace-nowrap">PATH:</span>
            <div className="flex-1 bg-slate-900 border border-slate-800 rounded-md px-3 py-1.5 flex items-center gap-2 group focus-within:border-sky-500/50 transition-all">
              <Folder className="w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                value={currentPath}
                onChange={(e) => setCurrentPath(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && executeCommand(`cd ${currentPath}`)}
                className="bg-transparent border-none outline-none text-xs font-mono w-full text-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center gap-6 ml-4">
            {sysInfo && (
              <div className="flex items-center gap-4">
                <StatItem icon={<Cpu className="w-3 h-3" />} label="CPU" value={`${sysInfo.cpus} Cores`} />
                <StatItem icon={<Activity className="w-3 h-3" />} label="MEM" value={`${Math.round(sysInfo.freeMem / 1024 / 1024 / 1024)}GB Free`} />
              </div>
            )}
          </div>
        </header>

        {/* Terminal Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-950/30">
          <div className="max-w-5xl mx-auto space-y-1">
            {logs.map((log, i) => (
              <div key={i} className={`terminal-line ${log.type}`}>
                <span className="opacity-30 mr-3 text-[10px] select-none">[{log.timestamp}]</span>
                <span>{log.message}</span>
              </div>
            ))}
            <div ref={terminalEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="max-w-5xl mx-auto flex gap-3">
            <div className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 flex items-center gap-3 focus-within:border-sky-500/50 transition-all">
              <ChevronRight className="w-4 h-4 text-sky-500" />
              <input 
                type="text" 
                placeholder="Type a command..."
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    executeCommand(command);
                    setCommand('');
                  }
                }}
                className="bg-transparent border-none outline-none w-full text-sm font-mono text-slate-200"
              />
            </div>
            <button 
              onClick={() => { setLogs([]); addLog('Console cleared.', 'info'); }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-3 h-3" /> Clear
            </button>
          </div>
        </div>

        {/* Norton Commander Overlay */}
        <AnimatePresence>
          {showNC && (
            <NortonCommander 
              currentPath={currentPath} 
              onClose={() => setShowNC(false)} 
              onPathChange={setCurrentPath}
              addLog={addLog}
            />
          )}
        </AnimatePresence>

        {/* Modals */}
        {showAddModal && <AddButtonModal config={config} setConfig={setConfig} onClose={() => setShowAddModal(false)} addLog={addLog} />}
        {showManageModal && <ManageButtonsModal config={config} setConfig={setConfig} onClose={() => setShowManageModal(false)} addLog={addLog} />}
      </main>
    </div>
  );
}

function SidebarButton({ icon, label, onClick, variant = 'default' }: any) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all group ${
        variant === 'accent' 
        ? 'bg-sky-500/10 text-sky-400 hover:bg-sky-500/20' 
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
      }`}
    >
      <span className={variant === 'accent' ? 'text-sky-400' : 'text-slate-500 group-hover:text-sky-400 transition-colors'}>
        {icon}
      </span>
      <span className="font-medium truncate">{label}</span>
    </button>
  );
}

function StatItem({ icon, label, value }: any) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-500">{icon}</span>
      <div className="flex flex-col">
        <span className="text-[8px] uppercase tracking-tighter text-slate-600 font-bold leading-none">{label}</span>
        <span className="text-[10px] font-mono text-slate-400 leading-tight">{value}</span>
      </div>
    </div>
  );
}

// --- COMPONENTS ---

function NortonCommander({ currentPath, onClose, onPathChange, addLog }: any) {
  const [leftPath, setLeftPath] = useState(currentPath);
  const [rightPath, setRightPath] = useState(currentPath);
  const [leftData, setLeftData] = useState<DirectoryContent | null>(null);
  const [rightData, setRightData] = useState<DirectoryContent | null>(null);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);

  useEffect(() => {
    fetchDir(leftPath, setLeftData);
    fetchDir(rightPath, setRightData);
  }, []);

  const fetchDir = async (path: string, setter: any) => {
    try {
      const res = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
      setter(await res.json());
    } catch (err) {}
  };

  const handleNavigate = (path: string, side: 'left' | 'right') => {
    if (side === 'left') {
      setLeftPath(path);
      fetchDir(path, setLeftData);
      onPathChange(path);
    } else {
      setRightPath(path);
      fetchDir(path, setRightData);
    }
  };

  const handleOp = async (action: string) => {
    const sourceSide = selectedLeft ? 'left' : 'right';
    const sourcePath = sourceSide === 'left' ? leftPath : rightPath;
    const targetPath = sourceSide === 'left' ? rightPath : leftPath;
    const itemName = sourceSide === 'left' ? selectedLeft : selectedRight;

    if (!itemName) return;

    try {
      await fetch('/api/files/op', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          source: `${sourcePath}/${itemName}`,
          target: `${targetPath}/${itemName}`
        })
      });
      addLog(`NC: ${action} ${itemName} successful`, 'info');
      fetchDir(leftPath, setLeftData);
      fetchDir(rightPath, setRightData);
    } catch (err) {
      addLog(`NC: ${action} failed`, 'error');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="absolute inset-4 z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
    >
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-800/50">
        <div className="flex items-center gap-3">
          <HardDrive className="w-5 h-5 text-sky-400" />
          <h2 className="font-bold">Norton Commander</h2>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <NCPanel 
          data={leftData} 
          selected={selectedLeft} 
          onSelect={(name) => { setSelectedLeft(name); setSelectedRight(null); }} 
          onNavigate={(p) => handleNavigate(p, 'left')} 
        />
        <div className="w-px bg-slate-800" />
        <NCPanel 
          data={rightData} 
          selected={selectedRight} 
          onSelect={(name) => { setSelectedRight(name); setSelectedLeft(null); }} 
          onNavigate={(p) => handleNavigate(p, 'right')} 
        />
      </div>

      <div className="p-3 border-t border-slate-800 bg-slate-800/50 flex gap-2 justify-center">
        <NCAction icon={<Copy className="w-4 h-4" />} label="F5 Copy" onClick={() => handleOp('copy')} />
        <NCAction icon={<Move className="w-4 h-4" />} label="F6 Move" onClick={() => handleOp('move')} />
        <NCAction icon={<Trash2 className="w-4 h-4" />} label="F8 Delete" variant="danger" onClick={() => handleOp('delete')} />
        <NCAction icon={<RefreshCw className="w-4 h-4" />} label="Refresh" onClick={() => { fetchDir(leftPath, setLeftData); fetchDir(rightPath, setRightData); }} />
      </div>
    </motion.div>
  );
}

function NCPanel({ data, selected, onSelect, onNavigate }: any) {
  if (!data) return <div className="flex-1 bg-slate-950/50 animate-pulse" />;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-2 bg-slate-950 text-[10px] font-mono text-sky-500 truncate border-b border-slate-800">
        {data.path}
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-[40px_1fr_80px] text-[10px] uppercase tracking-wider text-slate-500 font-bold p-2 border-b border-slate-800 sticky top-0 bg-slate-900">
          <span>Type</span>
          <span>Name</span>
          <span className="text-right">Size</span>
        </div>
        
        <div 
          onClick={() => onNavigate(data.parent)}
          className="grid grid-cols-[40px_1fr_80px] p-2 hover:bg-slate-800 cursor-pointer text-xs font-mono text-slate-400"
        >
          <ArrowUp className="w-3 h-3" />
          <span>[..]</span>
          <span />
        </div>

        {data.items.map((item: FileItem) => (
          <div 
            key={item.name}
            onClick={() => onSelect(item.name)}
            onDoubleClick={() => item.isDirectory && onNavigate(`${data.path}/${item.name}`)}
            className={`grid grid-cols-[40px_1fr_80px] p-2 cursor-pointer text-xs font-mono border-b border-slate-800/30 transition-colors ${
              selected === item.name ? 'bg-sky-500/20 text-sky-300' : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            {item.isDirectory ? <Folder className="w-3 h-3 text-sky-500" /> : <ChevronRight className="w-3 h-3 text-slate-600" />}
            <span className="truncate">{item.isDirectory ? `[${item.name}]` : item.name}</span>
            <span className="text-right opacity-50">{item.isDirectory ? '' : `${Math.round(item.size / 1024)}K`}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function NCAction({ icon, label, onClick, variant = 'default' }: any) {
  return (
    <button 
      onClick={onClick}
      className={`px-4 py-1.5 rounded text-[11px] font-bold flex items-center gap-2 transition-all ${
        variant === 'danger' 
        ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/30' 
        : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
      }`}
    >
      {icon} {label}
    </button>
  );
}

// --- MODALS ---

function AddButtonModal({ config, setConfig, onClose, addLog }: any) {
  const [cat, setCat] = useState('Allgemein');
  const [name, setName] = useState('');
  const [cmd, setCmd] = useState('');

  const handleSave = async () => {
    if (!name || !cmd) return;
    const newConfig = { ...config };
    if (!newConfig[cat]) newConfig[cat] = {};
    newConfig[cat][name] = cmd;
    
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig)
      });
      setConfig(newConfig);
      addLog(`Added button ${name} to ${cat}`, 'info');
      onClose();
    } catch (err) {}
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-slate-900 border border-slate-700 p-6 rounded-xl w-96 shadow-2xl">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Plus className="w-5 h-5 text-sky-400" /> Add Button</h2>
        <div className="space-y-4">
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Category</label>
            <input value={cat} onChange={e => setCat(e.target.value)} list="cats" className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-sm outline-none focus:border-sky-500" />
            <datalist id="cats">
              {Object.keys(config).map(c => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Label</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-sm outline-none focus:border-sky-500" />
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Command</label>
            <input value={cmd} onChange={e => setCmd(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-sm outline-none focus:border-sky-500" />
          </div>
          <div className="flex gap-2 pt-4">
            <button onClick={onClose} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded font-bold text-sm">Cancel</button>
            <button onClick={handleSave} className="flex-1 py-2 bg-sky-600 hover:bg-sky-500 rounded font-bold text-sm">Save</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ManageButtonsModal({ config, setConfig, onClose, addLog }: any) {
  const handleDelete = async (cat: string, name: string) => {
    const newConfig = { ...config };
    delete newConfig[cat][name];
    if (Object.keys(newConfig[cat]).length === 0) delete newConfig[cat];
    
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig)
      });
      setConfig(newConfig);
      addLog(`Deleted button ${name}`, 'info');
    } catch (err) {}
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-slate-900 border border-slate-700 p-6 rounded-xl w-[600px] max-h-[80vh] flex flex-col shadow-2xl">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Settings className="w-5 h-5 text-sky-400" /> Manage Buttons</h2>
        <div className="flex-1 overflow-y-auto space-y-4">
          {Object.entries(config).map(([cat, buttons]) => (
            <div key={cat} className="space-y-2">
              <h3 className="text-xs font-bold text-sky-500 border-b border-slate-800 pb-1">{cat}</h3>
              {Object.entries(buttons).map(([name, cmd]) => (
                <div key={name} className="flex items-center justify-between bg-slate-950 p-2 rounded border border-slate-800">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold">{name}</span>
                    <span className="text-[10px] font-mono text-slate-500">{cmd}</span>
                  </div>
                  <button onClick={() => handleDelete(cat, name)} className="p-1.5 hover:bg-red-500/20 text-red-500 rounded transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
        <button onClick={onClose} className="mt-6 w-full py-2 bg-slate-800 hover:bg-slate-700 rounded font-bold text-sm">Close</button>
      </motion.div>
    </div>
  );
}
