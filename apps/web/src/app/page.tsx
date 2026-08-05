"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, GitBranch, ArrowRight, Loader2, Search } from "lucide-react";

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");
  const [includeDependencies, setIncludeDependencies] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl) return;

    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/scans/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo_url: repoUrl,
          include_dependency_scan: includeDependencies,
        }),
      });
      const data = await res.json();
      if (data.scan_id) {
        router.push(`/scan/${data.scan_id}`);
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col items-center justify-center">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-500/20 rounded-full blur-[120px] pointer-events-none" />

      <main className="z-10 w-full max-w-4xl px-6 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-8 backdrop-blur-md">
          <Shield className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-medium text-slate-300">Open-Source AI Security Scanner</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-6">
          <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">Wardglass</span>
        </h1>
        
        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mb-12 leading-relaxed">
          Analyze public or private GitHub repositories against the OWASP Top 10. 
          Uses static analysis to filter code and an LLM only to explain findings.
        </p>

        <div className="w-full max-w-2xl bg-white/5 border border-white/10 rounded-2xl p-2 backdrop-blur-xl shadow-2xl">
          <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 flex items-center">
              <GitBranch className="absolute left-4 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="https://github.com/owner/repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                className="w-full bg-transparent border-none py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-0 text-lg"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || !repoUrl}
              className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  <span>Scan Repo</span>
                </>
              )}
            </button>
          </form>
          <div className="px-4 py-3 flex items-center gap-3 border-t border-white/10 mt-2">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-400 hover:text-slate-300 transition-colors">
              <input
                type="checkbox"
                checked={includeDependencies}
                onChange={(e) => setIncludeDependencies(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-900 w-4 h-4"
              />
              Include Dependency Scan (Trivy)
            </label>
          </div>
        </div>
      </main>
    </div>
  );
}
