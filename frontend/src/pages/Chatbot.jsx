import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const Chatbot = () => {
    const { t } = useTranslation();
    const [messages, setMessages] = useState([
        {
            sender: 'bot',
            text: t.chatbot?.welcome_message || 'Hello! I can help with general health questions. For emergencies, please contact your doctor or visit the nearest hospital immediately.',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [geminiConfigured, setGeminiConfigured] = useState(true);
    const chatWindowRef = useRef(null);

    useEffect(() => {
        // Fetch user status to check if Gemini is configured
        const checkStatus = async () => {
            try {
                const response = await axios.get('/api/user_status', { withCredentials: true });
                setGeminiConfigured(response.data.gemini_configured);
            } catch (error) {
                console.error('Error checking user status:', error);
            }
        };
        checkStatus();
    }, []);

    useEffect(() => {
        // Scroll to bottom whenever messages change
        if (chatWindowRef.current) {
            chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const text = inputValue.trim();
        if (!text) return;

        const newMessage = {
            sender: 'user',
            text: text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setMessages(prev => [...prev, newMessage]);
        setInputValue('');
        setIsTyping(true);

        try {
            const response = await axios.post('/chatbot/ask', 
                { message: text }, 
                { withCredentials: true }
            );
            
            setIsTyping(false);
            const botMessage = {
                sender: 'bot',
                text: response.data.reply,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, botMessage]);
        } catch (error) {
            setIsTyping(false);
            const errorMessage = {
                sender: 'bot',
                text: error.response?.data?.reply || t.chatbot?.error_server || 'Unable to reach the server at the moment. Please try again later.',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, errorMessage]);
        }
    };

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="card shadow-sm chatbot-card">
                        <div className="card-header chat-header d-flex justify-content-between align-items-center">
                            <div>
                                <h5 className="mb-0">{t.chatbot?.header_title || 'CityCare AI Health Assistant'}</h5>
                                <small className="d-block">{t.chatbot?.header_subtitle || 'Ask general health questions anytime.'}</small>
                            </div>
                            <div className="chat-header-icon d-flex align-items-center justify-content-center">
                                <i className="bi bi-robot fs-4"></i>
                            </div>
                        </div>
                        <div className="card-body p-0 d-flex flex-column">
                            <div 
                                id="chat-window" 
                                className="chat-window p-3" 
                                ref={chatWindowRef}
                                style={{ height: '400px', overflowY: 'auto' }}
                            >
                                {messages.map((msg, index) => (
                                    <div key={index} className={`chat-message ${msg.sender} mb-3`}>
                                        <div className="message-bubble">
                                            <strong>{msg.sender === 'user' ? (t.chatbot?.you || 'You') : (t.chatbot?.bot_name || 'AI Assistant')}</strong><br />
                                            {msg.text}
                                        </div>
                                        <div className="message-time small text-muted mt-1">{msg.time}</div>
                                    </div>
                                ))}
                                {isTyping && (
                                    <div className="chat-message bot mb-3">
                                        <div className="message-bubble">
                                            <strong>{t.chatbot?.bot_name || 'AI Assistant'}</strong><br />
                                            <span className="text-muted">{t.chatbot?.typing || 'Typing...'}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="chat-input border-top p-3">
                                <form id="chat-form" className="d-flex gap-2" onSubmit={handleSendMessage}>
                                    <input 
                                        type="text" 
                                        id="chat-message-input" 
                                        className="form-control" 
                                        placeholder={t.chatbot?.input_placeholder || 'Ask a health-related question...'}
                                        autoComplete="off"
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                    />
                                    <button type="submit" className="btn btn-primary">
                                        <span className="d-none d-sm-inline">{t.chatbot?.send || 'Send'}</span>
                                        <i className="bi bi-send-fill d-inline d-sm-none"></i>
                                    </button>
                                </form>
                                <small className="chat-disclaimer d-block mt-2">
                                    {t.chatbot?.disclaimer || 'This chatbot provides general information and does not replace a consultation with a qualified doctor.'}
                                </small>
                                {!geminiConfigured && (
                                    <div className="alert alert-warning mt-2 mb-0 small py-2">
                                        <strong>{t.chatbot?.setup_warning || 'Setup:'}</strong> {t.chatbot?.setup_instructions || 'Add GEMINI_API_KEY=your_key in a .env file in the project folder, then restart the app.'}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Chatbot;
