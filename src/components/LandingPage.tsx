"use client";

import { motion } from "motion/react";
import { ArrowRight, BadgeCheck, Play, ShieldCheck } from "lucide-react";
import Link from "next/link";

const videoUrl =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260429_114316_1c7889ad-2885-410e-b493-98119fee0ddb.mp4";

const footerGroups = [
  {
    title: "Discover",
    links: ["Labs & Workshops", "Deep Dive Series", "Global Circle", "Resource Vault", "Future Roadmap"]
  },
  {
    title: "The Mission",
    links: ["Origin Story", "The Collective", "Newsroom Hub", "Join the Team"]
  },
  {
    title: "Concierge",
    links: ["Get in Touch", "Legal Privacy", "User Agreement", "Report Concern"]
  }
];

function LogoGlyph() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256" fill="currentColor">
      <path d="M 4.688 136 C 68.373 136 120 187.627 120 251.312 C 120 252.883 119.967 254.445 119.905 256 L 0 256 L 0 136.096 C 1.555 136.034 3.117 136 4.688 136 Z M 251.312 136 C 252.883 136 254.445 136.034 256 136.096 L 256 256 L 136.095 256 C 136.032 254.438 136.001 252.875 136 251.312 C 136 187.627 187.627 136 251.312 136 Z M 119.905 0 C 119.967 1.555 120 3.117 120 4.688 C 120 68.373 68.373 120 4.687 120 C 3.117 120 1.555 119.967 0 119.905 L 0 0 Z M 256 119.905 C 254.445 119.967 252.883 120 251.312 120 C 187.627 120 136 68.373 136 4.687 C 136 3.117 136.033 1.555 136.095 0 L 256 0 Z" />
    </svg>
  );
}

export function LandingPage() {
  return (
    <main className="relative w-full min-h-[115vh] overflow-x-hidden flex flex-col items-center font-sans selection:bg-white/20 selection:text-white">
      <video className="fixed inset-0 w-full h-full object-cover z-[0]" autoPlay loop muted playsInline src={videoUrl} />
      <div className="fixed inset-0 z-[1] bg-[#040914]/70" />
      <div className="fixed inset-0 z-[2] bg-[radial-gradient(circle_at_50%_12%,rgba(255,255,255,0.16),transparent_34%),linear-gradient(180deg,rgba(4,9,20,0.04)_0%,rgba(4,9,20,0.78)_75%,rgba(4,9,20,0.92)_100%)]" />

      <div className="relative z-10 w-full max-w-7xl min-h-[115vh] px-5 md:px-8 py-6 flex flex-col">
        <nav className="flex items-center justify-between gap-4 text-white">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15 backdrop-blur-md">
              <LogoGlyph />
            </span>
            <span className="text-lg font-medium tracking-tight">ContinuityOps</span>
          </Link>
          <div className="hidden md:flex items-center gap-7 text-sm text-white/65">
            <Link className="hover:text-white transition-colors" href="/demo">
              Control Plane
            </Link>
            <Link className="hover:text-white transition-colors" href="/report">
              Incident Reports
            </Link>
          </div>
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-[#06101f] shadow-2xl shadow-black/20 transition-transform hover:-translate-y-0.5"
          >
            Open demo
            <ArrowRight size={15} />
          </Link>
        </nav>

        <section className="flex flex-1 items-center py-24 md:py-32">
          <div className="max-w-4xl text-white">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-2 text-xs uppercase tracking-[0.22em] text-white/70 backdrop-blur-md"
            >
              <ShieldCheck size={14} />
              Resilient Agents for Infrastructure Failure
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: "easeOut" }}
              className="max-w-5xl text-5xl font-medium leading-[0.92] tracking-[-0.045em] md:text-8xl"
            >
              Keep AI agents reliable when models, gateways, and MCP tools fail.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.22, ease: "easeOut" }}
              className="mt-7 max-w-2xl text-base leading-8 text-white/68 md:text-lg"
            >
              ContinuityOps is a fault-tolerant agent control plane for CTOs, DevOps teams, and AI platform engineers. Inject outages, watch fallback policy execute, and ship user responses through degraded mode instead of dead-end errors.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.34, ease: "easeOut" }}
              className="mt-9 flex flex-col gap-3 sm:flex-row"
            >
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-[#06101f] shadow-2xl shadow-black/30 transition-transform hover:-translate-y-0.5"
              >
                <Play size={16} fill="currentColor" />
                Run the 30-second chaos demo
              </Link>
              <Link
                href="/report"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-6 py-3 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.14]"
              >
                View incident report
                <ArrowRight size={16} />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.48, ease: "easeOut" }}
              className="mt-12 grid max-w-3xl grid-cols-1 gap-3 md:grid-cols-3"
              id="platform"
            >
              {[
                ["Fallback routes", "Gateway selects backup models by latency and reliability score."],
                ["MCP recovery", "Tool crashes fall back to cached evidence and schema repair."],
                ["User continuity", "Responses remain useful, specific, and transparent under failure."]
              ].map(([title, copy]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-white/72 backdrop-blur-md">
                  <BadgeCheck className="mb-4 text-white/80" size={17} />
                  <strong className="block text-sm font-medium text-white">{title}</strong>
                  <p className="mt-2 text-xs leading-5">{copy}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        <motion.footer
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
          className="liquid-glass w-full rounded-3xl p-6 md:p-10 text-white/70 mt-32 md:mt-64"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 mb-10">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3 text-white">
                <LogoGlyph />
                <span className="text-xl font-medium">CONTINUITYOPS</span>
              </div>
              <p className="mt-5 text-sm leading-relaxed max-w-sm">
                ContinuityOps provides premium clarity on AI agent failures, gateway resilience, and MCP recovery - built so teams can preserve user experience during infrastructure chaos.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
              {footerGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="text-sm uppercase tracking-wider text-white font-medium mb-4">{group.title}</h3>
                  <ul className="text-xs space-y-2">
                    {group.links.map((link) => (
                      <li key={link}>{link}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-4">
            <p className="text-[10px] uppercase tracking-widest opacity-50">Curated by @GotInGeorgiG</p>
            <p className="text-[10px] uppercase tracking-widest opacity-50">Built for resilient AI agent operations</p>
          </div>
        </motion.footer>
      </div>
    </main>
  );
}
