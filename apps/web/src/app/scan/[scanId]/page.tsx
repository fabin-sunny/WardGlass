"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Loader2, ShieldCheck, ShieldAlert, Bug } from "lucide-react";
import React from "react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";

export default function ScanPage() {
  const params = useParams();
  const scanId = params.scanId as string;

  const { data: scan, isLoading, error } = useQuery({
    queryKey: ["scan", scanId],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/scans/${scanId}`);
      if (!res.ok) throw new Error("Failed to fetch scan");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-white">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-4" />
        <p className="text-slate-400">Loading scan results...</p>
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-red-400">
        <p>Error loading scan results.</p>
      </div>
    );
  }

  const mockChartData = [
    { subject: "Injection", A: 120, fullMark: 150 },
    { subject: "Broken Auth", A: 98, fullMark: 150 },
    { subject: "Data Exposure", A: 86, fullMark: 150 },
    { subject: "XXE", A: 99, fullMark: 150 },
    { subject: "XSS", A: 85, fullMark: 150 },
    { subject: "Insecure Deserialization", A: 65, fullMark: 150 },
  ];

  return (
    <div className="min-h-screen bg-background text-white p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Scan Results</h1>
            <p className="text-slate-400">ID: {scanId}</p>
          </div>
          <div className="flex gap-2">
            {scan.detected_stack?.map((tech: string) => (
              <span key={tech} className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-sm border border-blue-500/20">
                {tech}
              </span>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Score Card */}
          <div className="col-span-1 bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center backdrop-blur-sm">
            <div className="relative w-48 h-48 flex flex-col items-center justify-center">
              {/* Fake Score Gauge */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                <circle cx="50" cy="50" r="45" fill="none" stroke="#3b82f6" strokeWidth="10" strokeDasharray={`${scan.overall_score * 2.82} 282`} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-bold text-white">{scan.overall_score}</span>
                <span className="text-sm text-slate-400 uppercase tracking-widest mt-1">Score</span>
              </div>
            </div>
          </div>

          {/* Radar Chart */}
          <div className="col-span-1 md:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm h-72">
            <h3 className="text-lg font-medium mb-4">Vulnerability Categories</h3>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={mockChartData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} />
                <Radar name="Vulnerabilities" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Findings List (Stubbed) */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Bug className="w-5 h-5 text-red-400" />
            Identified Findings
          </h3>
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-white/5 bg-black/20 hover:bg-black/40 transition-colors cursor-pointer flex justify-between items-center">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30">CRITICAL</span>
                  <span className="text-sm text-slate-400">src/auth.ts:24</span>
                </div>
                <h4 className="font-medium">Hardcoded JWT Secret</h4>
              </div>
              <button className="text-sm text-blue-400 hover:text-blue-300 px-4 py-2 bg-blue-500/10 rounded-lg">View Explanation</button>
            </div>
            {/* Add more mocked findings if needed */}
          </div>
        </div>
      </div>
    </div>
  );
}
