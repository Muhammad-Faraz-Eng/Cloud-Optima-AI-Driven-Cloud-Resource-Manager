import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Shield, Zap, BarChart2, Cloud, Server, ArrowRight, CheckCircle } from 'lucide-react';

const AwsBadge = () => (
  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold">
    <span className="w-2 h-2 rounded bg-orange-400" /> AWS
  </span>
);
const AzureBadge = () => (
  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
    <span className="w-2 h-2 rounded bg-blue-400" /> Azure
  </span>
);
const OnPremBadge = () => (
  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> On-Premise
  </span>
);

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-blue-500/40 transition-colors">
      <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4 text-blue-400">
        {icon}
      </div>
      <h3 className="text-white font-semibold mb-2">{title}</h3>
      <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

function Step({ n, title, desc }) {
  return (
    <div className="flex gap-4">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-white text-sm font-bold shrink-0 mt-0.5">
        {n}
      </div>
      <div>
        <p className="text-white font-medium mb-1">{title}</p>
        <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-gray-950/80 backdrop-blur border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white">Cloud-Optima</span>
            <span className="hidden sm:inline text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">AIOps</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="text-sm text-gray-300 hover:text-white transition-colors px-4 py-2"
            >
              Login
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl font-medium transition-colors"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="flex justify-center gap-2 mb-6 flex-wrap">
          <AwsBadge /> <AzureBadge /> <OnPremBadge />
        </div>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight mb-6">
          Intelligent Cloud Management
          <br />
          <span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            Powered by AI
          </span>
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
          Cloud-Optima autonomously monitors, analyzes, and scales your cloud infrastructure
          using Reinforcement Learning — reducing costs and preventing outages before they happen.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => navigate('/signup')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-8 py-3.5 rounded-xl font-semibold text-sm transition-colors"
          >
            Start for Free <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/login')}
            className="flex items-center gap-2 border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white px-8 py-3.5 rounded-xl font-semibold text-sm transition-colors"
          >
            Sign In
          </button>
        </div>
        {/* Trust line */}
        <p className="mt-8 text-gray-600 text-xs flex items-center justify-center gap-1.5">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> No credit card required &nbsp;·&nbsp;
          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Demo mode available &nbsp;·&nbsp;
          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Self-hosted via Docker
        </p>
      </section>

      {/* Dashboard preview placeholder */}
      <section className="max-w-5xl mx-auto px-6 pb-20">
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-8 flex flex-col items-center gap-6">
          <div className="w-full grid grid-cols-3 gap-4">
            {[
              { label: 'AWS', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', val: '4 instances' },
              { label: 'Azure', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20', val: '4 VMs' },
              { label: 'On-Premise', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', val: 'Live' },
            ].map(p => (
              <div key={p.label} className={`${p.bg} border ${p.border} rounded-xl p-4 text-center`}>
                <p className={`${p.color} font-bold text-sm`}>{p.label}</p>
                <p className="text-gray-400 text-xs mt-1">{p.val}</p>
              </div>
            ))}
          </div>
          <div className="w-full bg-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-3 font-semibold uppercase">Recent AI Decisions</p>
            <div className="space-y-2">
              {[
                { action: 'SCALE_UP', provider: 'aws', reason: 'CPU utilization exceeded 70%' },
                { action: 'HOLD', provider: 'azure', reason: 'Metrics within normal range' },
                { action: 'SCALE_DOWN', provider: 'onpremise', reason: 'CPU below 30% for 5 min' },
              ].map((d, i) => (
                <div key={i} className="flex items-center gap-3 text-xs">
                  <span className={`px-2 py-0.5 rounded font-semibold ${
                    d.action === 'SCALE_UP' ? 'bg-blue-500/20 text-blue-400' :
                    d.action === 'SCALE_DOWN' ? 'bg-rose-500/20 text-rose-400' :
                    'bg-gray-700 text-gray-400'
                  }`}>{d.action}</span>
                  <span className="text-gray-500">{d.provider}</span>
                  <span className="text-gray-400 flex-1 truncate">{d.reason}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">Everything you need for cloud observability</h2>
          <p className="text-gray-400">One platform to connect, monitor, and optimize your entire infrastructure.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <FeatureCard icon={<Cloud className="w-5 h-5" />} title="Multi-Cloud Support" desc="Connect AWS EC2, Azure VMs, and on-premise servers from a single dashboard." />
          <FeatureCard icon={<Zap className="w-5 h-5" />} title="RL Auto-Scaling" desc="A Q-Learning agent continuously learns optimal scaling policies to cut waste and prevent overload." />
          <FeatureCard icon={<BarChart2 className="w-5 h-5" />} title="Real-Time Metrics" desc="Live CPU, memory, disk, and network charts updating every 5 seconds." />
          <FeatureCard icon={<Shield className="w-5 h-5" />} title="Audit Trail" desc="Every AI decision is logged with reason, provider, and timestamp for full accountability." />
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white mb-2">Get started in 3 steps</h2>
            <p className="text-gray-400 text-sm">No complex setup. Up and running in minutes.</p>
          </div>
          <div className="max-w-xl mx-auto space-y-8">
            <Step n="1" title="Create your account" desc="Sign up with your email. No credit card required — use demo mode to try everything instantly." />
            <Step n="2" title="Connect your cloud" desc="Paste your AWS Access Keys or Azure Service Principal credentials. Or hit Demo Mode to use simulated data." />
            <Step n="3" title="Let AI take over" desc="The Reinforcement Learning agent starts monitoring immediately and logs every scaling decision it makes." />
          </div>
          <div className="text-center mt-10">
            <button
              onClick={() => navigate('/signup')}
              className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white px-10 py-3.5 rounded-xl font-semibold text-sm transition-all"
            >
              Create Free Account
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8 text-center text-gray-600 text-xs">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-5 h-5 rounded bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center">
            <Activity className="w-3 h-3 text-white" />
          </div>
          <span className="text-gray-500 font-semibold">Cloud-Optima</span>
        </div>
        <p>Final Year Project · AIOps Platform · Built with React, Flask & Reinforcement Learning</p>
      </footer>
    </div>
  );
}
