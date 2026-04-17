import React, { useState } from 'react';
import Chat from './components/Chat';
import Dashboard from './components/Dashboard';
import ValidationModule from './components/ValidationModule';
import RagUploader from './components/RagUploader';
import RedTeam from './components/RedTeam';

function App() {
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <nav className="bg-white border-b shadow-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
            LLM Hallucination Firewall
          </h1>
          <div className="space-x-2">
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${activeTab === 'chat' ? 'bg-blue-100 text-blue-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${activeTab === 'dashboard' ? 'bg-blue-100 text-blue-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('redteam')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${activeTab === 'redteam' ? 'bg-red-100 text-red-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              Red Team
            </button>
            <button
              onClick={() => setActiveTab('validation')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${activeTab === 'validation' ? 'bg-blue-100 text-blue-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              Validation
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'chat' && (
          <>
            <RagUploader />
            <Chat />
          </>
        )}
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'redteam' && <RedTeam />}
        {activeTab === 'validation' && <ValidationModule />}
      </main>
    </div>
  );
}

export default App;
