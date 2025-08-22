'use client';

import { useState, useEffect } from 'react';
import { 
  Phone, 
  PhoneCall, 
  PhoneOff, 
  Mic, 
  MicOff, 
  Calendar, 
  MessageCircle, 
  Code2, 
  User, 
  Heart,
  Loader2
} from 'lucide-react';

// VAPI types
type CallStatus = 'idle' | 'connecting' | 'connected' | 'ended';

// Vapi interface
interface Vapi {
  start: (assistantId: string) => Promise<void>;
  stop: () => Promise<void>;
  setMuted: (muted: boolean) => void;
  on: (event: string, callback: (data?: any) => void) => void;
  off: (event: string, callback: (data?: any) => void) => void;
}

export default function VapiScheduler() {
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vapi, setVapi] = useState<Vapi | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const availableDates = [
    'Sept 22nd',
    'Oct 6th', 
    'Oct 20th',
    'Nov 3rd'
  ];

  // Initialize VAPI
  useEffect(() => {
    const initVapi = async () => {
      try {
        // Dynamically import VAPI to avoid SSR issues
        const { default: VapiSDK } = await import('@vapi-ai/web');
        
        const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
        if (!publicKey) {
          setError('VAPI configuration missing. Please check environment variables.');
          return;
        }

        const vapiInstance = new VapiSDK(publicKey);
        
        // Set up event listeners
        vapiInstance.on('call-start', () => {
          setCallStatus('connected');
          setError(null);
          setIsLoading(false);
        });

        vapiInstance.on('call-end', () => {
          setCallStatus('ended');
          setIsLoading(false);
          setTimeout(() => setCallStatus('idle'), 5000); // Reset after 5 seconds
        });

        vapiInstance.on('error', (e: any) => {
          console.error('VAPI Error:', e);
          setError(`Connection error: ${e.message || 'Please try again'}`);
          setCallStatus('idle');
          setIsLoading(false);
        });

        vapiInstance.on('speech-start', () => {
          // User started speaking
        });

        vapiInstance.on('speech-end', () => {
          // User stopped speaking
        });

        setVapi(vapiInstance);
      } catch (err) {
        console.error('Failed to initialize VAPI:', err);
        setError('Failed to initialize voice system. Please refresh the page.');
      }
    };

    initVapi();
  }, []);

  const startCall = async () => {
    if (!vapi) {
      setError('Voice system not initialized. Please refresh the page.');
      return;
    }

    const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;
    if (!assistantId) {
      setError('Voice assistant not configured. Please check settings.');
      return;
    }

    try {
      setIsLoading(true);
      setCallStatus('connecting');
      setError(null);
      
      await vapi.start(assistantId);
    } catch (err: any) {
      console.error('Failed to start call:', err);
      setError(`Failed to start call: ${err.message || 'Please try again'}`);
      setCallStatus('idle');
      setIsLoading(false);
    }
  };

  const endCall = async () => {
    if (!vapi) return;
    
    try {
      setIsLoading(true);
      await vapi.stop();
    } catch (err: any) {
      console.error('Failed to end call:', err);
      setError(`Failed to end call: ${err.message}`);
    }
    setIsLoading(false);
  };

  const toggleMute = () => {
    if (!vapi) return;
    
    const newMutedState = !isMuted;
    vapi.setMuted(newMutedState);
    setIsMuted(newMutedState);
  };

  const getStatusInfo = () => {
    switch (callStatus) {
      case 'idle':
        return { text: 'Ready to Call', color: 'status-ready', icon: Phone };
      case 'connecting':
        return { text: 'Connecting...', color: 'status-connecting', icon: Loader2 };
      case 'connected':
        return { text: 'In Call', color: 'status-connected', icon: PhoneCall };
      case 'ended':
        return { text: 'Call Ended', color: 'status-ended', icon: PhoneOff };
      default:
        return { text: 'Ready to Call', color: 'status-ready', icon: Phone };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white text-center">
        <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Code2 className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Vibe Coding Course</h1>
        <p className="text-blue-100">Book your personalized coding session with Mauro</p>
      </div>

      <div className="p-6">
        {/* Error Message */}
        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Available Dates Section */}
        <div className="mb-6">
          <div className="flex items-center mb-3">
            <Calendar className="w-5 h-5 text-blue-500 mr-2" />
            <h2 className="font-semibold text-gray-800">Available Dates</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {availableDates.map((date) => (
              <div key={date} className="bg-blue-50 p-2 rounded text-center text-sm font-medium text-blue-700">
                {date}
              </div>
            ))}
          </div>
          <p className="text-gray-600 text-sm">Tell the voice assistant which date works best for you</p>
        </div>

        {/* What to Expect Section */}
        <div className="mb-6">
          <div className="flex items-center mb-3">
            <MessageCircle className="w-5 h-5 text-green-500 mr-2" />
            <h2 className="font-semibold text-gray-800">What to Expect</h2>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <User className="w-4 h-4 text-green-500 mt-1 flex-shrink-0" />
              <div>
                <h3 className="font-medium text-gray-800 text-sm">Personal Interview</h3>
                <p className="text-gray-600 text-xs">The AI will discuss your engineering background and current skills</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <Heart className="w-4 h-4 text-green-500 mt-1 flex-shrink-0" />
              <div>
                <h3 className="font-medium text-gray-800 text-sm">Vibe Coding Focus</h3>
                <p className="text-gray-600 text-xs">Explore the coding topics you love and want to teach others</p>
              </div>
            </div>
          </div>
        </div>

        {/* Call Status Display */}
        <div className="mb-6">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full ${statusInfo.color} mr-2`}></div>
              <span className="font-medium text-gray-700">{statusInfo.text}</span>
            </div>
            <StatusIcon className={`w-4 h-4 text-gray-500 ${callStatus === 'connecting' ? 'animate-spin' : ''}`} />
          </div>
        </div>

        {/* Call Controls */}
        <div className="mb-6">
          {callStatus === 'idle' && (
            <button
              onClick={startCall}
              disabled={isLoading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center transition-colors"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <Phone className="w-5 h-5 mr-2" />
              )}
              {isLoading ? 'Connecting...' : 'Start Voice Call'}
            </button>
          )}

          {callStatus === 'connecting' && (
            <div className="text-center">
              <div className="inline-flex items-center px-4 py-2 bg-yellow-100 text-yellow-800 rounded-full">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Connecting to voice assistant...
              </div>
            </div>
          )}

          {callStatus === 'connected' && (
            <div className="flex space-x-3">
              <button
                onClick={toggleMute}
                className={`flex-1 ${isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-500 hover:bg-gray-600'} text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center transition-colors`}
              >
                {isMuted ? <MicOff className="w-5 h-5 mr-2" /> : <Mic className="w-5 h-5 mr-2" />}
                {isMuted ? 'Unmute' : 'Mute'}
              </button>
              
              <button
                onClick={endCall}
                disabled={isLoading}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center transition-colors"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                ) : (
                  <PhoneOff className="w-5 h-5 mr-2" />
                )}
                {isLoading ? 'Ending...' : 'End Call'}
              </button>
            </div>
          )}

          {callStatus === 'ended' && (
            <div className="text-center">
              <div className="mb-3 p-4 bg-green-50 rounded-lg">
                <h3 className="font-semibold text-green-800 mb-1">Thank you!</h3>
                <p className="text-green-700 text-sm">Your appointment preferences have been recorded. We'll follow up with you soon!</p>
              </div>
              <button
                onClick={() => setCallStatus('idle')}
                className="text-blue-500 hover:text-blue-600 font-medium text-sm"
              >
                Start New Call
              </button>
            </div>
          )}
        </div>

        {/* Instructions Footer */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-medium text-gray-800 mb-2 text-sm">Before you call:</h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• Find a quiet environment</li>
            <li>• Allow microphone permissions when prompted</li>
            <li>• Review the available dates above</li>
            <li>• Think about your coding experience and interests</li>
          </ul>
        </div>
      </div>
    </div>
  );
}