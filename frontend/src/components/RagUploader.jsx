import React, { useState } from 'react';

const API_BASE = "http://127.0.0.1:8000/api";

const RagUploader = () => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState('');

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) return;

        setUploading(true);
        setMessage('');

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch(`${API_BASE}/upload`, {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (res.ok) {
                setMessage(`Success! Extracted ${data.chunks_added} logic chunks from ${data.filename} into Vector DB.`);
                setFile(null);
                e.target.reset();
            } else {
                setMessage(`Error: ${data.detail}`);
            }
        } catch (err) {
            setMessage(`Network Error: ${err.message}`);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <div className="flex items-center gap-3 mb-2">
                <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                    </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-800">Authoritative Grounding (RAG)</h3>
            </div>

            <p className="text-sm text-slate-500 mb-4 pl-11">
                Upload PDFs or documentation. The IBM firewall will rigorously cross-check the LLM's responses against these files using the DeBERTa semantic contradiction engine.
            </p>

            <form onSubmit={handleUpload} className="flex gap-4 items-center bg-slate-50 p-4 rounded-lg border border-dashed border-slate-300">
                <input
                    type="file"
                    accept=".pdf,.txt"
                    onChange={e => setFile(e.target.files[0])}
                    className="block w-full text-sm text-slate-500
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-md file:border-0
                        file:text-sm file:font-semibold
                        file:bg-indigo-50 file:text-indigo-700
                        hover:file:bg-indigo-100 cursor-pointer"
                />
                <button
                    type="submit"
                    disabled={!file || uploading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium text-sm disabled:opacity-50 min-w-[120px] transition-colors"
                >
                    {uploading ? 'Processing...' : 'Ingest to DB'}
                </button>
            </form>

            {message && (
                <div className={`mt-3 text-sm font-medium pl-1 ${message.startsWith('Error') || message.startsWith('Network') ? 'text-red-500' : 'text-green-600'}`}>
                    {message}
                </div>
            )}
        </div>
    );
};

export default RagUploader;
