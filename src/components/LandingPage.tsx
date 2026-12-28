import React, { useState } from 'react';
import { MobileFrame } from './MobileFrame';
import { EnergyOrb, OrbSwatches, OrbCaption } from './EnergyOrb';
import { ChakraNode, JournalEntry, UserProfile, AgentObservation } from '../types';
import { isShopConfigured } from '../shop/config';
import { Sparkles, ArrowRight, Check, Radio, PenTool, Shield, Cpu, Activity, Heart, Eye } from 'lucide-react';

interface LandingPageProps {
  activeTab: 'body' | 'journal' | 'coach' | 'sound' | 'you';
  onTabChange: (tab: 'body' | 'journal' | 'coach' | 'sound' | 'you') => void;
  chakras: ChakraNode[];
  fieldIndex: number;
  entries: JournalEntry[];
  profile: UserProfile;
  observation: AgentObservation;
  selectedNode: ChakraNode | null;
  onSelectNode: (node: ChakraNode | null) => void;
  onSubmitJournal: (text: string, modality: 'text' | 'voice') => Promise<void>;
  preseededNode: ChakraNode | null;
  onClearPreseed: () => void;
  onLaunchProtocol: (type: 'breath' | 'sound' | 'reflect', chakraKey?: string, hz?: number) => void;
  onSessionComplete: (chakraKey: string, xp: number) => void;
  onOpenFullScreenApp: () => void;
  isSyncing?: boolean;
}

const ORB_Y = 0.32;
const ORB_R = 0.2;

