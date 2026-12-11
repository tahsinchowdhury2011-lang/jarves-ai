/**
 * JARVES AI - Browser Speech Recognition & Text-to-Speech Engine
 * Supports Wake/Sleep Activation Codes, Custom Language (bn-BD / en-US), and Waveform State
 */

const JarvesVoice = (() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let isListening = false;
  let continuousMode = false;
  let currentLang = 'bn-BD';
  let selectedVoiceURI = 'auto';
  let ttsEnabled = true;

  let callbacks = {
    onTranscript: () => {},
    onStateChange: () => {},
    onError: () => {}
  };

  function init(config = {}) {
    currentLang = config.lang || 'bn-BD';
    selectedVoiceURI = config.voiceURI || 'auto';
    ttsEnabled = config.ttsEnabled !== undefined ? config.ttsEnabled : true;
    callbacks = { ...callbacks, ...config.callbacks };

    if (!SpeechRecognition) {
      callbacks.onError('এই ব্রাউজারে Speech Recognition সমর্থিত নয়। অনুগ্রহ করে Chrome বা Edge ব্যবহার করুন।');
      return false;
    }

    recognition = new SpeechRecognition();
    recognition.lang = currentLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isListening = true;
      callbacks.onStateChange('listening');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      callbacks.onTranscript(transcript);
    };

    recognition.onerror = (event) => {
      isListening = false;
      callbacks.onStateChange('idle');
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        callbacks.onError(`Voice Error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      isListening = false;
      callbacks.onStateChange('idle');
      if (continuousMode) {
        setTimeout(() => {
          try {
            if (continuousMode && !isListening) recognition.start();
          } catch (e) {}
        }, 450);
      }
    };

    return true;
  }

  function startListening() {
    if (!recognition) {
      callbacks.onError('ভয়েস ইনপুট এই ব্রাউজারে সাপোর্ট করছে না।');
      return;
    }
    try {
      recognition.lang = currentLang;
      if (!isListening) recognition.start();
    } catch (e) {
      console.warn('Recognition already started');
    }
  }

  function stopListening() {
    continuousMode = false;
    if (recognition && isListening) {
      recognition.stop();
    }
  }

  function setContinuous(enabled) {
    continuousMode = Boolean(enabled);
    if (continuousMode) {
      startListening();
    } else {
      stopListening();
    }
  }

  function setLanguage(lang) {
    currentLang = lang;
    if (recognition) recognition.lang = lang;
  }

  function setVoiceURI(uri) {
    selectedVoiceURI = uri;
  }

  function setTtsEnabled(enabled) {
    ttsEnabled = Boolean(enabled);
  }

  function getAvailableVoices() {
    if (!('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
  }

  function speak(text) {
    if (!ttsEnabled || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();

    // Clean markdown symbols before speaking
    const cleanText = text.replace(/[*#_`]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);

    const voices = getAvailableVoices();
    if (selectedVoiceURI !== 'auto') {
      const match = voices.find(v => v.voiceURI === selectedVoiceURI);
      if (match) utterance.voice = match;
    } else {
      // Auto detect Bengali vs English characters
      const hasBangla = /[ঀ-৿]/.test(cleanText);
      const targetLang = hasBangla ? 'bn' : 'en';
      const preferred = voices.find(v => v.lang.toLowerCase().startsWith(targetLang));
      if (preferred) utterance.voice = preferred;
      utterance.lang = hasBangla ? 'bn-BD' : 'en-US';
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => callbacks.onStateChange('speaking');
    utterance.onend = () => callbacks.onStateChange(isListening ? 'listening' : 'idle');
    utterance.onerror = () => callbacks.onStateChange('idle');

    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      callbacks.onStateChange(isListening ? 'listening' : 'idle');
    }
  }

  return {
    init,
    startListening,
    stopListening,
    setContinuous,
    setLanguage,
    setVoiceURI,
    setTtsEnabled,
    getAvailableVoices,
    speak,
    stopSpeaking,
    isSupported: () => Boolean(SpeechRecognition)
  };
})();
