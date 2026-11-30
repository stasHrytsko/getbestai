import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2, User, Bot, TrendingDown, TrendingUp, Info, Clock, Moon, ChevronDown, ArrowRight, Plus, Minus,
} from 'lucide-react';
import { loadModels } from './modelData.js';
import {
  PRESETS, LANGUAGES, INSTRUCTION_SIZES, REFERENCE_SIZES, MESSAGE_LENGTHS,
  INPUT_SIZES, OUTPUT_SIZES, COMPLEXITY,
  compare, pickTopModels, selectableModels, qualityTier,
} from './costModel.js';

/* ─────────────────────────────────────────────────────────────
   FORMATTING
───────────────────────────────────────────────────────────── */
function money(v) {
  if (v == null || !isFinite(v)) return '—';
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a === 0)   return '$0';
  if (a < 0.01)  return `${sign}$${a.toFixed(4)}`;
  if (a < 1)     return `${sign}$${a.toFixed(3)}`;
  if (a < 100)   return `${sign}$${a.toFixed(2)}`;
  return `${sign}$${Math.round(a).toLocaleString('en-US')}`;
}
const num = v => Math.round(v).toLocaleString('en-US');
const pct = v => `${Math.round(v * 100)}%`;

/* Palette: warm off-white, near-black ink, muted brown-grey, two soft accents */
const C = {
  ink:    '#0b0d10',
  muted:  '#5f584e',
  faint:  '#8f887d',
  line:   '#dcd8d1',
  panel:  '#f2f0ec',
  orange: '#eba96e',
  blue:   '#8fc3d8',
};

const ROLE_LABELS = {
  cheapest:  'Cheapest that can do the job',
  value:     'Best quality for the money',
  strongest: 'Most capable',
  manual:    'Your pick',
};

const DRIVER_META = [
  { key: 'instructions', label: 'Instructions',            color: C.ink },
  { key: 'reference',    label: 'Looked-up info',          color: C.blue },
  { key: 'conversation', label: 'Conversation / document', color: C.orange },
  { key: 'output',       label: "AI's answers",            color: '#b8b0a3' },
];

const DRIVER_ADVICE = {
  instructions: 'Instructions are the biggest part. Shorter instructions, or prompt caching (ask your developer, most AI providers support it), cut this part a lot.',
  reference:    'Looked-up info is the biggest part. Giving the AI only the relevant snippet instead of whole documents cuts it.',
  conversation: 'The conversation or document itself is the biggest part. Shorter dialogs, or sending only the relevant pages, move the number most.',
  output:       "The AI's answers are the biggest part. Asking for shorter answers, or using a cheaper model for long texts, helps.",
};
function driverAdvice(drivers, shape) {
  const top = Object.entries(drivers).sort((a, b) => b[1] - a[1])[0][0];
  const base = DRIVER_ADVICE[top];
  return shape === 'dialog'
    ? `On every reply the AI re-reads its instructions, the looked-up info and the whole conversation so far. ${base}`
    : base;
}

const people = h => {
  const n = h / 160;
  return n >= 0.95 ? `${n.toFixed(1)} full-time ${n < 1.05 ? 'person' : 'people'}` : `${Math.round(n * 100)}% of one full-time person`;
};

