import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Trash2, UploadCloud, Settings, Video, Lock, FileText, Activity } from 'lucide-react';
import Swal from 'sweetalert2'; 
import { saveRecording, getAllRecordings, deleteRecording } from './db';

function App() {
  // --- UI States ---
  const [isRecording, setIsRecording] = useState(false);
  const [scriptText, setScriptText] = useState(""); 
  const [liveTranscript, setLiveTranscript] = useState(""); 
  const [recordings, setRecordings] = useState([]);
  
  // --- SSH Config State (DENGAN AUTO-SAVE & LOAD) ---
  // 1. Saat pertama kali load, cek apakah ada data tersimpan di localStorage
  const [sshConfig, setSshConfig] = useState(() => {
    const savedConfig = localStorage.getItem("sshConfig");
    return savedConfig ? JSON.parse(savedConfig) : {
      host: "",
      username: "",
      password: "",
      remotePath: ""
    };
  });

  const [showConfig, setShowConfig] = useState(true);

  // --- REFS ---
  const videoPreviewRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef(""); 
  const scriptTextRef = useRef(""); 

  useEffect(() => {
    startCamera();
    loadRecordings();
    setupSpeechRecognition();
  }, []);

  // 2. Setiap kali sshConfig berubah (diketik), simpan ke localStorage
  useEffect(() => {
    localStorage.setItem("sshConfig", JSON.stringify(sshConfig));
  }, [sshConfig]);

  const handleScriptChange = (e) => {
    const val = e.target.value;
    setScriptText(val);
    scriptTextRef.current = val; 
  };

  const loadRecordings = async () => {
    const data = await getAllRecordings();
    setRecordings(data.sort((a, b) => b.createdAt - a.createdAt));
  };

  const startCamera = async () => {
     try {
       const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280 }, audio: true });
       if (videoPreviewRef.current) videoPreviewRef.current.srcObject = stream;
     } catch (e) { console.error(e); }
  };

  const setupSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (e) => {
         let interim = "";
         for (let i = e.resultIndex; i < e.results.length; ++i) {
             interim += e.results[i][0].transcript;
         }
         transcriptRef.current = interim;
         setLiveTranscript(interim);
      };
      recognitionRef.current = recognition;
    }
  };

  const startRecording = () => {
    if (!scriptTextRef.current.trim()) {
        const Toast = Swal.mixin({ toast: true, position: 'top-end', timer: 3000 });
        Toast.fire({ icon: 'warning', title: 'Warning: Script is empty' });
    }

    chunksRef.current = [];
    setIsRecording(true);
    setLiveTranscript("");
    transcriptRef.current = "";
    
    const stream = videoPreviewRef.current.srcObject;
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    mediaRecorderRef.current = recorder;
    
    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
    
    recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const finalTranscript = transcriptRef.current;
        const finalScript = scriptTextRef.current; 

        await saveRecording(blob, finalTranscript, finalScript);
        loadRecordings();
        
        Swal.fire({
            icon: 'success',
            title: 'Saved',
            text: 'Video and script saved to library.',
            timer: 1500,
            showConfirmButton: false
        });
    };
    
    recorder.start();
    if(recognitionRef.current) {
        try { recognitionRef.current.start(); } catch(e){}
    }
  };

  const stopRecording = () => {
    if(mediaRecorderRef.current) mediaRecorderRef.current.stop();
    if(recognitionRef.current) recognitionRef.current.stop();
    setIsRecording(false);
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
        title: 'Delete Recording?',
        text: "You cannot undo this action.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
        await deleteRecording(id);
        loadRecordings();
        Swal.fire('Deleted!', 'The recording has been removed.', 'success');
    }
  };

  const handleSSHUpload = async (rec) => {
    if (!sshConfig.host || !sshConfig.username || !sshConfig.password || !sshConfig.remotePath) {
        Swal.fire('Config Error', 'Please fill all SSH fields in Config.', 'warning');
        return;
    }

    const filename = rec.fileName || `rec_${Date.now()}.webm`;
    const formData = new FormData();
    const file = new File([rec.blob], filename, { type: rec.blob.type });
    
    formData.append('video', file);
    formData.append('host', sshConfig.host);
    formData.append('username', sshConfig.username);
    formData.append('password', sshConfig.password);
    formData.append('remotePath', sshConfig.remotePath);
    formData.append('filename', filename);

    Swal.fire({
        title: 'Uploading...',
        text: `Sending to ${sshConfig.host}...`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        // PENTING UNTUK MOBILE/LAN:
        // Jika dibuka dari HP, 'localhost' merujuk ke Perangkat Local (yang tidak punya server node).
        // Ganti URL ini nanti dengan IP Laptop Anda jika ingin akses dari HP (misal: http://192.168.0.103:3001/upload-ssh)
        const uploadUrl = 'http://localhost:3001/upload-ssh'; 

        const response = await fetch(uploadUrl, {
            method: 'POST',
            body: formData
        });
        const result = await response.json();

        if (response.ok) {
            Swal.fire('Success!', 'Upload complete.', 'success');
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        Swal.fire('Failed', `Make sure Node Uploader is running.\n${error.message}`, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800 pb-20">
      <div className="max-w-6xl mx-auto">
        
        <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <Video className="text-blue-600"/> Dataset Recorder
            </h1>
            <button 
                onClick={() => setShowConfig(!showConfig)} 
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border transition ${showConfig ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-white text-gray-600'}`}
            >
                <Settings size={16}/> SSH Config
            </button>
        </div>

        {showConfig && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
                 <div className="col-span-1 md:col-span-4 mb-1 flex items-center gap-2 text-blue-600">
                    <Lock size={16} /> 
                    <span className="text-xs font-bold uppercase tracking-wider">Upload Credentials (Auto-Saved)</span>
                </div>
                
                {['Host IP', 'Username', 'Password', 'Remote Path'].map((label, idx) => {
                    const keys = ['host', 'username', 'password', 'remotePath'];
                    const key = keys[idx];
                    return (
                        <div key={key}>
                            <label className="block text-xs font-bold text-gray-400 mb-1">{label}</label>
                            <input 
                                type={key === 'password' ? 'password' : 'text'}
                                value={sshConfig[key]} 
                                onChange={e => setSshConfig({...sshConfig, [key]: e.target.value})} 
                                className="w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition"
                                placeholder={`Enter ${label}...`}
                            />
                        </div>
                    )
                })}
            </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            <div className="relative aspect-video bg-black rounded-2xl overflow-hidden shadow-lg border border-gray-300">
                <video ref={videoPreviewRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                    <p className="text-center text-white font-medium text-lg drop-shadow-md min-h-[1.5em]">
                       {liveTranscript || <span className="text-white/40 text-sm italic">Listening...</span>}
                    </p>
                </div>
                {isRecording && (
                    <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-600 text-white px-3 py-1 rounded-full animate-pulse shadow-lg">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                        <span className="text-xs font-bold">REC</span>
                    </div>
                )}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col h-full">
                <label className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-2">
                    <FileText size={14}/> Script to Read
                </label>
                <textarea 
                    className="flex-1 w-full p-4 border border-gray-200 rounded-xl bg-gray-50 text-lg resize-none focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition mb-4 placeholder:text-gray-300 placeholder:italic"
                    value={scriptText} 
                    onChange={handleScriptChange}
                    placeholder="Type the text you want to record here... (e.g., 'Hello, my name is...')"
                />
                <button 
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`w-full py-4 rounded-xl font-bold text-lg flex justify-center items-center gap-2 transition-all transform active:scale-95 shadow-md ${
                        isRecording 
                        ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' 
                        : 'bg-gray-900 text-white hover:bg-black'
                    }`}
                >
                    {isRecording ? <><Square size={20} fill="currentColor"/> Stop Recording</> : <><Mic size={20}/> Start Recording</>}
                </button>
            </div>
        </div>

        <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 border-b pb-4">
                <Video className="text-gray-400"/> Recorded Library 
                <span className="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full">{recordings.length}</span>
            </h2>
            
            {recordings.length === 0 && (
                <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300 text-gray-400">
                    No recordings yet. Type a script and press Start.
                </div>
            )}

            {recordings.map(rec => (
                <div key={rec.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row gap-6 transition hover:shadow-md">
                    <div className="w-full md:w-64 shrink-0 bg-black rounded-lg overflow-hidden relative group">
                        <video src={URL.createObjectURL(rec.blob)} controls className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-col gap-3">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1 mb-1">
                                <FileText size={10}/> Target Script
                            </span>
                            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 text-gray-700 text-sm font-medium">
                                {rec.scriptText ? rec.scriptText : <span className="text-gray-400 italic">No script provided</span>}
                            </div>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-emerald-600 flex items-center gap-1 mb-1">
                                <Activity size={10}/> AI Detected Speech
                            </span>
                            <p className="text-sm text-gray-600 pl-1">
                                {rec.transcript ? `"${rec.transcript}"` : <span className="text-gray-400 italic">No speech detected</span>}
                            </p>
                        </div>
                    </div>
                    <div className="flex md:flex-col justify-center gap-2 border-t md:border-t-0 md:border-l pt-4 md:pt-0 md:pl-6 border-gray-100">
                        <button 
                            onClick={() => handleSSHUpload(rec)} 
                            className="px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 transition shadow-sm hover:shadow"
                        >
                            <UploadCloud size={16}/> Upload
                        </button>
                        <button 
                            onClick={() => handleDelete(rec.id)} 
                            className="px-4 py-2 bg-white text-red-500 border border-red-100 text-sm font-bold rounded-lg hover:bg-red-50 flex items-center justify-center gap-2 transition"
                        >
                            <Trash2 size={16}/> Delete
                        </button>
                    </div>
                </div>
            ))}
        </div>

      </div>
    </div>
  );
}

export default App;