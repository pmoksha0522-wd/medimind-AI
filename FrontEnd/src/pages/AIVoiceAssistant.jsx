import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { ArrowLeft, Bot, Volume2, VolumeX, Square, Trash2, Mic, MicOff, Send, AlertTriangle, Headphones } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/ai-voice-assistant.css";

const API_URL = "http://localhost:5000/api/chatbot";
const LANGUAGES = {
  en: { label: "🇬🇧 English", speech: "en-IN", greeting: "Hello. I can share general health information. What would you like to ask?" },
  hi: { label: "🇮🇳 हिंदी (Hindi)", speech: "hi-IN", greeting: "नमस्ते। मैं सामान्य स्वास्थ्य जानकारी दे सकता हूँ। आप क्या पूछना चाहेंगे?" },
  gu: { label: "🇮🇳 ગુજરાતી (Gujarati)", speech: "gu-IN", greeting: "નમસ્તે. હું સામાન્ય આરોગ્ય માહિતી આપી શકું છું. તમે શું પૂછવા માંગો છો?" }
};

export default function AIVoiceAssistant() {
  const [language, setLanguage] = useState("en");
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("Ready to talk");
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [draft, setDraft] = useState("");
  const [interim, setInterim] = useState("");
  const [microphoneState, setMicrophoneState] = useState("unknown");
  const conversationId = useRef(null);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesRef = useRef([]);
  const mutedRef = useRef(false);

  useEffect(() => { messagesRef.current = messages; messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { mutedRef.current = muted; if (muted) window.speechSynthesis?.cancel(); }, [muted]);
  useEffect(() => () => { recognitionRef.current?.abort?.(); window.speechSynthesis?.cancel(); }, []);

  const speak = useCallback((text, selectedLanguage = language) => {
    if (mutedRef.current || !window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGES[selectedLanguage].speech;
    const voices = window.speechSynthesis.getVoices();
    const prefix = LANGUAGES[selectedLanguage].speech.toLowerCase().split("-")[0];
    const match = voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix));
    if (match) utterance.voice = match;
    utterance.onstart = () => setStatus("Speaking...");
    utterance.onend = () => setStatus("Ready to talk");
    utterance.onerror = () => setStatus("Ready to talk");
    window.speechSynthesis.speak(utterance);
  }, [language]);

  const sendQuestion = useCallback(async (rawText) => {
    const content = rawText.trim();
    if (!content || busy) return;
    setError(""); setDraft(""); setInterim(""); setBusy(true); setStatus("Processing your question...");
    setMessages((current) => [...current, { role: "patient", content }]);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      if (!conversationId.current) {
        const start = await axios.post(`${API_URL}/conversations`, {}, { headers });
        conversationId.current = start.data.conversation?._id;
        if (!conversationId.current) throw new Error("Could not start a secure conversation.");
      }
      const response = await axios.post(`${API_URL}/conversations/${conversationId.current}/messages`, { content, language }, { headers });
      const answer = response.data?.data?.aiMessage?.content;
      if (!answer) throw new Error("The AI service did not return a response. Please try again.");
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
      setStatus("AI is responding...");
      speak(answer, language);
      if (response.data.data.emergencyFlagRaised) setError("Possible emergency symptoms were detected. Stop this conversation and contact emergency services now. In India, call 112 or 108, or ask someone nearby to call.");
    } catch (err) {
      const detail = err.response?.data?.message || err.response?.data?.data?.aiMessage?.content || err.message;
      setError(detail || "Unable to process your request. Please try again.");
      setMessages((current) => current.filter((message, index) => !(index === current.length - 1 && message.role === "patient" && message.content === content)));
    } finally { setBusy(false); if (!window.speechSynthesis?.speaking) setStatus("Ready to talk"); }
  }, [busy, language, speak]);

  const startListening = async () => {
    setError("");
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setError("Speech recognition is unavailable in this browser. Try a current version of Chrome or Edge, or type your question below."); return; }
    if (listening) { recognitionRef.current?.stop(); return; }
    if (!window.isSecureContext) {
      setMicrophoneState("insecure");
      setError("This page is open on a network address without HTTPS, so your browser blocks microphone access. Open http://localhost:5173 on this computer, or serve MediMind over HTTPS to use the microphone from another device.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicrophoneState("unsupported");
      setError("This browser does not provide microphone access to this page. Open MediMind in a current Chrome or Edge browser over HTTPS or localhost, or type your question below.");
      return;
    }

    // SpeechRecognition can report the vague `audio-capture` error when there
    // is no usable input device or permission is blocked. Check the real input
    // first so the patient gets a useful browser/device-level explanation.
    let microphoneStream;
    try {
      microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (!devices.some((device) => device.kind === "audioinput")) {
        microphoneStream.getTracks().forEach((track) => track.stop());
        setMicrophoneState("missing");
        setError("No microphone input was found. Connect or enable a microphone in your device settings, then try again.");
        return;
      }
      setMicrophoneState("ready");
      microphoneStream.getTracks().forEach((track) => track.stop());
    } catch (microphoneError) {
      const errorName = microphoneError?.name;
      setMicrophoneState(errorName === "NotAllowedError" || errorName === "PermissionDeniedError" ? "denied" : errorName === "NotFoundError" || errorName === "DevicesNotFoundError" ? "missing" : "unavailable");
      if (errorName === "NotAllowedError" || errorName === "PermissionDeniedError" || errorName === "SecurityError") {
        setError("Microphone permission is blocked. Allow microphone access for this site in your browser’s site settings, and make sure microphone access is enabled for the browser in your operating-system privacy settings.");
      } else if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError") {
        setError("No microphone input was found. Connect or enable a microphone in your device settings, then try again.");
      } else if (errorName === "NotReadableError" || errorName === "TrackStartError" || errorName === "AbortError") {
        setError("Your microphone is present but could not be opened. Close other apps using it, check the operating-system input device, and try again.");
      } else {
        setError(`Could not access a microphone${errorName ? ` (${errorName})` : ""}. Check browser and operating-system microphone permissions, then try again.`);
      }
      return;
    }
    window.speechSynthesis?.cancel();
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = LANGUAGES[language].speech;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => { setListening(true); setStatus("Listening..."); };
    recognition.onresult = (event) => {
      let finalText = ""; let liveText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
        else liveText += event.results[i][0].transcript;
      }
      setInterim(liveText);
      if (finalText.trim()) { setDraft(finalText.trim()); setInterim(""); recognition.stop(); }
    };
    recognition.onerror = (event) => {
      setListening(false); setStatus("Ready to talk");
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setError("Microphone permission denied. Allow microphone access in your browser settings, or type your question below.");
      else if (event.error === "audio-capture") setError(microphoneState === "ready" ? "Your browser could access a microphone, but its speech-recognition service could not capture audio. Check the selected input device and browser speech-service settings, then retry. You can also type your question below." : "The browser speech service could not capture microphone audio. Check site and operating-system microphone permissions and try again.");
      else if (event.error === "network") setError("Speech recognition could not reach the browser's speech service. Check your internet connection and try again, or type your question below.");
      else if (event.error !== "aborted" && event.error !== "no-speech") setError(`Speech recognition error: ${event.error}. You can type your question instead.`);
      else if (event.error === "no-speech") setError("No speech was detected. Please try again or type your question.");
    };
    recognition.onend = () => { setListening(false); setInterim(""); setStatus((current) => current === "Listening..." ? "Ready to talk" : current); };
    try { recognition.start(); } catch (startError) {
      const message = startError?.name === "NotAllowedError"
        ? "Microphone permission denied. Allow microphone access in your browser settings, then try again."
        : startError?.name === "InvalidStateError"
          ? "The microphone is already starting. Wait a moment and try again."
          : "Could not start the microphone. Check that a microphone is connected and enabled, then try again.";
      setError(message); setListening(false);
    }
  };

  const clearConversation = () => {
    recognitionRef.current?.abort?.(); window.speechSynthesis?.cancel();
    setMessages([]); setDraft(""); setInterim(""); setError(""); setStatus("Ready to talk"); conversationId.current = null;
  };

  return <main className="voice-assistant-page">
    <header className="voice-page-heading"><Link to="/" className="voice-back"><ArrowLeft size={18} /> Dashboard</Link><span className="voice-heading-tag"><Headphones size={15} /> PRIVATE HEALTH CONVERSATION</span></header>
    <section className="voice-shell">
      <div className="voice-topline"><div className="voice-brand-icon"><Bot size={24} /></div><div><h1>AI Voice Healthcare Assistant</h1><p>Talk to your AI healthcare assistant in your preferred language.</p></div></div>
      <div className="voice-controls"><label htmlFor="voice-language">Conversation language</label><select id="voice-language" value={language} disabled={busy || listening} onChange={(event) => setLanguage(event.target.value)}>{Object.entries(LANGUAGES).map(([code, item]) => <option key={code} value={code}>{item.label}</option>)}</select><span className="voice-language-note">Speech recognition and replies use this language.</span><button type="button" className="voice-icon-button" aria-label="Mute voice responses" title={muted ? "Unmute voice responses" : "Mute voice responses"} onClick={() => setMuted((value) => !value)}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}{muted ? "Unmute" : "Mute"}</button><button type="button" className="voice-icon-button" onClick={() => { window.speechSynthesis?.cancel(); setStatus("Ready to talk"); }}><Square size={15} />Stop audio</button><button type="button" className="voice-icon-button voice-clear" onClick={clearConversation}><Trash2 size={16} />Clear</button></div>
      <div className="voice-status" role="status"><span className={`voice-status-dot ${listening ? "is-listening" : busy ? "is-busy" : ""}`} />{status}{listening && <span className="voice-wave" aria-label="Listening"><i /><i /><i /><i /><i /><i /><i /></span>}</div>
      <div className="voice-transcript" aria-live="polite"><strong>Your speech</strong><p>{draft || interim || "Your recognized words will appear here."}</p>{draft && <button type="button" disabled={busy} onClick={() => sendQuestion(draft)}><Send size={15} />Send recognized question</button>}</div>
      <div className="voice-messages" aria-live="polite">{messages.length === 0 ? <div className="voice-welcome"><div className="voice-welcome-icon"><Mic size={25} /></div><h2>{LANGUAGES[language].greeting}</h2><p>Choose your language, then start speaking or type a question.</p></div> : messages.map((message, index) => <article className={`voice-message ${message.role}`} key={`${index}-${message.role}`}><div className="voice-message-avatar">{message.role === "assistant" ? <Bot size={17} /> : "You"}</div><div className="voice-message-body"><span>{message.role === "assistant" ? "MediMind AI" : "You"}</span><p>{message.content}</p>{message.role === "assistant" && <button type="button" aria-label="Replay response" title="Replay response" onClick={() => speak(message.content)}><Volume2 size={16} /> Replay</button>}</div></article>)}</div>
      <form className="voice-compose" onSubmit={(event) => { event.preventDefault(); sendQuestion(draft); }}><button type="button" className={`voice-mic-button ${listening ? "active" : ""}`} disabled={busy} onClick={startListening} aria-label={listening ? "Stop listening" : "Start talking"}>{listening ? <MicOff size={21} /> : <Mic size={21} />}</button><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={listening ? "Listening to your voice…" : "Or type your health question here"} aria-label="Your health question" disabled={busy} /><button type="submit" className="voice-send-button" disabled={!draft.trim() || busy}>{busy ? "Processing…" : <><Send size={17} /> Send</>}</button></form>
      {error && <div className="voice-error" role="alert"><AlertTriangle size={18} /><p>{error}</p></div>}
      <aside className="voice-safety"><AlertTriangle size={17} /><p>This assistant shares general health education only. It cannot diagnose or prescribe, and it does not replace a qualified clinician. For severe or urgent symptoms, contact emergency services now (India: <a href="tel:112">112</a> or <a href="tel:108">108</a>). Do not wait for an AI reply.</p></aside>
    </section>
  </main>;
}
