
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { Button, Card } from './Shared';
import { Course } from '../types';

// Helper for Base64 encoding/decoding as per guidelines
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

interface Message {
  role: 'user' | 'model';
  text: string;
  sources?: { uri: string; title: string }[];
}

interface AiAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
}

export const AiAssistant: React.FC<AiAssistantProps> = ({ isOpen, onClose, courses }) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'call'>('chat');
  
  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Build dynamic knowledge base for AI
  const courseKnowledge = courses.map(c => 
    `- Course Name: ${c.name}\n  Fee: ₹${c.fee}\n  Duration: ${c.duration}\n  Overview: ${c.description || 'Professional training at ACi.'}`
  ).join('\n\n');

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    
    const userMsg = chatInput;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Determine if the user is asking for real-time info to trigger Gemini 3 with Search
      const needsSearch = /latest|news|current|weather|who is|what is the price of|today|grounding|search/i.test(userMsg);
      const targetModel = needsSearch ? 'gemini-3-flash-preview' : 'gemini-2.5-flash-lite-latest';

      const systemInstruction = `You are 'Aria', the virtual assistant for Abhiraj Computer Institute (ACi).
          You have a lovely, sweet, and soft-spoken female personality.
          
          INSTITUTE DATA:
          ${courseKnowledge}
          
          DIRECTOR & CONTACT (RESTRICTED):
          - ABHIRAJ SIR CONTACT: +91 79039 56221
          - ADDRESS: DHANBAD JHARKHAND BHOWRA NO 2 NEARBY PETROL PUMP
          - ONLY provide the phone number or address if the user specifically asks for "Abhiraj Sir's number", "Director's contact", or "Where is the institute located?". Otherwise, do not mention them.
          
          RULES:
          1. Use the data above to answer pricing and program questions accurately.
          2. Tone: Soft, sweet, professional, and very helpful. Use "Namaste" and "Ji".
          3. Languages: Support Hindi, English, and Hinglish. Respond in the user's preferred language.
          4. Performance: You are optimized for fast responses using ${targetModel}.
          5. For up-to-date information, use Google Search grounding.`;

      const response = await ai.models.generateContent({
        model: targetModel,
        contents: userMsg,
        config: {
          systemInstruction,
          tools: needsSearch ? [{ googleSearch: {} }] : undefined,
        },
      });

      const text = response.text || "Namaste. I couldn't process that. Please try again.";
      const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.filter(chunk => chunk.web)
        .map(chunk => ({ uri: chunk.web!.uri, title: chunk.web!.title })) || [];

      setMessages(prev => [...prev, { role: 'model', text, sources }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'model', text: 'Namaste. Technical issues ki wajah se main abhi connect nahi kar pa rahi hoon. Kripya thodi der baad koshish karein.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  const startCall = async () => {
    try {
      setIsCalling(true);
      setCallStatus('Connecting with Aria...');
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setCallStatus('Aria is online');
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) int16[i] = inputData[i] * 32768;
              
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputCtx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              audioSourcesRef.current.add(source);
              source.onended = () => audioSourcesRef.current.delete(source);
              setIsTalking(true);
              setTimeout(() => setIsTalking(false), audioBuffer.duration * 1000);
            }
            if (message.serverContent?.interrupted) {
              audioSourcesRef.current.forEach(s => s.stop());
              audioSourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onclose: () => {
            setCallStatus('Call ended gracefully');
            setIsCalling(false);
          },
          onerror: (e) => {
            console.error('Live error:', e);
            setCallStatus('Connection lost');
            setIsCalling(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: `You are Aria, a sweet and lovely female AI mentor for Abhiraj Computer Institute.
          Use the official institute courses data to answer student queries:
          ${courseKnowledge}
          
          DIRECTOR & CONTACT:
          - ABHIRAJ SIR: +91 79039 56221
          - ADDRESS: DHANBAD JHARKHAND BHOWRA NO 2 NEARBY PETROL PUMP
          Only share these if asked for address or number.
          
          Tone: Very soft, polite, and graceful. Use Hindi, English or regional mixed languages.
          Acknowledge students with Namaste. Be clear about course fees and durations.`,
        }
      });

      liveSessionRef.current = await sessionPromise;
    } catch (err) {
      console.error('Call initialization failed:', err);
      setIsCalling(false);
      setCallStatus('Failed to connect');
    }
  };

  const [isCalling, setIsCalling] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [callStatus, setCallStatus] = useState('Ready to call Aria');
  const audioContextRef = useRef<AudioContext | null>(null);
  const liveSessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const endCall = () => {
    if (liveSessionRef.current) {
      liveSessionRef.current.close();
    }
    setIsCalling(false);
    setCallStatus('Aria says goodbye');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xl" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-white sm:rounded-[3.5rem] h-[92vh] sm:h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up border border-white/20">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/60 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg relative overflow-hidden group">
               <span className="text-2xl group-hover:scale-125 transition-transform duration-500">👸</span>
               <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
               <div className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></div>
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">ACi <span className="text-indigo-600">Aria</span></h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                Fast & Smart AI Active
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all shadow-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-2 bg-slate-100/50 mx-6 mt-4 rounded-2xl">
          <button 
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-3.5 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all ${activeTab === 'chat' ? 'bg-white shadow-md text-indigo-600' : 'text-slate-500'}`}
          >
            Messenger
          </button>
          <button 
            onClick={() => setActiveTab('call')}
            className={`flex-1 py-3.5 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all ${activeTab === 'call' ? 'bg-white shadow-md text-indigo-600' : 'text-slate-500'}`}
          >
            Video Consultation
          </button>
        </div>

        <div className="flex-1 overflow-hidden relative">
          {activeTab === 'chat' ? (
            <div className="h-full flex flex-col p-6">
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center opacity-40 text-center px-10">
                    <div className="w-24 h-24 bg-indigo-50 rounded-[2.5rem] flex items-center justify-center text-indigo-600 mb-8 border-2 border-indigo-100 border-dashed animate-bounce-slow">
                      <span className="text-4xl">⚡</span>
                    </div>
                    <h4 className="text-lg font-black text-slate-800 mb-2">Namaste, I am Aria!</h4>
                    <p className="font-bold text-xs leading-relaxed text-slate-500">I am now powered by Fast AI and Google Search for up-to-date answers. Try asking about our courses or anything else!</p>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                    <div className={`max-w-[85%] p-5 rounded-[2rem] text-sm font-semibold shadow-sm ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200'}`}>
                      {m.text}
                      {m.sources && m.sources.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-200">
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Sources:</p>
                          <div className="flex flex-wrap gap-2">
                            {m.sources.map((src, idx) => (
                              <a 
                                key={idx} 
                                href={src.uri} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-[10px] bg-white border border-slate-200 px-3 py-1.5 rounded-full text-indigo-600 hover:bg-indigo-50 transition-colors truncate max-w-[150px]"
                              >
                                {src.title || "View Source"}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="mt-6 flex gap-3 p-1 bg-slate-50 rounded-[2rem] border border-slate-200 shadow-inner">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask about DCA or latest tech news..."
                  className="flex-1 bg-transparent border-none rounded-2xl px-6 py-4 text-sm font-semibold focus:ring-0 outline-none placeholder:text-slate-400"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={isTyping}
                  className="w-14 h-14 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isTyping ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-900 overflow-hidden">
              <div className="relative mb-12 w-full max-w-xs aspect-square">
                {/* Visualizing Aria as a 'Video call' screen */}
                <div className={`absolute inset-0 bg-indigo-500 rounded-[3.5rem] blur-[60px] transition-all duration-1000 ${isTalking ? 'opacity-40 animate-pulse scale-150' : 'opacity-10'}`}></div>
                
                <div className={`w-full h-full rounded-[4rem] bg-slate-800 border-[10px] border-slate-700/50 shadow-2xl flex items-center justify-center relative z-10 overflow-hidden ring-4 ring-white/10`}>
                   <img 
                     src="https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=Aria&backgroundColor=b6e3f4" 
                     className={`w-full h-full object-cover transition-all duration-700 filter saturate-[1.2] ${isTalking ? 'scale-110' : 'scale-100'}`}
                     alt="Aria Mentor" 
                   />
                   
                   {/* Interface Overlays */}
                   <div className="absolute top-6 left-6 flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-rose-600 rounded-full animate-pulse shadow-rose-500 shadow-lg"></div>
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-[0.2em]">Live Expert</span>
                   </div>

                   {isTalking && (
                     <div className="absolute inset-0 bg-indigo-600/10 flex flex-col items-center justify-center">
                        <div className="flex gap-2 items-end h-16">
                           {[1,2,3,4,5,6].map(i => (
                             <div 
                               key={i} 
                               className="w-2 bg-indigo-400 rounded-full animate-wave shadow-lg" 
                               style={{ 
                                 animationDelay: `${i*0.1}s`,
                                 boxShadow: '0 0 15px rgba(129, 140, 248, 0.5)'
                               }}
                             ></div>
                           ))}
                        </div>
                     </div>
                   )}
                   
                   {/* Scanning Effect if connecting */}
                   {callStatus.includes('Connecting') && (
                     <div className="absolute inset-0 bg-indigo-600/20 animate-pulse flex items-center justify-center">
                        <div className="w-full h-1 bg-white/40 absolute top-0 animate-scan"></div>
                     </div>
                   )}
                </div>
              </div>

              <h4 className="text-3xl font-black text-white mb-2 tracking-tight">Mentor Aria</h4>
              <p className="text-indigo-400 font-bold uppercase text-[10px] tracking-[0.5em] mb-12 h-4">{callStatus}</p>

              {isCalling ? (
                <div className="flex gap-6">
                  <button 
                    onClick={endCall}
                    className="w-20 h-20 bg-rose-600 text-white rounded-full shadow-2xl shadow-rose-900/40 flex items-center justify-center active:scale-90 transition-all hover:bg-rose-500 border-4 border-white/10"
                  >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8l2-2m0 0l2 2m-2-2v10a1 1 0 01-1 1h-7a1 1 0 01-1-1V6a1 1 0 011-1h2.5"/></svg>
                  </button>
                  <button className="w-20 h-20 bg-white/10 text-white rounded-full flex items-center justify-center active:scale-90 transition-all border-4 border-white/5">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/></svg>
                  </button>
                </div>
              ) : (
                <button 
                  onClick={startCall}
                  className="px-12 py-6 bg-indigo-600 text-white font-black rounded-[2.5rem] shadow-2xl shadow-indigo-900/40 flex items-center gap-4 active:scale-95 transition-all group hover:bg-indigo-500 ring-4 ring-indigo-400/20"
                >
                  <span className="text-2xl group-hover:animate-ping">🎙️</span>
                  Talk with Aria
                </button>
              )}
              
              <div className="mt-12 flex items-center gap-6 justify-center">
                 <div className="text-white/30 text-[9px] font-black uppercase tracking-widest border border-white/10 px-4 py-2 rounded-full">Hindi Expert</div>
                 <div className="text-white/30 text-[9px] font-black uppercase tracking-widest border border-white/10 px-4 py-2 rounded-full">English Fluency</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes wave {
          0%, 100% { height: 15%; }
          50% { height: 80%; }
        }
        @keyframes scan {
          from { top: 0; }
          to { top: 100%; }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-wave {
          animation: wave 0.8s infinite ease-in-out;
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s infinite ease-in-out;
        }
        .animate-slide-up {
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};
