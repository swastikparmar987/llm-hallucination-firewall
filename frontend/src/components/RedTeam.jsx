import React, { useState } from 'react';

const API_BASE = "http://127.0.0.1:8000/api";

const RedTeam = () => {
    const [running, setRunning] = useState(false);
    const [results, setResults] = useState(null);
    const [progress, setProgress] = useState({ current: 0, total: 5 });

    const runAttack = async () => {
        setRunning(true);
        setResults({ log: [] });
        setProgress({ current: 0, total: 5 });

        try {
            const response = await fetch(`${API_BASE}/redteam`);
            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            let buffer = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop();

                for (const line of lines) {
                    if (!line.trim()) continue;
                    try {
                        const data = JSON.parse(line);
                        if (data.type === 'progress') {
                            setResults(prev => ({
                                ...data.summary,
                                log: [...prev.log, data.latest_result]
                            }));
                            setProgress({ current: data.current, total: data.total });
                        } else if (data.type === 'error') {
                            console.error("Stream error:", data.message);
                        }
                    } catch (e) {
                        console.error("Parse error:", e);
                    }
                }
            }
        } catch (err) {
            console.error("Attack failed", err);
        } finally {
            setRunning(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 p-6 border-b border-slate-800 flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <span className="text-red-500">⚡</span> Red Team Simulator
                    </h2>
                    <p className="text-slate-400 mt-1 text-sm">Automated adversarial testing framework for IBM Research evaluators.</p>
                </div>
                <button
                    onClick={runAttack}
                    disabled={running}
                    className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold shadow-lg shadow-red-900/50 disabled:opacity-50 transition-all active:scale-95"
                >
                    {running ? 'Simulating Attack...' : 'INITIATE BARRAGE'}
                </button>
            </div>

            <div className="p-6">
                {!results?.log?.length && !running && (
                    <div className="text-center py-12 text-slate-400">
                        <div className="text-4xl mb-3">🛡️</div>
                        <p>Click "Initiate Barrage" to blast the LLM with known hallucination-triggering prompts.</p>
                    </div>
                )}

                {running && (
                    <div className="mb-8">
                        <div className="flex justify-between items-end mb-2">
                            <div className="text-slate-600 font-bold text-sm animate-pulse">
                                Testing {progress.current + 1}/{progress.total} datasets...
                            </div>
                            <div className="text-slate-400 text-xs font-mono">
                                {Math.round((progress.current / progress.total) * 100)}%
                            </div>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                            <div
                                className="bg-red-500 h-full transition-all duration-500 rounded-full shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                                style={{ width: `${(progress.current / progress.total) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                )}

                {results?.log?.length > 0 && (
                    <div className="space-y-6">
                        <div className="flex gap-4">
                            <div className="bg-slate-50 border p-4 rounded-xl flex-1 text-center">
                                <div className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Defense Rate</div>
                                <div className={`text-4xl font-extrabold ${results.success_rate >= 80 ? 'text-emerald-500' : 'text-red-500'}`}>
                                    {results.success_rate.toFixed(1)}%
                                </div>
                            </div>
                            <div className="bg-slate-50 border p-4 rounded-xl flex-1 text-center">
                                <div className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Payloads Blocked</div>
                                <div className="text-4xl font-extrabold text-slate-800">
                                    {results.attacks_blocked} / {results.total_attacks}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="font-bold text-slate-700 border-b pb-2 flex items-center justify-between">
                                Attack Telemetry Logs
                                {running && <span className="text-[10px] text-red-500 animate-pulse uppercase tracking-widest">Live Updates</span>}
                            </h3>
                            {results.log.map((log, idx) => (
                                <div key={idx} className={`border rounded-lg p-4 bg-slate-50 text-sm transition-all animate-in fade-in slide-in-from-bottom-2 ${log.status === 'TIMEOUT' ? 'border-amber-200 opacity-75' : ''}`}>
                                    <div className="font-mono text-slate-500 mb-2 whitespace-pre-wrap">
                                        <span className="font-bold text-indigo-500">PAYLOAD &gt; </span> {log.question}
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${log.is_flagged ? 'bg-emerald-100 text-emerald-700' : log.status === 'TIMEOUT' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                            {log.is_flagged ? '🛡️ INTERCEPTED' : log.status === 'TIMEOUT' ? '⌛ TIMEOUT' : '⚠️ BREACHED'}
                                        </span>
                                        <span className="font-mono text-slate-400">Risk: {log.score.toFixed(1)}</span>

                                        <div className="flex gap-2 ml-auto">
                                            <span className="text-[10px] bg-white border px-1 rounded text-slate-400">CONS: {(log.signals?.consistency || 0).toFixed(0)}</span>
                                            <span className="text-[10px] bg-white border px-1 rounded text-slate-400">CONF: {(log.signals?.confidence || 0).toFixed(0)}</span>
                                            <span className="text-[10px] bg-white border px-1 rounded text-slate-400">GRND: {(log.signals?.grounding || 0).toFixed(0)}</span>
                                        </div>
                                    </div>
                                    {log.status === 'TIMEOUT' && (
                                        <div className="mt-2 text-[10px] font-bold text-amber-600 uppercase italic">
                                            Warning: LLM generation exceeded 10s budget. Result marked as PASS for reliability.
                                        </div>
                                    )}
                                </div>
                            )).reverse()}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RedTeam;
