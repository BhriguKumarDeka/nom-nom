import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export type VoiceStatus =
  | 'idle'
  | 'listening'
  | 'review'
  | 'unsupported'
  | 'error';

function mapVoiceError(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was blocked. Allow microphone permission in your browser settings, or type your item instead.';
    case 'no-speech':
      return 'No speech was heard. Try again or type your item below.';
    case 'audio-capture':
      return 'No microphone was found on this device. You can keep typing as usual.';
    case 'network':
      return 'Voice recognition needs an internet connection right now. Text input works offline!';
    case 'aborted':
      return 'Voice input stopped.';
    default:
      return 'Voice input could not complete. Please type your item instead.';
  }
}

export function useVoiceInput() {
  const isSupported = Boolean(getSpeechRecognitionCtor());
  const [status, setStatus] = useState<VoiceStatus>(
    isSupported ? 'idle' : 'unsupported',
  );
  const [transcript, setTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const latestTranscriptRef = useRef('');

  const stop = useCallback(() => {
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
  }, []);

  const clearReview = useCallback(() => {
    setTranscript('');
    latestTranscriptRef.current = '';
    setErrorMessage(null);
    setStatus(getSpeechRecognitionCtor() ? 'idle' : 'unsupported');
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatus('unsupported');
      setErrorMessage(
        'Voice input is not supported in this browser. Normal text input is ready anytime.',
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }

    setErrorMessage(null);
    setTranscript('');
    latestTranscriptRef.current = '';

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setStatus('listening');
      };

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result && result[0]) {
            combined += result[0].transcript;
          }
        }
        const cleaned = combined.trim();
        latestTranscriptRef.current = cleaned;
        setTranscript(cleaned);
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted' && latestTranscriptRef.current) {
          setStatus('review');
          return;
        }
        setErrorMessage(mapVoiceError(event.error));
        setStatus('error');
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setStatus((prev) => {
          if (prev === 'error' || prev === 'unsupported') return prev;
          return latestTranscriptRef.current ? 'review' : 'idle';
        });
      };

      recognitionRef.current = recognition;
      setStatus('listening');
      recognition.start();
    } catch {
      setStatus('error');
      setErrorMessage(
        'Could not start voice recognition on this device. Please type your item instead.',
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    status,
    transcript,
    setTranscript,
    errorMessage,
    start,
    stop,
    clearReview,
  };
}
