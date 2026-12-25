import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Bot, Loader2, MessageCircle, Minimize2, Plus, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ChatInterface from "./ChatInterface";
import "../styles/site-chat-assistant.css";

export default function SiteChatAssistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!user?.role) return null;

  const openAssistant = async () => {
    if (user.role !== "patient") {
      navigate("/chatbot");
      return;
    }
    setOpen(true);
    if (conversationId) return;
    setLoading(true);
    setError("");
    try {
      const response = await axios.post("http://localhost:5000/api/chatbot/conversations", {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setConversationId(response.data?.conversation?._id || "");
      if (!response.data?.conversation?._id) setError("Could not start an assistant conversation.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to start the AI assistant.");
    } finally { setLoading(false); }
  };

  return <>
    {open && <section className="site-chat-panel" aria-label="MediMind AI assistant">
      <header className="site-chat-header"><div className="site-chat-brand"><span><Bot size={19} /></span><div><strong>MediMind AI</strong><small>Health assistant</small></div></div><div><button type="button" onClick={() => { setConversationId(""); setError(""); setLoading(false); }} aria-label="Start a new chat"><Plus size={17} /></button><button type="button" onClick={() => setOpen(false)} aria-label="Minimize assistant"><Minimize2 size={17} /></button></div></header>
      {loading ? <div className="site-chat-loading"><Loader2 size={22} className="site-chat-spin" />Starting your conversation…</div> : error ? <div className="site-chat-error">{error}<button onClick={() => { setConversationId(""); openAssistant(); }}>Try again</button></div> : conversationId ? <div className="site-chat-content"><ChatInterface key={conversationId} conversationId={conversationId} /></div> : null}
    </section>}
    <button type="button" className={`site-chat-launcher ${open ? "is-open" : ""}`} onClick={open ? () => setOpen(false) : openAssistant} aria-label={open ? "Close MediMind AI assistant" : "Open MediMind AI assistant"} title="MediMind AI assistant">{open ? <X size={22} /> : <><MessageCircle size={22} /><span>AI Assistant</span></>}</button>
  </>;
}