export const LandingPage: React.FC<LandingPageProps> = (props) => {
  const [email, setEmail] = useState('');
  const [emailSubmitted, setEmailSubmitted] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [orbHue, setOrbHue] = useState(0);
  const [starCount, setStarCount] = useState(180);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setEmailError('ENTER A VALID SIGNAL (EMAIL)');
      return;
    }
    setEmailSubmitted(true);
    setEmailError('');
  };

  // Generate SVG Sigil for CTA section
  const cx = 150;
  const cy = 150;
  const R = 110;
  const sigilPts = props.chakras.map((node, i) => {
    const angle = -Math.PI / 2 + (i / props.chakras.length) * Math.PI * 2;
    const r = R * (0.42 + (node.energy / 100) * 0.58);
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      color: node.color,
    };
  });
  const sigilPolyStr = sigilPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="min-h-screen bg-[#05030e] text-[#ecebff] font-disp selection:bg-[#9d98fb]/25 overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 bg-[#05030e]/40 backdrop-blur-md border-b border-[#ecebff]/5">
        <a href="#top" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
          <div className="w-5 h-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#9d98fb_40%,#3a2a8c_100%)] shadow-[0_0_14px_#9d98fb]" />
          <span>chakra<b className="font-normal text-[#9a97b8]">OS</b></span>
        </a>

        <div className="hidden md:flex items-center gap-8 label text-[#9a97b8]">
          <a href="#preview" className="hover:text-[#ecebff] transition-colors">THE APP</a>
          <a href="#loop" className="hover:text-[#ecebff] transition-colors">THE LOOP</a>
          <a href="#surfaces" className="hover:text-[#ecebff] transition-colors">SURFACES</a>
          <a href="#agents" className="hover:text-[#ecebff] transition-colors">AGENTS</a>
        </div>

        <div className="flex items-center gap-3">
          {isShopConfigured && (
            <a href="/shop/" className="label px-2 py-2.5 text-[#ecebff] hover:opacity-80 transition-opacity">
              Shop
            </a>
          )}
          <button
            onClick={props.onOpenFullScreenApp}
            className="label px-4 py-2.5 rounded-full border border-[#ecebff]/15 text-[#ecebff] hover:opacity-80 transition-opacity"
          >
            Launch app
          </button>
        </div>
      </nav>

      {/* Hero — the energy orb */}
      <section id="top" className="relative min-h-[100svh]">
        <EnergyOrb
          className="absolute inset-x-0 top-0 h-[100svh] min-h-[640px]"
          hue={orbHue}
          orbY={ORB_Y}
          radius={ORB_R}
          onStarCount={setStarCount}
        />

        {/* Content starts just under the sphere: top = orb centre + radius + gap */}
        <div className="hero-copy relative z-10 flex flex-col items-center px-6 pb-28 text-center">
          {/* Below 720px the swatches sit under the orb in a row */}
          <OrbSwatches value={orbHue} onChange={setOrbHue} className="mb-7 min-[720px]:hidden" />

          <span className="label text-[#9a97b8] mb-5">chakraOS · an instrument for the inner field</span>
          <h1 className="display text-[#ecebff] max-w-5xl">
            Your inner field, <span className="accent-serif text-[#ecebff]">rendered.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-[1.55] text-[#9a97b8]">
            One sentence of journaling becomes a living map of nine energy centers, read by five quiet agents and tuned by sound.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#access"
              className="label rounded-full bg-[#9d98fb] px-6 py-3.5 text-[#05030e] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9d98fb]"
            >
              Join early access
            </a>
            <a
              href="#preview"
              className="label rounded-full border border-[#ecebff]/15 px-6 py-3.5 text-[#ecebff] transition-opacity hover:opacity-80"
            >
              Try the app
            </a>
          </div>
        </div>

        {/* Desktop swatches: a quiet column on the right edge */}
        <OrbSwatches
          value={orbHue}
          onChange={setOrbHue}
          className="absolute right-8 top-[32svh] z-10 hidden -translate-y-1/2 flex-col min-[720px]:flex"
        />

        <OrbCaption
          className="absolute inset-x-0 bottom-0 z-10"
          facts={[
            { label: 'Field', value: '9 nodes · Soul to Earth' },
            { label: 'Stars', value: `${starCount} seeded` },
            { label: 'Sound', value: '174–963 Hz · 5 agents' },
          ]}
        />
      </section>

      {/* Interactive app preview */}
      <section id="preview" className="relative py-24 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full">
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <span className="label text-[#9d98fb] block">The app</span>
            <h2 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] leading-[1.05]">
              The orb walks you in. <span className="accent-serif">Your light body</span> is waiting at the end.
            </h2>
            <p className="text-[#9a97b8] text-base sm:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed">
              On first launch the orb is your guide: it explains the field, your privacy and your intention, then opens into a view of the human light body with all nine nodes lit.
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <button
                onClick={props.onOpenFullScreenApp}
                className="label rounded-full border border-[#ecebff]/15 px-6 py-3.5 text-[#ecebff] transition-opacity hover:opacity-80"
              >
                Open fullscreen preview
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center">
            <MobileFrame
              activeTab={props.activeTab}
              onTabChange={props.onTabChange}
              chakras={props.chakras}
              fieldIndex={props.fieldIndex}
              entries={props.entries}
              profile={props.profile}
              observation={props.observation}
              selectedNode={props.selectedNode}
              onSelectNode={props.onSelectNode}
              onSubmitJournal={props.onSubmitJournal}
              preseededNode={props.preseededNode}
              onClearPreseed={props.onClearPreseed}
              onLaunchProtocol={props.onLaunchProtocol}
              onSessionComplete={props.onSessionComplete}
              isSyncing={props.isSyncing}
            />
          </div>
        </div>
      </section>

      {/* Section 1: The Loop */}
      <section id="loop" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <span className="font-mono text-xs tracking-[0.24em] text-[#9d98fb] uppercase mb-3 block">
            THE LOOP IS THE PRODUCT
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] mb-4">
            One sentence moves the whole field.
          </h2>
          <p className="text-[#9a97b8] text-base leading-relaxed">
            Everything in chakraOS feeds a single closed loop. You write; the field responds; the coach answers from your own data; sound tunes it back.
          </p>
        </div>

        {/* 5 Loop Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-5 rounded-2xl bg-[#0d0a1f] border border-[#1d1840] relative overflow-hidden border-l-4 border-l-[#E8B23D]">
            <div className="font-mono text-xs font-bold text-[#E8B23D] mb-1">01</div>
            <h3 className="font-bold text-lg text-[#ecebff] mb-2">Journal</h3>
            <p className="text-xs text-[#9a97b8] leading-relaxed">
              A single sentence — text or voice — about what you're noticing right now.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0d0a1f] border border-[#1d1840] relative overflow-hidden border-l-4 border-l-[#9d98fb]">
            <div className="font-mono text-xs font-bold text-[#9d98fb] mb-1">02</div>
            <h3 className="font-bold text-lg text-[#ecebff] mb-2">Field</h3>
            <p className="text-xs text-[#9a97b8] leading-relaxed">
              Agents re-score each node's energy and the composite Field Index.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0d0a1f] border border-[#1d1840] relative overflow-hidden border-l-4 border-l-[#3DDC97]">
            <div className="font-mono text-xs font-bold text-[#3DDC97] mb-1">03</div>
            <h3 className="font-bold text-lg text-[#ecebff] mb-2">Coach</h3>
            <p className="text-xs text-[#9a97b8] leading-relaxed">
              Reflects your patterns back and prescribes a targeted protocol.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0d0a1f] border border-[#1d1840] relative overflow-hidden border-l-4 border-l-[#A56BFF]">
            <div className="font-mono text-xs font-bold text-[#A56BFF] mb-1">04</div>
            <h3 className="font-bold text-lg text-[#ecebff] mb-2">Sound</h3>
            <p className="text-xs text-[#9a97b8] leading-relaxed">
              A solfeggio session tuned to the node that needs alignment.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0d0a1f] border border-[#1d1840] relative overflow-hidden border-l-4 border-l-[#FF5CA8]">
            <div className="font-mono text-xs font-bold text-[#FF5CA8] mb-1">05</div>
            <h3 className="font-bold text-lg text-[#ecebff] mb-2">You</h3>
            <p className="text-xs text-[#9a97b8] leading-relaxed">
              Renders as an aura sigil constellation that shifts as you do.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Five Surfaces */}
      <section id="surfaces" className="py-20 px-6 max-w-7xl mx-auto border-t border-[#1d1840]">
        <div className="max-w-2xl mb-12">
          <span className="font-mono text-xs tracking-[0.24em] text-[#E8B23D] uppercase mb-3 block">
            FIVE SURFACES
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] mb-4">
            An instrument with five faces.
          </h2>
          <p className="text-[#9a97b8] text-base leading-relaxed">
            Each surface owns a color and a job. Together they make the inner field something you can actually read.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#0d0a1f] to-[#09071a] border border-[#1d1840] flex flex-col justify-between min-h-[220px]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-[#9d98fb] uppercase mb-2">01 · BODY</div>
              <h3 className="font-bold text-xl mb-2">The nine-node body</h3>
              <p className="text-xs text-[#9a97b8] leading-relaxed">
                Your default home. A living silhouette of nine glowing nodes, Soul to Earth.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#0d0a1f] to-[#09071a] border border-[#1d1840] flex flex-col justify-between min-h-[220px]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-[#E8B23D] uppercase mb-2">02 · JOURNAL</div>
              <h3 className="font-bold text-xl mb-2">A single sentence is enough</h3>
              <p className="text-xs text-[#9a97b8] leading-relaxed">
                Text or voice. No streak guilt, no walls of prose.
              </p>
            </div>
            <p className="font-serif italic text-xs text-[#ecebff] pt-3 border-t border-[#1d1840]">
              "I felt the tension move out of my chest tonight."
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#0d0a1f] to-[#09071a] border border-[#1d1840] flex flex-col justify-between min-h-[220px]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-[#3DDC97] uppercase mb-2">03 · COACH</div>
              <h3 className="font-bold text-xl mb-2">It already knows your week</h3>
              <p className="text-xs text-[#9a97b8] leading-relaxed">
                Cites your own data — "stress, four times; Third Eye down 18%" — then hands you a move.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#0d0a1f] to-[#09071a] border border-[#1d1840] flex flex-col justify-between min-h-[220px]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-[#A56BFF] uppercase mb-2">04 · SOUND</div>
              <h3 className="font-bold text-xl mb-2">Frequencies, prescribed</h3>
              <p className="text-xs text-[#9a97b8] leading-relaxed">
                Binaural and solfeggio sessions — 852 Hz, alpha, low drone — matched to your quiet node.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#0d0a1f] to-[#09071a] border border-[#1d1840] flex flex-col justify-between min-h-[220px]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-[#FF5CA8] uppercase mb-2">05 · YOU</div>
              <h3 className="font-bold text-xl mb-2">The shape of your field</h3>
              <p className="text-xs text-[#9a97b8] leading-relaxed">
                An aura sigil, XP, streak, and a thirty-day intention set in your own words.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Five Agents Table */}
      <section id="agents" className="py-20 px-6 max-w-7xl mx-auto border-t border-[#1d1840]">
        <div className="max-w-2xl mb-10">
          <span className="font-mono text-xs tracking-[0.24em] text-[#3DDC97] uppercase mb-3 block">
            QUIET INTELLIGENCE
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] mb-4">
            Five agents underneath.
          </h2>
          <p className="text-[#9a97b8] text-base leading-relaxed">
            The math is deterministic; the language is human; nothing is ever a diagnosis.
          </p>
        </div>

        <div className="rounded-2xl border border-[#1d1840] bg-[#09071a] overflow-hidden">
          <div className="p-5 border-b border-[#1d1840] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8B23D]" />
              <span className="font-bold font-disp">Awareness Agent</span>
            </div>
            <span className="font-mono text-xs text-[#9a97b8]">TAGS & SURFACES</span>
          </div>

          <div className="p-5 border-b border-[#1d1840] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#9d98fb]" />
              <span className="font-bold font-disp">Field Agent</span>
            </div>
            <span className="font-mono text-xs text-[#9a97b8]">SCORING ENGINE</span>
          </div>

          <div className="p-5 border-b border-[#1d1840] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3DDC97]" />
              <span className="font-bold font-disp">Coach Agent</span>
            </div>
            <span className="font-mono text-xs text-[#9a97b8]">MEMORY & PROTOCOLS</span>
          </div>

          <div className="p-5 border-b border-[#1d1840] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A56BFF]" />
              <span className="font-bold font-disp">Frequency Agent</span>
            </div>
            <span className="font-mono text-xs text-[#9a97b8]">SESSION COMPOSER</span>
          </div>

          <div className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5CA8]" />
              <span className="font-bold font-disp">Oracle Agent</span>
            </div>
            <span className="font-mono text-xs text-[#9a97b8]">OBSERVATION & BREAKTHROUGHS</span>
          </div>
        </div>
      </section>

      {/* Full-bleed Journaling Moment */}
      <section className="py-28 px-6 bg-[#030209] border-y border-[#1d1840] text-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#36F5A6]/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-3xl mx-auto relative z-10 space-y-6">
          <span className="font-mono text-xs tracking-[0.24em] text-[#9a97b8] uppercase">
            THIS IS THE WHOLE INTERFACE
          </span>

          <blockquote className="font-serif italic text-3xl sm:text-5xl text-[#ecebff] leading-snug">
            "The drums under the breath did something I can't explain."
          </blockquote>

          <div className="flex items-center justify-center gap-2 pt-2">
            <span className="font-mono text-xs tracking-wider uppercase px-3 py-1 rounded-lg bg-[#05030e] border border-[#36F5A6]/40 text-[#36F5A6]">
              HEART
            </span>
            <span className="font-mono text-xs tracking-wider uppercase px-3 py-1 rounded-lg bg-[#05030e] border border-[#1d1840] text-[#9a97b8]">
              RELEASE
            </span>
            <span className="font-mono text-xs tracking-wider text-[#5c5880]">
              TUE · 14 MAY
            </span>
          </div>
        </div>
      </section>

      {/* Closing CTA & Email Capture */}
      <section id="access" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="font-mono text-xs tracking-[0.24em] text-[#9d98fb] uppercase block">
              EARLY ACCESS
            </span>

            <h2 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em]">
              Begin reading your field.
            </h2>

            <p className="text-[#9a97b8] text-lg max-w-lg">
              chakraOS is in private testing. Leave your signal and we'll open a node for you.
            </p>

            <form onSubmit={handleEmailSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md pt-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="flex-1 bg-[#0d0a1f] border border-[#2a2358] rounded-xl px-4 py-3.5 text-sm font-mono text-[#ecebff] placeholder:text-[#5c5880] outline-none focus:border-[#9d98fb]"
              />
              <button
                type="submit"
                className="font-mono text-xs font-bold tracking-wider uppercase px-6 py-3.5 rounded-full bg-[#9d98fb] text-[#05030e] hover:bg-[#9d98fb]/90 transition-all shadow-lg"
              >
                Join Waitlist
              </button>
            </form>

            {emailError && (
              <div className="font-mono text-xs text-[#FF4D5E]">{emailError}</div>
            )}

            {emailSubmitted && (
              <div className="font-mono text-xs text-[#36F5A6] flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>YOU'RE ON THE FIELD. WE'LL BE IN TOUCH.</span>
              </div>
            )}

            <div className="font-mono text-[11px] text-[#5c5880]">
              PRIVATE · YOUR JOURNAL IS YOURS · NO SPAM
            </div>
          </div>

          {/* Aura Sigil SVG Graphic */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-80 h-80 flex items-center justify-center">
              <svg viewBox="0 0 300 300" className="w-full h-full drop-shadow-[0_0_30px_rgba(107,107,255,0.4)]">
                <circle cx={cx} cy={cy} r={R} fill="none" stroke="#1d1840" strokeWidth="1" />
                <circle cx={cx} cy={cy} r={R * 0.6} fill="none" stroke="#151133" strokeWidth="1" />

                {props.chakras.map((_, i) => {
                  const angle = -Math.PI / 2 + (i / props.chakras.length) * Math.PI * 2;
                  return (
                    <line
                      key={i}
                      x1={cx}
                      y1={cy}
                      x2={cx + Math.cos(angle) * R}
                      y2={cy + Math.sin(angle) * R}
                      stroke="#120e2b"
                      strokeWidth="1"
                    />
                  );
                })}

                <polygon
                  points={sigilPolyStr}
                  fill="rgba(107,107,255,0.12)"
                  stroke="rgba(124,142,255,0.6)"
                  strokeWidth="1.5"
                />

                {sigilPts.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r="5" fill={p.color} className="animate-pulse" />
                ))}

                <circle cx={cx} cy={cy} r="3" fill="#EAF0FF" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1d1840] py-8 px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-[#5c5880]">
        <div className="flex items-center gap-2 font-disp font-bold text-sm text-[#ecebff]">
          <span className="w-3 h-3 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#9d98fb_40%,#3a2a8c_100%)]" />
          <span>chakra<b>OS</b></span>
        </div>

        <div className="text-center">
          CLINICAL MYSTICISM · 9 NODES · 5 AGENTS · AN INSTRUMENT FOR THE INNER FIELD
        </div>

        <nav className="flex items-center gap-5">
          {isShopConfigured && (
            <a href="/shop/" className="hover:text-[#ecebff] transition-colors">SHOP</a>
          )}
          <a href="/terms/" className="hover:text-[#ecebff] transition-colors">TERMS OF USE</a>
          <a href="/privacy/" className="hover:text-[#ecebff] transition-colors">PRIVACY POLICY</a>
          <a href="https://animatedwebs.com/templates/threeui-energy-orb?ref=credit" className="hover:text-[#ecebff] transition-colors">
            Motion by AnimatedWebs
          </a>
        </nav>
      </footer>
    </div>
  );
};