/* The one-line answer: which option wins, and why AI does or doesn't pay off */
function buildVerdict(results, cfg) {
  if (!results.length) return null;
  const best = [...results].sort((a, b) => b.r.savingsMonth - a.r.savingsMonth)[0];
  const { r } = best;
  const name = best.pick.model.name;
  const u = cfg.unit;

  if (r.savingsMonth > 0) {
    const lines = [`Best option: ${name}, ${pct(r.savingsPct)} cheaper than people alone.`];
    if (r.breakevenPerDay != null && r.fixed > 0)
      lines.push(`Pays off from ${num(Math.ceil(r.breakevenPerDay))} ${u}s a day. You have ${num(cfg.perDay)}.`);
    if (r.hoursSaved > 0)
      lines.push(`Frees about ${num(r.hoursSaved)} staff hours a month, roughly ${people(r.hoursSaved)}.`);
    return { good: true, best, title: `AI saves about ${money(r.savingsMonth)} a month`, lines };
  }

  let reason;
  if (r.aiPerUnit >= r.humanPerUnit) {
    reason = `Even with ${name}, the AI bill is ${money(r.aiPerUnit)} per ${u}, more than the ${money(r.humanPerUnit)} a person costs. Shorter instructions or less looked-up info would change that.`;
  } else if (r.aiPerUnit + r.humanTouchPerUnit >= r.humanPerUnit) {
    reason = `Staff would still spend too much time on handoffs and checks: ${money(r.aiPerUnit + r.humanTouchPerUnit)} per ${u} with AI against ${money(r.humanPerUnit)} done by hand. Fewer handoffs or lighter checks would make it pay.`;
  } else {
    reason = `The volume is too small to cover ${money(r.fixed)} a month of fixed costs. It pays off from ${num(Math.ceil(r.breakevenPerDay))} ${u}s a day; you have ${num(cfg.perDay)}.`;
  }
  return {
    good: false, best,
    title: "At these numbers AI doesn't pay off",
    lines: [reason, `Closest option: ${name}, ${money(-r.savingsMonth)} a month more than people alone.`],
  };
}

/* ─────────────────────────────────────────────────────────────
   SMALL UI PIECES
───────────────────────────────────────────────────────────── */
function Eyebrow({ children, className = '' }) {
  return (
    <p className={`text-[12px] uppercase tracking-[0.14em] text-[#5f584e] ${className}`}>{children}</p>
  );
}

