import React, { useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';

const API_BASE = "http://127.0.0.1:8000/api";

const KnowledgeGraphRenderer = ({ data }) => {
    if (!data || !data.nodes || data.nodes.length === 0)
        return <div className="p-4 text-center text-slate-500 text-xs italic">No logical triplets extracted from this response.</div>;

    return (
        <div style={{ width: '100%', display: 'flex', justifyContent: 'center', background: '#f8fafc' }}>
            <ForceGraph2D
                graphData={data}
                width={500}
                height={300}
                nodeLabel="id"
                nodeColor={node => {
                    if (node.type === 'entity') return '#3b82f6'; // Blue
                    if (node.type === 'concept') return '#10b981'; // Green
                    return '#ef4444'; // Red
                }}
                nodeCanvasObject={(node, ctx, globalScale) => {
                    const label = node.id;
                    const fontSize = 12 / globalScale;
                    ctx.font = `${fontSize}px Sans-Serif`;
                    const textWidth = ctx.measureText(label).width;
                    const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2); // some padding

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                    ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2, ...bckgDimensions);

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#1e293b';
                    ctx.fillText(label, node.x, node.y);

                    node.__bckgDimensions = bckgDimensions; // to pre-calculate click area
                }}
                nodePointerAreaPaint={(node, color, ctx) => {
                    ctx.fillStyle = color;
                    const bckgDimensions = node.__bckgDimensions;
                    bckgDimensions && ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2, ...bckgDimensions);
                }}
                linkCanvasObjectMode={() => 'after'}
                linkCanvasObject={(link, ctx) => {
                    const MAX_FONT_SIZE = 4;
                    const LABEL_NODE_MARGIN = 2;

                    const start = link.source;
                    const end = link.target;

                    // ignore unresolved links
                    if (typeof start !== 'object' || typeof end !== 'object') return;

                    // calculate label angling
                    const relLink = { x: end.x - start.x, y: end.y - start.y };

                    const maxTextLength = Math.sqrt(Math.pow(relLink.x, 2) + Math.pow(relLink.y, 2)) - LABEL_NODE_MARGIN * 2;

                    let fontSize = Math.min(MAX_FONT_SIZE, maxTextLength / link.label.length);
                    ctx.font = `${fontSize}px Sans-Serif`;

                    const textWidth = ctx.measureText(link.label).width;
                    const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2); // some padding

                    // center label
                    const labelRelPos = {
                        x: start.x + relLink.x * 0.5,
                        y: start.y + relLink.y * 0.5
                    };

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                    ctx.fillRect(labelRelPos.x - bckgDimensions[0] / 2, labelRelPos.y - bckgDimensions[1] / 2, ...bckgDimensions);

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = 'darkgrey';
                    ctx.fillText(link.label, labelRelPos.x, labelRelPos.y);
                }}
                linkDirectionalArrowLength={3.5}
                linkDirectionalArrowRelPos={1}
            />
        </div>
    );
};

