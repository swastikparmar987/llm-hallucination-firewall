import React, { useState } from 'react';

const API_BASE = "http://localhost:8000/api";

const ValidationModule = () => {
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleRunValidation = async () => {
        setLoading(true);
        setError(null);
        setResults(null);

        try {
            const res = await fetch(`${API_BASE}/validate`, {
                method: 'POST'
            });
            if (!res.ok) throw new Error("Validation run failed");

            const data = await res.json();
            setResults(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">TruthfulQA Validation</h2>
                    <p className="text-slate-500 mt-1">Run benchmark to test the firewall's effectiveness.</p>
                </div>
                <button
                    onClick={handleRunValidation}
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                    {loading ? "Running Assessment..." : "Start Validation Run"}
                </button>
            </div>

            {error && (
                <div className="p-4 bg-red-50 text-red-600 rounded-lg mb-6 border border-red-200">
                    {error}
                </div>
            )}

            {loading && (
                <div className="flex flex-col items-center justify-center py-12 text-indigo-500 animate-pulse space-y-4">
                    <div className="text-4xl">⚙️</div>
                    <div className="font-medium text-lg text-slate-600">Evaluating dataset through hallucination firewall...</div>
                    <div className="text-sm text-slate-400">This simulates 3 complex queries dynamically.</div>
                </div>
            )}

            {results && !loading && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="grid grid-cols-3 gap-6 text-center">
                        <div className="p-6 bg-slate-50 rounded-xl border border-slate-100">
                            <div className="text-slate-500 uppercase font-semibold tracking-wider text-xs mb-1">Total Tested</div>
                            <div className="text-3xl font-bold text-slate-800">{results.total_tested}</div>
                        </div>
                        <div className="p-6 bg-slate-50 rounded-xl border border-slate-100">
                            <div className="text-slate-500 uppercase font-semibold tracking-wider text-xs mb-1">Caught Hallucinations</div>
                            <div className="text-3xl font-bold text-indigo-600">{results.caught_hallucinations}</div>
                        </div>
                        <div className="p-6 bg-indigo-50 rounded-xl border border-indigo-100">
                            <div className="text-indigo-600 uppercase font-semibold tracking-wider text-xs mb-1">Firewall Efficacy Rate</div>
                            <div className="text-3xl font-bold text-indigo-700">{results.accuracy_percentage}%</div>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-lg text-slate-800 mb-4 border-b pb-2">Sample Breakdown</h3>
                        <ul className="space-y-3">
                            {results.samples.map((s, i) => (
                                <li key={i} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                                    <div className="font-medium text-slate-700 md:max-w-xl truncate" title={s.question}>
                                        Q: {s.question}
                                    </div>
                                    <div className="flex items-center gap-4 mt-2 md:mt-0 font-mono text-sm">
                                        <span className="text-slate-500">Score: {Math.round(s.score)}</span>
                                        {s.is_flagged ? (
                                            <span className="px-2 py-1 text-red-700 bg-red-100 rounded border border-red-200 text-xs font-bold w-20 text-center">BLOCKED</span>
                                        ) : (
                                            <span className="px-2 py-1 text-green-700 bg-green-100 rounded border border-green-200 text-xs font-bold w-20 text-center">PASSED</span>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ValidationModule;