function Section({ step, title, children }) {
  return (
    <section className="border-t border-[#0b0d10] pt-5 pb-10">
      <Eyebrow className="mb-2">{String(step).padStart(2, '0')} · Step</Eyebrow>
      <h2 className="text-[26px] lg:text-[30px] leading-[1.1] tracking-[-0.02em] text-[#0b0d10] mb-6">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <label className="text-[14px] text-[#0b0d10]">{label}</label>
        {hint && <span className="text-[12px] text-[#8f887d] text-right">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const inputBox = 'border border-[#dcd8d1] bg-white focus-within:border-[#0b0d10] transition-colors';

function Select({ value, onChange, children }) {
  return (
    <div className={`relative ${inputBox}`}>
      <select
        value={value}
        onChange={onChange}
        className="w-full appearance-none bg-transparent px-4 py-3 pr-10 text-[15px] text-[#0b0d10] outline-none rounded-none"
      >
        {children}
      </select>
      <ChevronDown size={16} strokeWidth={1.5} className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#0b0d10]" />
    </div>
  );
}

function NumberInput({ value, onChange, suffix, min = 0, max, step = 1 }) {
  return (
    <div className={`flex items-center ${inputBox}`}>
      <input
        type="number"
        inputMode="decimal"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={e => {
          const v = e.target.value === '' ? 0 : Number(e.target.value);
          if (!Number.isNaN(v)) onChange(max != null ? Math.min(max, Math.max(min, v)) : Math.max(min, v));
        }}
        className="w-full bg-transparent px-4 py-3 text-[15px] text-[#0b0d10] outline-none tabular-nums rounded-none"
      />
      {suffix && <span className="pr-4 text-[13px] text-[#8f887d] whitespace-nowrap">{suffix}</span>}
    </div>
  );
}

function Segmented({ options, value, onChange, showHint = true }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(o => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`px-3 py-2.5 border text-left transition-colors ${
              active
                ? 'border-[#0b0d10] bg-[#0b0d10]'
                : 'border-[#dcd8d1] bg-white hover:border-[#0b0d10]'
            }`}
          >
            <div className={`text-[14px] ${active ? 'text-white' : 'text-[#0b0d10]'}`}>{o.label}</div>
            {showHint && o.hint && (
              <div className={`text-[11.5px] leading-tight mt-0.5 ${active ? 'text-white/60' : 'text-[#8f887d]'}`}>{o.hint}</div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Row({ label, value, strong, muted, tone }) {
  const toneCls = tone === 'bad' ? 'text-[#b4542a]' : 'text-[#0b0d10]';
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className={`text-[14px] ${muted ? 'text-[#8f887d]' : 'text-[#5f584e]'}`}>{label}</span>
      <span className={`text-[14px] tabular-nums ${strong ? 'font-semibold' : ''} ${muted ? 'text-[#8f887d]' : toneCls}`}>{value}</span>
    </div>
  );
}

function Divider() {
  return <div className="border-t border-[#dcd8d1] my-2" />;
}

function DriversBar({ drivers }) {
  return (
    <div>
      <div className="flex h-3 overflow-hidden bg-white">
        {DRIVER_META.map(d => drivers[d.key] > 0.001 && (
          <div key={d.key} style={{ width: `${drivers[d.key] * 100}%`, background: d.color }} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3">
        {DRIVER_META.map(d => (
          <div key={d.key} className="flex items-center gap-2 text-[13px] text-[#5f584e]">
            <span className="w-2.5 h-2.5" style={{ background: d.color }} />
            <span>{d.label}</span>
            <span className="ml-auto tabular-nums text-[#0b0d10]">{pct(drivers[d.key])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   RESULT CARDS
───────────────────────────────────────────────────────────── */
function HumanCard({ r, cfg }) {
  return (
    <div className="bg-[#f2f0ec] p-6">
      <div className="flex items-center gap-2 mb-1">
        <User size={16} strokeWidth={1.5} className="text-[#0b0d10]" />
        <Eyebrow>People only · today</Eyebrow>
      </div>
      <div className="text-[40px] leading-none tracking-[-0.03em] tabular-nums text-[#0b0d10] mt-3 mb-1">
        {money(r.humanOnlyMonth)}
        <span className="text-[16px] tracking-normal text-[#5f584e] ml-2">/ month</span>
      </div>
      <Divider />
      <Row label={`Per ${cfg.unit}`} value={money(r.humanPerUnit)} />
      <Row label="Per successful result" value={money(r.costPerResultHuman)} />
      <Row label={`${cfg.unit[0].toUpperCase() + cfg.unit.slice(1)}s per month`} value={num(r.units)} muted />
    </div>
  );
}

function ModelCard({ pick, r, cfg, tier, recommended }) {
  const good = r.savingsMonth >= 0;
  return (
    <div className={`bg-[#f2f0ec] ${recommended ? 'outline outline-1 outline-[#0b0d10]' : ''}`}>
      <div className="p-6 pb-5">
        <div className="flex items-center gap-2 mb-3">
          <Bot size={16} strokeWidth={1.5} className="text-[#0b0d10]" />
          <Eyebrow>{ROLE_LABELS[pick.role]}</Eyebrow>
          {recommended && (
            <span className="ml-auto text-[11px] uppercase tracking-[0.14em] bg-[#0b0d10] text-white px-2 py-1">Recommended</span>
          )}
        </div>
        <h3 className="text-[24px] leading-tight tracking-[-0.02em] text-[#0b0d10]">{pick.model.name}</h3>
        <p className="text-[13px] text-[#5f584e] mt-1">
          {pick.model.creator}{tier ? ` · ${tier}` : ''}
        </p>
      </div>

      <div className="px-6 py-5" style={{ background: good ? C.blue : C.orange }}>
        <div className="flex items-center gap-1.5 text-[13px] text-[#0b0d10] mb-1">
          {good
            ? <TrendingDown size={15} strokeWidth={1.5} />
            : <TrendingUp size={15} strokeWidth={1.5} />}
          <span>{good ? 'Saves per month' : 'Costs more per month'}</span>
        </div>
        <div className="text-[40px] leading-none tracking-[-0.03em] tabular-nums text-[#0b0d10]">
          {money(Math.abs(r.savingsMonth))}
          <span className="text-[16px] tracking-normal ml-2">{pct(Math.abs(r.savingsPct))}</span>
        </div>
      </div>

      <div className="p-6 pt-4">
        <Row label={`AI bill per ${cfg.unit}`} value={money(r.aiPerUnit)} />
        <Row label={`Per ${cfg.unit}, incl. staff time`} value={money(r.aiAllInPerUnit)} />
        <Row label="Per successful result" value={money(r.costPerResultAi)} strong />

        <Divider />
        <Row label="AI service bill / month" value={money(r.aiModelMonth)} />
        <Row label="Staff time for handoffs & checks" value={money(r.humanWithAi)} />
        <Row label="Fixed costs" value={money(r.fixed)} />
        <Row label="Total with AI / month" value={money(r.aiTotalMonth)} strong />

        <Divider />
        <Row
          label="Pays off from"
          value={r.breakevenPerDay == null ? "doesn't at these numbers" : `${num(Math.ceil(r.breakevenPerDay))} ${cfg.unit}s/day`}
          tone={r.breakevenPerDay == null ? 'bad' : undefined}
        />
        <Row label="Staff time freed" value={`${num(r.hoursSaved)} h/mo`} />
        {Math.abs(r.extraResults) >= 1 && (
          <Row
            label="Results vs today"
            value={`${r.extraResults > 0 ? '+' : '−'}${num(Math.abs(r.extraResults))} / mo`}
            tone={r.extraResults > 0 ? undefined : 'bad'}
          />
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN
───────────────────────────────────────────────────────────── */
function presetToCfg(preset, prev) {
  return {
    language: prev?.language || 'uk',
    shape: 'dialog', turns: 4, messageLength: 'short', inputSize: 'small', outputSize: 'medium',
    ...preset,
    presetId: preset.id,
  };
}

function fmtDate(iso, withDay) {
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-US', withDay ? { day: 'numeric', month: 'short', year: 'numeric' } : { month: 'long', year: 'numeric' });
}

function PricesNote({ source, savedAt }) {
  if (source === 'live') return null;
  const text = source === 'cache'
    ? `Live prices are unavailable right now. Showing prices saved on ${fmtDate(savedAt, true)}.`
    : `Live prices are unavailable. Showing approximate reference prices from ${fmtDate(savedAt)}; current prices may differ.`;
  return (
    <div className="flex gap-2.5 text-[13px] text-[#0b0d10] border border-[#eba96e] bg-[#fbeee2] px-4 py-3">
      <Info size={15} strokeWidth={1.5} className="shrink-0 mt-0.5" />
      {text}
    </div>
  );
}

function Verdict({ verdict }) {
  return (
    <div className="p-6 lg:p-8" style={{ background: verdict.good ? C.blue : C.orange }}>
      <div className="flex items-center gap-2 mb-4">
        {verdict.good ? <TrendingDown size={16} strokeWidth={1.5} /> : <TrendingUp size={16} strokeWidth={1.5} />}
        <Eyebrow className="!text-[#0b0d10]">{verdict.good ? 'Worth it' : 'Not worth it yet'}</Eyebrow>
      </div>
      <h3 className="text-[32px] lg:text-[40px] leading-[1.05] tracking-[-0.03em] text-[#0b0d10]">{verdict.title}</h3>
      <div className="mt-4 space-y-2">
        {verdict.lines.map((l, i) => (
          <p key={i} className="text-[15px] lg:text-[16px] leading-relaxed text-[#0b0d10]">{l}</p>
        ))}
      </div>
    </div>
  );
}

export default function AgentCostCalculator() {
  const [models, setModels]   = useState([]);
  const [prices, setPrices]   = useState({ source: 'live', savedAt: null });
  const [loading, setLoading] = useState(true);
  const [refine, setRefine]   = useState(false);

  const [cfg, setCfg] = useState(() => presetToCfg(PRESETS[0]));
  const [modelMode, setModelMode] = useState('auto');      // 'auto' | 'manual'
  const [complexity, setComplexity] = useState('medium');
  const [manualIds, setManualIds] = useState(['', '', '']);

  useEffect(() => {
    let alive = true;
    loadModels().then(({ models: m, source, savedAt }) => {
      if (!alive) return;
      setModels(m); setPrices({ source, savedAt }); setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const set = (key) => (value) => setCfg(c => ({ ...c, [key]: value }));
  const choosable = useMemo(() => selectableModels(models), [models]);

  const picks = useMemo(() => {
    if (modelMode === 'auto') return pickTopModels(models, cfg, complexity);
    return manualIds
      .map(id => choosable.find(m => m.id === id))
      .filter(Boolean)
      .map(model => ({ role: 'manual', model }));
  }, [modelMode, models, cfg, complexity, manualIds, choosable]);

  const results  = useMemo(() => picks.map(p => ({ pick: p, r: compare(cfg, p.model) })), [picks, cfg]);
  const baseline = useMemo(() => compare(cfg, { price_input_per_1m: 0, price_output_per_1m: 0 }), [cfg]);
  const verdict  = useMemo(() => buildVerdict(results, cfg), [results, cfg]);
  const unitCap  = cfg.unit[0].toUpperCase() + cfg.unit.slice(1);

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="min-h-screen bg-white text-[#0b0d10] font-sans">

      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#dcd8d1]">
        <div className="max-w-6xl mx-auto px-5 lg:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 bg-[#0b0d10]" />
            <span className="text-[20px] tracking-[-0.01em]">GetBestAI</span>
          </div>
          <button
            type="button"
            onClick={() => scrollTo('results')}
            className="hidden sm:inline-flex items-center gap-2 text-[14px] border border-[#0b0d10] px-4 py-2 hover:bg-[#0b0d10] hover:text-white transition-colors"
          >
            See the answer <ArrowRight size={15} strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 lg:px-10">

        {/* Hero */}
        <section className="pt-12 lg:pt-20 pb-12 lg:pb-16">
          <Eyebrow className="mb-5">AI agent vs people · cost calculator</Eyebrow>
          <h1 className="text-[40px] sm:text-[52px] lg:text-[68px] leading-[1.02] tracking-[-0.035em] max-w-5xl">
            Should an AI agent do this work?
            <span className="block text-[#5f584e]">And if so, which one.</span>
          </h1>
          <p className="text-[17px] lg:text-[19px] leading-relaxed text-[#5f584e] mt-6 max-w-2xl">
            Describe the work in four numbers. You get a straight answer: how much an AI agent saves
            each month and which one to use, or why it doesn't pay off. The staff time an agent still
            needs for handoffs and checks is counted too.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-8 max-w-xl">
            <button
              type="button"
              onClick={() => scrollTo('inputs')}
              className="flex-1 flex items-center justify-between bg-[#0b0d10] text-white text-[16px] px-6 py-4 hover:bg-black transition-colors"
            >
              Describe the work <ArrowRight size={18} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('results')}
              className="flex-1 flex items-center justify-between bg-[#f2f0ec] text-[#0b0d10] text-[16px] px-6 py-4 hover:bg-[#e8e5df] transition-colors"
            >
              See the answer <ArrowRight size={18} strokeWidth={1.5} />
            </button>
          </div>
        </section>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:items-start pb-20">

          {/* ── INPUTS ── */}
          <div id="inputs" className="scroll-mt-20">
            <Section step={1} title="Describe the work">
              <Field label="Type of work" hint="fills in sensible defaults">
                <Select
                  value={cfg.presetId}
                  onChange={e => setCfg(c => presetToCfg(PRESETS.find(p => p.id === e.target.value), c))}
                >
                  {PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                </Select>
              </Field>
              <Field label={`${unitCap}s per day`}>
                <NumberInput value={cfg.perDay} onChange={set('perDay')} />
              </Field>
              <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                <Field label="Staff cost per hour" hint="with taxes">
                  <NumberInput value={cfg.hourly} onChange={set('hourly')} suffix="$/h" step={0.5} />
                </Field>
                <Field label={`Minutes per ${cfg.unit}`} hint="for a person">
                  <NumberInput value={cfg.humanMinutes} onChange={set('humanMinutes')} suffix="min" step={0.5} />
                </Field>
              </div>
            </Section>

            {/* Refine toggle */}
            <button
              type="button"
              onClick={() => setRefine(v => !v)}
              aria-expanded={refine}
              className="w-full flex items-center justify-between gap-4 border border-[#0b0d10] px-5 py-4 text-left hover:bg-[#f2f0ec] transition-colors mb-10"
            >
              <span>
                <span className="block text-[16px]">{refine ? 'Hide the details' : 'Refine the estimate'}</span>
                <span className="block text-[13px] text-[#8f887d] mt-0.5">
                  Message length, instructions, which AI, checks and fixed costs. The defaults already fit the type of work.
                </span>
              </span>
              {refine ? <Minus size={20} strokeWidth={1.5} className="shrink-0" /> : <Plus size={20} strokeWidth={1.5} className="shrink-0" />}
            </button>

            {refine && (
              <>
                <Section step={2} title="Details of the work">
                  <Field label="How the work happens">
                    <Segmented
                      value={cfg.shape}
                      onChange={set('shape')}
                      options={[
                        { id: 'dialog', label: 'Conversation', hint: 'back-and-forth with a customer' },
                        { id: 'single', label: 'One-off task', hint: 'one document in, one result out' },
                      ]}
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                    <Field label="Language" hint="others cost a bit more">
                      <Select value={cfg.language} onChange={e => set('language')(e.target.value)}>
                        {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                      </Select>
                    </Field>
                    <Field label="Working days a month">
                      <NumberInput value={cfg.days} onChange={set('days')} max={31} />
                    </Field>
                  </div>

                  {cfg.shape === 'dialog' ? (
                    <>
                      <Field label="Customer messages per conversation" hint="the AI replies to each">
                        <NumberInput value={cfg.turns} onChange={set('turns')} min={1} max={60} />
                      </Field>
                      <Field label="Typical message length">
                        <Segmented options={MESSAGE_LENGTHS} value={cfg.messageLength} onChange={set('messageLength')} />
                      </Field>
                    </>
                  ) : (
                    <>
                      <Field label="Size of each document">
                        <Segmented options={INPUT_SIZES} value={cfg.inputSize} onChange={set('inputSize')} />
                      </Field>
                      <Field label="Size of each result">
                        <Segmented options={OUTPUT_SIZES} value={cfg.outputSize} onChange={set('outputSize')} />
                      </Field>
                    </>
                  )}

                  <Field label="How detailed the AI's instructions are" hint="rules, tone, steps">
                    <Segmented options={INSTRUCTION_SIZES} value={cfg.instructions} onChange={set('instructions')} />
                  </Field>
                  <Field label="Info the AI looks up for each answer" hint="price list, policies">
                    <Segmented options={REFERENCE_SIZES} value={cfg.reference} onChange={set('reference')} />
                  </Field>
                </Section>

                <Section step={3} title="Which AI">
                  <Segmented
                    value={modelMode}
                    onChange={setModelMode}
                    options={[
                      { id: 'auto',   label: 'Let the calculator pick', hint: 'three options for the task' },
                      { id: 'manual', label: 'Pick models myself',      hint: 'up to three' },
                    ]}
                  />
                  {modelMode === 'auto' ? (
                    <Field label="How hard is the task?" hint="harder tasks need a stronger AI">
                      <Segmented options={COMPLEXITY} value={complexity} onChange={setComplexity} />
                    </Field>
                  ) : (
                    <div className="space-y-2">
                      {manualIds.map((id, i) => (
                        <Select
                          key={i}
                          value={id}
                          onChange={e => setManualIds(ids => ids.map((x, j) => (j === i ? e.target.value : x)))}
                        >
                          <option value="">{`Model ${i + 1}: choose…`}</option>
                          {choosable.map(m => (
                            <option key={m.id} value={m.id}>{m.creator} · {m.name}</option>
                          ))}
                        </Select>
                      ))}
                    </div>
                  )}
                </Section>

                <Section step={4} title="Reality check">
                  <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                    <Field label="Results today" hint="sale, booking, solved">
                      <NumberInput value={cfg.humanOutcome} onChange={set('humanOutcome')} suffix="%" max={100} />
                    </Field>
                    <Field label="Results with AI">
                      <NumberInput value={cfg.outcome} onChange={set('outcome')} suffix="%" max={100} />
                    </Field>
                    <Field label="Passed to a person" hint="AI can't handle">
                      <NumberInput value={cfg.handoff} onChange={set('handoff')} suffix="%" max={100} />
                    </Field>
                    <Field label="Checked by a person">
                      <NumberInput value={cfg.review} onChange={set('review')} suffix="%" max={100} />
                    </Field>
                    <Field label="Minutes per check">
                      <NumberInput value={cfg.reviewMinutes} onChange={set('reviewMinutes')} suffix="min" step={0.5} />
                    </Field>
                    <Field label="Extra for redos" hint="AI's second tries">
                      <NumberInput value={cfg.retry} onChange={set('retry')} suffix="%" max={300} />
                    </Field>
                  </div>
                  <Field label="Fixed costs" hint="platform, setup, support">
                    <NumberInput value={cfg.fixed} onChange={set('fixed')} suffix="$/mo" step={10} />
                  </Field>
                </Section>
              </>
            )}
          </div>

          {/* ── RESULTS ── */}
          <div id="results" className="lg:sticky lg:top-24 scroll-mt-20 border-t border-[#0b0d10] pt-5">
            <Eyebrow className="mb-2">The answer</Eyebrow>
            <h2 className="text-[26px] lg:text-[30px] leading-[1.1] tracking-[-0.02em] mb-6">AI agent or people?</h2>

            <div className="space-y-3">
              {loading ? (
                <div className="flex items-center justify-center gap-2 text-[14px] text-[#5f584e] bg-[#f2f0ec] p-10">
                  <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> Loading AI prices…
                </div>
              ) : verdict ? (
                <Verdict verdict={verdict} />
              ) : (
                <div className="text-[15px] text-[#5f584e] bg-[#f2f0ec] p-6">
                  {modelMode === 'manual' ? 'Choose at least one model.' : 'No AI with a known price is strong enough for this task.'}
                </div>
              )}

              {!loading && <PricesNote {...prices} />}

              <div className="pt-8">
                <Eyebrow className="mb-4">The options compared</Eyebrow>
                <div className="space-y-3">
                  <HumanCard r={baseline} cfg={cfg} />
                  {!loading && results.map(({ pick, r }) => (
                    <ModelCard
                      key={pick.model.id + pick.role}
                      pick={pick}
                      r={r}
                      cfg={cfg}
                      tier={qualityTier(pick.model, models)}
                      recommended={verdict?.good && verdict.best.pick === pick}
                    />
                  ))}
                </div>
              </div>

              {results[0] && (
                <div className="bg-[#f2f0ec] p-6">
                  <Eyebrow className="mb-2">What makes up the AI bill</Eyebrow>
                  <p className="text-[14px] text-[#5f584e] mb-4">
                    For {(verdict?.best ?? results[0]).pick.model.name}, per {cfg.unit}
                  </p>
                  <DriversBar drivers={(verdict?.best ?? results[0]).r.drivers} />
                  <p className="text-[15px] text-[#0b0d10] mt-5 leading-relaxed">
                    {driverAdvice((verdict?.best ?? results[0]).r.drivers, cfg.shape)}
                  </p>
                </div>
              )}

              <div className="border border-[#dcd8d1] p-6">
                <Eyebrow className="mb-3">Not in the money, but real</Eyebrow>
                <div className="space-y-2.5 text-[15px] text-[#0b0d10]">
                  <div className="flex gap-2.5"><Clock size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />Customers get answers in seconds, not hours.</div>
                  <div className="flex gap-2.5"><Moon size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />Works nights, weekends and busy peaks without extra hires.</div>
                </div>
                <p className="text-[12.5px] text-[#8f887d] mt-4 leading-relaxed">
                  Estimates only, based on typical message and document sizes. AI prices come from
                  Artificial Analysis. Test on real conversations before committing.
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
