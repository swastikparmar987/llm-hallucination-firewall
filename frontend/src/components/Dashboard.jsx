import React, { useEffect, useState } from 'react';

const API_BASE = "http://127.0.0.1:8000/api";

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    const exportAudit = async () => {
        try {
            const res = await fetch(`${API_BASE}/export-audit`);
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `hallucination_audit_${new Date().toISOString().split('T')[0]}.json`;
            link.click();
        } catch (err) {
            console.error("Export failed", err);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, logsRes] = await Promise.all([
                    fetch(`${API_BASE}/stats`),
                    fetch(`${API_BASE}/logs?limit=20`)
                ]);
                const statsData = await statsRes.json();
                const logsData = await logsRes.json();

                setStats(statsData);
                setLogs(logsData);
            } catch (err) {
                console.error("Dashboard fetch error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-500 animate-pulse">Loading dashboard...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-slate-100/50 p-4 rounded-xl border border-dashed border-slate-300">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">Security Telemetry</h2>
                    <p className="text-slate-500 text-sm">Real-time hallucination interception metrics.</p>
                </div>
                <button
                    onClick={exportAudit}
                    className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-indigo-200 flex items-center gap-2 hover:bg-indigo-700 transition-all active:scale-95"
                >
                    <span className="text-lg">📄</span> Export IBM Audit Report
                </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">Total Queries</h3>
                    <div className="text-3xl font-bold text-slate-900 mt-2">{stats?.total_queries || 0}</div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">Flagged Responses</h3>
                    <div className="text-3xl font-bold text-red-600 mt-2">{stats?.flagged_responses || 0}</div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">Block Rate</h3>
                    <div className="text-3xl font-bold text-slate-900 mt-2">
                        {stats?.total_queries ? Math.round((stats.flagged_responses / stats.total_queries) * 100) : 0}%
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h2 className="font-semibold text-slate-800">Recent Firewall Interceptions</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 border-b">
                            <tr>
                                <th className="px-6 py-3 font-medium tracking-wide">Time</th>
                                <th className="px-6 py-3 font-medium tracking-wide">Query</th>
                                <th className="px-6 py-3 font-medium tracking-wide">Score</th>
                                <th className="px-6 py-3 font-medium tracking-wide">Status</th>
                                <th className="px-6 py-3 font-medium tracking-wide">Flag Reason</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {logs.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                                        {new Date(log.timestamp).toLocaleTimeString()}
                                    </td>
                                    <td className="px-6 py-4 text-slate-900 max-w-xs truncate" title={log.user_query}>
                                        {log.user_query}
                                    </td>
                                    <td className="px-6 py-4 font-mono font-medium text-slate-700">
                                        {Math.round(log.final_risk_score)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {log.final_risk_score <= 35 ? (
                                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold border border-green-200">SAFE</span>
                                        ) : log.final_risk_score <= 65 ? (
                                            <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-bold border border-yellow-200">CAUTION</span>
                                        ) : (
                                            <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold border border-red-200">BLOCKED</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate" title={log.reasoning}>
                                        {log.reasoning || "-"}
                                    </td>
                                </tr>
                            ))}
                            {logs.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        No firewall logs recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
