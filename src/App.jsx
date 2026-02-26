import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import Tesseract from 'tesseract.js';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Upload,
    X,
    Clipboard,
    Check,
    RotateCcw,
    Loader2,
    FileText,
    Image as ImageIcon,
    Languages
} from 'lucide-react';
import './App.css';

function App() {
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState('idle'); // idle, processing, completed, error
    const [text, setText] = useState('');
    const [copied, setCopied] = useState(false);
    const [language, setLanguage] = useState('eng');
    const [mode, setMode] = useState('local'); // 'local' or 'cloud'

    const onDrop = useCallback((acceptedFiles) => {
        const file = acceptedFiles[0];
        if (file) {
            setImage(file);
            const reader = new FileReader();
            reader.onload = () => setImagePreview(reader.result);
            reader.readAsDataURL(file);
            setText('');
            setProgress(0);
            setStatus('idle');
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        multiple: false
    });

    const performLocalOCR = async () => {
        try {
            const result = await Tesseract.recognize(
                image,
                language,
                {
                    logger: (m) => {
                        if (m.status === 'recognizing text') {
                            setProgress(parseInt(m.progress * 100));
                        }
                    }
                }
            );
            setText(result.data.text);
            setStatus('completed');
        } catch (error) {
            console.error('Local OCR Error:', error);
            setStatus('error');
        }
    };

    const performCloudOCR = async () => {
        const formData = new FormData();
        formData.append('image', image);
        formData.append('language', language);

        try {
            // Simulated progress for API
            const interval = setInterval(() => {
                setProgress(prev => (prev < 90 ? prev + 10 : prev));
            }, 500);

            const response = await fetch('/api/ocr', {
                method: 'POST',
                body: formData,
            });

            clearInterval(interval);
            setProgress(100);

            if (!response.ok) throw new Error('API request failed');

            const data = await response.json();
            setText(data.text);
            setStatus('completed');
        } catch (error) {
            console.error('Cloud OCR Error:', error);
            setStatus('error');
        }
    };

    const performOCR = async () => {
        if (!image) return;
        setStatus('processing');
        setProgress(0);

        if (mode === 'local') {
            await performLocalOCR();
        } else {
            await performCloudOCR();
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const reset = () => {
        setImage(null);
        setImagePreview(null);
        setText('');
        setProgress(0);
        setStatus('idle');
    };

    return (
        <div className="container">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
            >
                <header className="header">
                    <div className="logo-container">
                        <div className="logo-icon">
                            <FileText size={24} color="#6366f1" />
                        </div>
                        <h1>AI OCR Engine</h1>
                    </div>
                    <p>Extract high-quality text from images effortlessly</p>

                    <div className="mode-toggle">
                        <button
                            className={`mode-btn ${mode === 'local' ? 'active' : ''}`}
                            onClick={() => setMode('local')}
                            disabled={status === 'processing'}
                        >
                            <ImageIcon size={16} />
                            Local OCR
                        </button>
                        <button
                            className={`mode-btn ${mode === 'cloud' ? 'active' : ''}`}
                            onClick={() => setMode('cloud')}
                            disabled={status === 'processing'}
                        >
                            <Languages size={16} />
                            Cloud API
                        </button>
                    </div>
                </header>

                <main className="content">
                    <AnimatePresence mode="wait">
                        {status === 'idle' && !image && (
                            <motion.div
                                key="dropzone"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                {...getRootProps()}
                                className={`dropzone ${isDragActive ? 'active' : ''}`}
                            >
                                <input {...getInputProps()} />
                                <div className="dropzone-content">
                                    <div className="upload-icon">
                                        <Upload size={48} />
                                    </div>
                                    <h3>Drop your image here</h3>
                                    <p>Or click to browse from device</p>
                                    <span className="file-hint">Supports PNG, JPG, WEBP</span>
                                </div>
                            </motion.div>
                        )}

                        {image && status !== 'completed' && (
                            <motion.div
                                key="preview"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="preview-container"
                            >
                                <div className="preview-image-wrapper">
                                    <img src={imagePreview} alt="Preview" className="preview-image" />
                                    <button className="remove-btn" onClick={reset}>
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="controls">
                                    <div className="language-selector">
                                        <Languages size={18} />
                                        <select
                                            value={language}
                                            onChange={(e) => setLanguage(e.target.value)}
                                            disabled={status === 'processing'}
                                        >
                                            <option value="eng">English</option>
                                            <option value="fra">French</option>
                                            <option value="deu">German</option>
                                            <option value="spa">Spanish</option>
                                            <option value="jpn">Japanese</option>
                                            <option value="chi_sim">Chinese</option>
                                        </select>
                                    </div>

                                    {status === 'processing' ? (
                                        <div className="progress-container">
                                            <div className="progress-bar">
                                                <motion.div
                                                    className="progress-fill"
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${progress}%` }}
                                                />
                                            </div>
                                            <div className="progress-info">
                                                <span className="loader-span">
                                                    <Loader2 className="spinner" size={16} />
                                                    Processing...
                                                </span>
                                                <span className="percentage">{progress}%</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <button className="primary-btn" onClick={performOCR}>
                                            Extract Text
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {status === 'completed' && (
                            <motion.div
                                key="result"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="result-container"
                            >
                                <div className="result-header">
                                    <h3>Extracted Text</h3>
                                    <div className="result-actions">
                                        <button className="action-btn" onClick={copyToClipboard}>
                                            {copied ? <Check size={18} color="#10b981" /> : <Clipboard size={18} />}
                                            {copied ? 'Copied' : 'Copy'}
                                        </button>
                                        <button className="action-btn" onClick={reset}>
                                            <RotateCcw size={18} />
                                            Scan Another
                                        </button>
                                    </div>
                                </div>
                                <div className="text-area">
                                    <pre>{text}</pre>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </main>

                <footer className="footer">
                    <p>Powered by Tesseract.js WebAssembly Engine</p>
                </footer>
            </motion.div>
        </div>
    );
}

export default App;
