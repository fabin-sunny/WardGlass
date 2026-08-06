"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Shield, GitBranch, ArrowRight, Loader2, Search, LogIn, LogOut, ShieldCheck, Zap, ChevronDown } from "lucide-react";
import { useSession, signIn, signOut } from "next-auth/react";
import { motion } from "framer-motion";

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();

  const handleScan = async (e: React.FormEvent, scanType: "quick" | "deep" = "quick") => {
    e.preventDefault();
    if (!repoUrl) return;

    setLoading(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      };
      
      if (session && (session as any).accessToken) {
        headers["X-GitHub-Token"] = String((session as any).accessToken);
      }
      
      if (session?.user && (session.user as any).github_id) {
        headers["X-Github-Id"] = String((session.user as any).github_id);
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/scans/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          repo_url: repoUrl,
          include_dependency_scan: true, // Always true now
          scan_type: scanType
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
    <div className="min-h-screen bg-background relative overflow-x-hidden font-sans text-foreground selection:bg-primary/30">
      {/* Top Nav */}
      <nav className="fixed top-0 left-0 w-full p-6 flex items-center justify-between z-50 backdrop-blur-md bg-background/50 border-b border-[var(--color-glass-border)]/50">
        
        {/* Logo Section */}
        <div className="flex items-center gap-3">
          <img src="/logo-cropped.png" alt="WardGlass Logo" className="h-9 w-auto object-contain drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]" />
          <span className="text-xl font-bold tracking-tight text-white hidden sm:block">
            Ward<span className="text-primary">Glass</span>
          </span>
        </div>

        {/* Auth Section */}
        {session ? (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              {session.user?.image && (
                <img src={session.user.image} alt="Avatar" className="w-8 h-8 rounded-full border border-primary/50" />
              )}
              <span className="text-sm font-mono text-zinc-300">{session.user?.name || session.user?.email}</span>
            </div>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-mono font-medium text-red-400 bg-red-500/10 border border-red-500/20 rounded-md hover:bg-red-500/20 transition-all"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            onClick={() => signIn("github")}
            className="flex items-center gap-2 px-6 py-2.5 text-sm font-mono font-bold text-black bg-white border border-white/20 rounded-md hover:bg-zinc-200 transition-all shadow-[0_0_15px_rgba(255,255,255,0.2)]"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.285 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            Sign in with GitHub
          </button>
        )}
      </nav>

      {/* Fixed Background Gradients */}
      <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[var(--color-emerald-glow)] rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[var(--color-emerald-glow)] rounded-full blur-[120px] pointer-events-none" />

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="z-10 w-full max-w-4xl flex flex-col items-center text-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[rgba(255,255,255,0.03)] border border-[var(--color-glass-border)] mb-8 backdrop-blur-[12px]">
            <Shield className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-foreground uppercase tracking-widest font-mono">Autonomous Security Engine</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-6">
            <span className="text-white drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              Ward<span className="text-primary">Glass</span>
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-12 leading-relaxed">
            Analyze public or private GitHub repositories against the OWASP Top 10. 
            Uses static analysis to filter code and an LLM only to explain findings.
          </p>

          <div className="w-full max-w-2xl bg-[rgba(255,255,255,0.03)] border border-[var(--color-glass-border)] rounded-lg p-3 backdrop-blur-[12px] shadow-2xl relative">
            <div className="absolute inset-0 rounded-lg pointer-events-none" style={{ boxShadow: '0 0 40px var(--color-emerald-glow)' }}></div>
            <form onSubmit={(e) => handleScan(e, "quick")} className="flex flex-col gap-4 relative z-10">
              <div className="relative flex-1 flex items-center group">
                <GitBranch className="absolute left-4 w-5 h-5 text-zinc-500 group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder="https://github.com/owner/repo"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="w-full bg-[#0A0A0A] border border-[var(--color-glass-border)] focus:border-primary focus:ring-1 focus:ring-primary/50 py-4 pl-12 pr-4 text-white placeholder-zinc-500 outline-none text-lg transition-all rounded-md font-mono"
                  required
                />
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 w-full justify-end mt-1">
                <button
                  type="button"
                  onClick={(e) => handleScan(e, "deep")}
                  disabled={loading || !repoUrl}
                  className="w-full sm:w-auto bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] text-zinc-300 border border-[var(--color-glass-border)] px-5 py-2.5 rounded-md font-medium transition-all flex flex-col items-center justify-center gap-0.5 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-orange-400" />
                    <span className="font-semibold tracking-wider text-xs font-mono uppercase">Deep Scan</span>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">5-10 mins</span>
                </button>
                
                <button
                  type="button"
                  onClick={(e) => handleScan(e, "quick")}
                  disabled={loading || !repoUrl}
                  className="w-full sm:w-auto bg-primary hover:bg-primary-dim text-on-primary px-6 py-2.5 rounded-md font-medium transition-all flex flex-col items-center justify-center gap-0.5 disabled:opacity-50 disabled:cursor-not-allowed group shadow-[0_0_15px_rgba(16,185,129,0.1)] hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                >
                  <div className="flex items-center gap-2">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    <span className="font-semibold tracking-wider text-xs font-mono uppercase">Quick Scan</span>
                  </div>
                  <span className="text-[9px] text-[var(--color-background)]/70 font-mono">~10 secs</span>
                </button>
              </div>
            </form>
          </div>

          {session && (
            <div className="mt-8 relative z-10">
              <Link 
                href="/scan"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-mono font-medium text-primary bg-primary/10 border border-primary/20 rounded-md hover:bg-primary/20 transition-all shadow-[0_0_15px_rgba(16,185,129,0.1)] hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 10, 0] }}
          transition={{ opacity: { delay: 1, duration: 1 }, y: { repeat: Infinity, duration: 2, ease: "easeInOut" } }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-zinc-500 z-20 cursor-pointer"
          onClick={() => window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' })}
        >
          <span className="text-[10px] font-mono uppercase tracking-widest">Scroll</span>
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </section>

      {/* How it Works Section */}
      <section className="relative z-10 w-full max-w-5xl mx-auto px-6 py-24 border-t border-[var(--color-glass-border)]/50">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
            How Wardglass Works
          </h2>
          <p className="text-zinc-400 max-w-2xl mx-auto text-lg leading-relaxed">
            Our autonomous security engine seamlessly integrates into your workflow, providing instant, actionable insights.
          </p>
        </motion.div>

        <div className="relative mt-20">
          {/* Horizontal Connecting Line (Desktop Only) */}
          <div className="absolute top-10 left-[15%] right-[15%] h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent hidden md:block"></div>

          <div className="grid md:grid-cols-3 gap-12 relative z-10">
            {[
              {
                icon: <GitBranch className="w-8 h-8 text-primary relative z-10" />,
                title: "1. Connect",
                desc: "Simply paste your public or private GitHub repository URL. We handle the cloning and stack detection automatically."
              },
              {
                icon: <Zap className="w-8 h-8 text-primary relative z-10" />,
                title: "2. Scan",
                desc: "Our dual-scan engine runs Semgrep and Trivy to find vulnerabilities and secrets in seconds."
              },
              {
                icon: <ShieldCheck className="w-8 h-8 text-primary relative z-10" />,
                title: "3. Resolve",
                desc: "Get an AI-generated explanation for every finding, complete with remediation steps directly in the dashboard."
              }
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.5, delay: i * 0.2 }}
                className="flex flex-col items-center text-center group"
              >
                <div className="relative w-20 h-20 flex items-center justify-center mb-8">
                  {/* Glowing backdrop */}
                  <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl group-hover:bg-primary/40 transition-colors"></div>
                  {/* Solid circle over the line */}
                  <div className="absolute inset-2 rounded-full bg-background border border-primary/50 shadow-[0_0_15px_rgba(16,185,129,0.3)]"></div>
                  {step.icon}
                </div>
                <h3 className="text-2xl font-bold text-white mb-4 font-mono">{step.title}</h3>
                <p className="text-zinc-400 leading-relaxed text-base">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="relative z-10 w-full max-w-5xl mx-auto px-6 py-24 pb-32 border-t border-[var(--color-glass-border)]/50">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
            Powered By Modern Tech
          </h2>
          <p className="text-zinc-400 max-w-2xl mx-auto text-lg leading-relaxed">
            Wardglass is built using industry-leading open-source tools to provide fast, reliable, and intelligent security analysis.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {[
            {
              name: "Semgrep",
              role: "Static Analysis",
              desc: "Lightning-fast static analysis for finding bugs and enforcing code standards.",
              color: "text-emerald-400",
              bgColor: "bg-emerald-400/10",
              borderColor: "border-emerald-400/20"
            },
            {
              name: "Trivy",
              role: "Vulnerability Scanner",
              desc: "Comprehensive security scanner for detecting CVEs and exposed secrets.",
              color: "text-blue-400",
              bgColor: "bg-blue-400/10",
              borderColor: "border-blue-400/20"
            },
            {
              name: "Groq",
              role: "AI Engine",
              desc: "Ultra-low latency LLM inference to explain security findings in milliseconds.",
              color: "text-orange-400",
              bgColor: "bg-orange-400/10",
              borderColor: "border-orange-400/20"
            },
            {
              name: "FastAPI",
              role: "Backend",
              desc: "High-performance Python framework orchestrating the asynchronous scan pipeline.",
              color: "text-teal-400",
              bgColor: "bg-teal-400/10",
              borderColor: "border-teal-400/20"
            }
          ].map((tech, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-[rgba(255,255,255,0.02)] border border-[var(--color-glass-border)] rounded-xl p-6 backdrop-blur-md hover:bg-[rgba(255,255,255,0.05)] transition-all flex flex-col items-center text-center group"
            >
              <div className={`px-4 py-2 rounded-lg ${tech.bgColor} border ${tech.borderColor} mb-5 group-hover:scale-105 transition-transform`}>
                <span className={`text-xl font-bold font-mono ${tech.color}`}>{tech.name}</span>
              </div>
              <h3 className="text-xs font-semibold text-zinc-300 mb-3 uppercase tracking-widest">{tech.role}</h3>
              <p className="text-zinc-500 text-sm leading-relaxed">{tech.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Open Source Section */}
      <section className="relative z-10 w-full px-6 py-24 border-t border-[var(--color-glass-border)]/50 bg-black/20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto text-center"
        >
          <div className="inline-flex items-center justify-center p-4 rounded-full bg-[rgba(255,255,255,0.03)] border border-[var(--color-glass-border)] mb-8">
            <svg viewBox="0 0 24 24" className="w-8 h-8 fill-white" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.285 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
          </div>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-6">
            Proudly Open Source
          </h2>
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Security tools should be transparent and accessible. Wardglass is fully open-source, allowing you to self-host the backend, audit our code, and contribute to the community.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a 
              href="https://github.com/fabin-sunny/WardGlass" 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-2 px-8 py-3.5 text-sm font-mono font-bold text-black bg-white rounded-lg hover:bg-zinc-200 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_20px_rgba(255,255,255,0.3)]"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.285 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              Star on GitHub
            </a>
            <a 
              href="https://github.com/fabin-sunny/WardGlass/blob/main/README.md" 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-2 px-8 py-3.5 text-sm font-mono font-medium text-white bg-[rgba(255,255,255,0.05)] border border-[var(--color-glass-border)] rounded-lg hover:bg-[rgba(255,255,255,0.1)] transition-all"
            >
              Read Documentation
            </a>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 border-t border-[var(--color-glass-border)]/50 text-center text-zinc-500 text-sm font-mono bg-background">
        <p>© 2026 Wardglass. Developed for robust security analysis.</p>
      </footer>
    </div>
  );
}