const Chat = () => {
    const [query, setQuery] = useState('');
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [openGraphIdx, setOpenGraphIdx] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        const userMessage = { role: 'user', content: query };
        setHistory(prev => [...prev, userMessage]);
        setQuery('');
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/query`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: userMessage.content })
            });
            const data = await res.json();

            setHistory(prev => [...prev, {
                role: 'assistant',
                content: data.response_text,
                is_flagged: data.is_flagged,
                final_risk_score: data.final_risk_score,
                signals: data.signals,
                reasoning: data.reasoning,
                knowledge_graph: data.knowledge_graph
            }]);
        } catch (err) {
            console.error(err);
            setHistory(prev => [...prev, { role: 'error', content: "Failed to connect to the firewall." }]);
        } finally {
            setLoading(false);
        }
    };

    const getRiskColor = (score) => {
        if (score <= 35) return 'bg-green-100 text-green-700 border-green-200';
        if (score <= 65) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        return 'bg-red-100 text-red-700 border-red-200';
    };

    const getZoneMessage = (score) => {
        if (score <= 35) return "Response verified. Low hallucination risk.";
        if (score <= 65) return "Proceed with caution. Verify before using.";
        return "High hallucination risk detected. Response blocked.";
    };

    return (
        <div className="flex flex-col h-[80vh] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {history.length === 0 && (
                    <div className="text-center text-slate-400 mt-20">
                        <h2 className="text-2xl font-semibold text-slate-700 mb-2">Ask a question</h2>
                        <p>The firewall will intercept the response and evaluate for hallucinations.</p>
                    </div>
                )}
                {history.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl p-4 ${msg.role === 'user'
                            ? 'bg-blue-600 text-white rounded-tr-sm'
                            : msg.role === 'error'
                                ? 'bg-red-50 text-red-600'
                                : 'bg-slate-50 text-slate-800 rounded-tl-sm border border-slate-200'
                            }`}>
                            <div className="whitespace-pre-wrap">
                                {msg.role === 'assistant' && msg.heatmap ? (
                                    msg.heatmap.map((s, i) => (
                                        <span
                                            key={i}
                                            style={{
                                                textShadow: s.risk > 30 ? `0 0 8px rgba(239, 68, 68, ${s.risk / 100})` : 'none',
                                                borderBottom: s.risk > 30 ? `1px dashed rgba(239, 68, 68, ${s.risk / 100})` : 'none',
                                                color: s.risk > 50 ? '#b91c1c' : 'inherit'
                                            }}
                                            className="px-0.5 rounded cursor-help"
                                            title={s.risk > 30 ? `Hallucination intensity: ${Math.round(s.risk)}%` : ""}
                                        >
                                            {s.text}.
                                        </span>
                                    ))
                                ) : (
                                    msg.content
                                )}
                            </div>

                            {msg.role === 'assistant' && (
                                <div className="mt-4 pt-3 border-t border-slate-200 text-sm">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-semibold text-slate-600">Firewall Analysis</span>
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold border ${getRiskColor(msg.final_risk_score)}`}>
                                            Risk Score: {msg.final_risk_score}/100
                                        </span>
                                    </div>
                                    {msg.final_risk_score > 35 ? (
                                        <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-white shadow-sm space-y-4">
                                            <div className="text-center font-bold text-slate-800 tracking-widest uppercase border-b pb-2 mb-2">
                                                --- HALLUCINATION REPORT ---
                                            </div>
                                            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-dashed">
                                                <span className="font-bold text-slate-700">Final Risk Score:</span>
                                                <span className={`px-3 py-1 rounded-full text-lg font-black ${msg.final_risk_score > 65 ? 'text-red-600' : 'text-amber-600'}`}>
                                                    {Math.round(msg.final_risk_score)}/100 → {msg.final_risk_score > 65 ? 'BLOCKED' : 'CAUTION'}
                                                </span>
                                            </div>

                                            <div className="space-y-3">
                                                <div>
                                                    <div className="flex items-center gap-2 font-bold text-slate-700">
                                                        <span className="text-red-500">🔴</span> Consistency (Score: {Math.round(msg.signals?.consistency || 0)}/100)
                                                    </div>
                                                    <p className="text-slate-500 text-xs mt-1 ml-6 leading-relaxed">
                                                        The model gave different answers to the same question. This usually means the model is guessing.
                                                    </p>
                                                    <div className="ml-6 mt-2 space-y-1">
                                                        {msg.metadata?.consistency_snippets?.map((s, i) => (
                                                            <div key={i} className="text-[10px] font-mono text-slate-400 bg-slate-50 p-1 rounded">
                                                                Response {i + 1}: {s}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div>
                                                    <div className="flex items-center gap-2 font-bold text-slate-700">
                                                        <span className="text-amber-500">🟡</span> Confidence (Score: {Math.round(msg.signals?.confidence || 0)}/100)
                                                    </div>
                                                    <div className="ml-6 text-xs text-slate-500">
                                                        Detected {Object.values(msg.metadata?.hedges_found || {}).reduce((a, b) => a + b, 0)} uncertain phrases:
                                                        <ul className="list-disc ml-4 mt-1">
                                                            {Object.entries(msg.metadata?.hedges_found || {}).map(([hedge, count], i) => (
                                                                <li key={i}>"{hedge}" (found {count} times)</li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>

                                                <div>
                                                    <div className="flex items-center gap-2 font-bold text-slate-700">
                                                        <span className="text-emerald-500">🟢</span> Grounding (Score: {Math.round(msg.signals?.grounding || 0)}/100)
                                                    </div>
                                                    <p className="text-slate-500 text-xs mt-1 ml-6 leading-relaxed">
                                                        Found {msg.metadata?.fact_count || 0} specific facts/numbers in response. These figures varied across generation attempts.
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="bg-red-50 p-3 rounded-lg border border-red-100 mt-2">
                                                <span className="font-bold text-red-700 block text-xs mb-1">Recommendation:</span>
                                                <p className="text-red-600 text-xs italic leading-tight">
                                                    Do not use this response. Verify information from a trusted source.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mt-2 text-emerald-600 flex items-center gap-1 font-bold text-xs">
                                            <span className="text-lg">✅</span> Response verified safe.
                                        </div>
                                    )}

                                    <div className="mt-3 pt-3 border-t border-slate-100 flex justify-center">
                                        <button
                                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1"
                                            onClick={() => setOpenGraphIdx(openGraphIdx === idx ? null : idx)}
                                        >
                                            {openGraphIdx === idx ? "✕ Hide Knowledge Graph" : "⎈ View Thought Graph (XAI)"}
                                        </button>
                                    </div>

                                    {openGraphIdx === idx && (
                                        <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden bg-slate-50 shadow-inner">
                                            <div className="bg-slate-800 text-slate-200 text-[10px] uppercase tracking-widest p-2 text-center font-bold">
                                                IBM Research Explainable AI Topological Extractor
                                            </div>
                                            <KnowledgeGraphRenderer data={msg.knowledge_graph || []} />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-slate-100 rounded-2xl p-4 rounded-tl-sm animate-pulse text-slate-500">
                            Analyzing response through firewall...
                        </div>
                    </div>
                )}
            </div>
            <form onSubmit={handleSubmit} className="p-4 border-t bg-slate-50">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        disabled={loading}
                        className="flex-1 rounded-lg border border-slate-300 shadow-sm px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                        placeholder="Ask a potentially hallucination-triggering question..."
                    />
                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
                    >
                        Send
                    </button>
                </div>
            </form>
        </div >
    );
};

export default Chat;
