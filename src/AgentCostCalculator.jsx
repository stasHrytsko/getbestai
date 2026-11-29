import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Loader2, User, Bot, TrendingDown, TrendingUp, Info, Clock, Moon,
} from 'lucide-react';
import { loadModels } from './modelData.js';
import {
  PRESETS, LANGUAGES, INSTRUCTION_SIZES, REFERENCE_SIZES, MESSAGE_LENGTHS,
  INPUT_SIZES, OUTPUT_SIZES, COMPLEXITY,
  compare, pickTopModels, selectableModels,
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

const ROLE_LABELS = {
  cheapest:  { label: 'Cheapest that fits', cls: 'bg-blue-50 text-blue-700 border-blue-100' },
  value:     { label: 'Best value',         cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  strongest: { label: 'Strongest',          cls: 'bg-purple-50 text-purple-700 border-purple-100' },
  manual:    { label: 'Your pick',          cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const DRIVER_META = [
  { key: 'instructions', label: 'Instructions', color: '#6366f1' },
  { key: 'reference',    label: 'Reference info', color: '#0ea5e9' },
  { key: 'conversation', label: 'Conversation / input', color: '#f59e0b' },
  { key: 'output',       label: 'Answers', color: '#10b981' },
];

const DRIVER_ADVICE = {
  instructions: 'Instructions are the biggest cost: they are re-sent with every call. Shorten them, and use prompt caching where the provider supports it.',
  reference:    'Reference info is the biggest cost. Pull only the snippet relevant to the question instead of whole documents.',
  conversation: 'The conversation or input itself is the biggest cost. Shorter dialogs, summarising long histories, or trimming the input (only relevant pages, a clean transcript) move the number most.',
  output:       'Generated answers are the biggest cost. Ask for shorter, structured output, or use a cheaper model for long generation.',
};
function driverAdvice(drivers, shape) {
  const top = Object.entries(drivers).sort((a, b) => b[1] - a[1])[0][0];
  const base = DRIVER_ADVICE[top];
  return shape === 'dialog'
    ? `Every reply re-sends the instructions, reference info and the whole conversation so far. ${base}`
    : base;
}

/* ─────────────────────────────────────────────────────────────
   SMALL UI PIECES
───────────────────────────────────────────────────────────── */
function Section({ step, title, children }) {
  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-5 mb-4">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">
          {step}
        </span>
        <h2 className="text-[15px] font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label className="text-[13px] font-medium text-gray-700">{label}</label>
        {hint && <span className="text-[11px] text-gray-400 text-right">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function NumberInput({ value, onChange, suffix, min = 0, max, step = 1 }) {
  return (
    <div className="flex items-center bg-slate-50 border border-gray-200 rounded-xl focus-within:border-blue-400 focus-within:bg-white transition-colors">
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
        className="w-full bg-transparent px-3 py-2 text-sm text-gray-900 outline-none"
      />
      {suffix && <span className="pr-3 text-xs text-gray-400 whitespace-nowrap">{suffix}</span>}
    </div>
  );
}

function Segmented({ options, value, onChange, showHint = true }) {
  return (
    <div className={`grid gap-1.5`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(o => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`px-2 py-2 rounded-xl border text-left transition-colors ${
              active ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div className={`text-[13px] font-medium ${active ? 'text-blue-700' : 'text-gray-800'}`}>{o.label}</div>
            {showHint && o.hint && <div className="text-[10.5px] leading-tight text-gray-400 mt-0.5">{o.hint}</div>}
          </button>
        );
      })}
    </div>
  );
}

function Row({ label, value, strong, muted, tone }) {
  const toneCls = tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-red-600' : 'text-gray-900';
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className={`text-[13px] ${muted ? 'text-gray-400' : 'text-gray-600'}`}>{label}</span>
      <span className={`text-[13px] tabular-nums ${strong ? 'font-semibold' : ''} ${muted ? 'text-gray-400' : toneCls}`}>{value}</span>
    </div>
  );
}

function DriversBar({ drivers }) {
  return (
    <div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-gray-100">
        {DRIVER_META.map(d => drivers[d.key] > 0.001 && (
          <div key={d.key} style={{ width: `${drivers[d.key] * 100}%`, background: d.color }} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2">
        {DRIVER_META.map(d => (
          <div key={d.key} className="flex items-center gap-1.5 text-[11.5px] text-gray-500">
            <span className="w-2 h-2 rounded-sm" style={{ background: d.color }} />
            <span>{d.label}</span>
            <span className="ml-auto tabular-nums text-gray-700">{pct(drivers[d.key])}</span>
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
    <div className="bg-white border border-gray-200 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <User size={16} className="text-gray-500" />
        <h3 className="text-sm font-semibold text-gray-900">People only (today)</h3>
      </div>
      <Row label={`Per ${cfg.unit}`} value={money(r.humanPerUnit)} />
      <Row label="Per month" value={money(r.humanOnlyMonth)} strong />
      <Row label="Per result" value={money(r.costPerResultHuman)} />
      <Row label={`${cfg.unit[0].toUpperCase() + cfg.unit.slice(1)}s per month`} value={num(r.units)} muted />
    </div>
  );
}

function ModelCard({ pick, r, cfg }) {
  const role = ROLE_LABELS[pick.role];
  const good = r.savingsMonth >= 0;
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <span className={`inline-block text-[11px] font-medium border px-2 py-0.5 rounded-full mb-1.5 ${role.cls}`}>
            {role.label}
          </span>
          <div className="flex items-center gap-2">
            <Bot size={16} className="text-blue-600 shrink-0" />
            <h3 className="text-sm font-semibold text-gray-900 truncate">{pick.model.name}</h3>
          </div>
          <p className="text-[11.5px] text-gray-400 mt-0.5">
            {pick.model.creator} · quality index {pick.model.quality_score}
            {' · '}${pick.model.price_input_per_1m}/${pick.model.price_output_per_1m} per 1M in/out
          </p>
        </div>
      </div>

      <div className={`rounded-xl px-3.5 py-3 mb-3 ${good ? 'bg-emerald-50' : 'bg-red-50'}`}>
        <div className="flex items-center gap-1.5 text-[12px] font-medium mb-0.5">
          {good
            ? <TrendingDown size={14} className="text-emerald-600" />
            : <TrendingUp size={14} className="text-red-600" />}
          <span className={good ? 'text-emerald-700' : 'text-red-700'}>
            {good ? 'Saves per month' : 'Costs more per month'}
          </span>
        </div>
        <div className={`text-2xl font-bold tabular-nums ${good ? 'text-emerald-700' : 'text-red-700'}`}>
          {money(Math.abs(r.savingsMonth))}
          <span className="text-sm font-medium ml-1.5">({pct(Math.abs(r.savingsPct))})</span>
        </div>
      </div>

      <Row label={`AI cost per ${cfg.unit}`} value={money(r.aiPerUnit)} />
      <Row label={`All-in per ${cfg.unit}`} value={money(r.aiAllInPerUnit)} />
      <Row label="Per result" value={money(r.costPerResultAi)} strong />

      <div className="border-t border-gray-100 my-2" />
      <Row label="Model usage / month" value={money(r.aiModelMonth)} />
      <Row label="People on handoffs & review" value={money(r.humanWithAi)} />
      <Row label="Fixed costs" value={money(r.fixed)} />
      <Row label="Total with AI / month" value={money(r.aiTotalMonth)} strong />

      <div className="border-t border-gray-100 my-2" />
      <Row
        label="Breaks even from"
        value={r.breakevenPerDay == null ? 'never at these inputs' : `${num(Math.ceil(r.breakevenPerDay))} ${cfg.unit}s/day`}
        tone={r.breakevenPerDay == null ? 'bad' : undefined}
      />
      <Row label="Staff time freed" value={`${num(r.hoursSaved)} h/mo ≈ ${r.fteFreed.toFixed(1)} FTE`} />
      {Math.abs(r.extraResults) >= 1 && (
        <Row
          label="Results vs today"
          value={`${r.extraResults > 0 ? '+' : '−'}${num(Math.abs(r.extraResults))} / mo`}
          tone={r.extraResults > 0 ? 'good' : 'bad'}
        />
      )}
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

export default function AgentCostCalculator({ onBack }) {
  const [models, setModels]     = useState([]);
  const [isSample, setIsSample] = useState(false);
  const [loading, setLoading]   = useState(true);

  const [cfg, setCfg] = useState(() => presetToCfg(PRESETS[0]));
  const [modelMode, setModelMode] = useState('auto');      // 'auto' | 'manual'
  const [complexity, setComplexity] = useState('medium');
  const [manualIds, setManualIds] = useState(['', '', '']);

  useEffect(() => {
    let alive = true;
    loadModels().then(({ models: m, isSample: s }) => {
      if (!alive) return;
      setModels(m); setIsSample(s); setLoading(false);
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

  const results = useMemo(() => picks.map(p => ({ pick: p, r: compare(cfg, p.model) })), [picks, cfg]);
  const baseline = useMemo(() => compare(cfg, { price_input_per_1m: 0, price_output_per_1m: 0 }), [cfg]);
  const unitCap = cfg.unit[0].toUpperCase() + cfg.unit.slice(1);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <div className="max-w-[480px] lg:max-w-6xl mx-auto px-4 lg:px-8 pt-6 lg:pt-12 pb-16">

        {/* Header */}
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-5">
          <ArrowLeft size={15} /> Back to model finder
        </button>
        <h1 className="text-[26px] lg:text-[34px] font-bold text-gray-900 tracking-[-0.02em] leading-tight">
          AI agent vs human: what does the work really cost?
        </h1>
        <p className="text-sm text-gray-500 mt-2 mb-6 max-w-2xl leading-relaxed">
          Describe the work in plain terms. The calculator estimates tokens, applies live model prices
          and compares the top three models against doing it with people — including the people time
          an AI setup still needs for handoffs and review.
        </p>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8 lg:items-start">

          {/* ── INPUTS ── */}
          <div>
            <Section step={1} title="The work">
              <Field label="Type of work" hint="sets sensible defaults you can change">
                <select
                  value={cfg.presetId}
                  onChange={e => setCfg(c => presetToCfg(PRESETS.find(p => p.id === e.target.value), c))}
                  className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-400"
                >
                  {PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </Field>

              <Field label="Shape of the work">
                <Segmented
                  value={cfg.shape}
                  onChange={set('shape')}
                  options={[
                    { id: 'dialog', label: 'Conversation', hint: 'several back-and-forth messages' },
                    { id: 'single', label: 'One-off task', hint: 'one input → one output' },
                  ]}
                />
              </Field>

              <Field label="Language" hint="non-English text uses more tokens">
                <select
                  value={cfg.language}
                  onChange={e => set('language')(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-400"
                >
                  {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </Field>

              <Field label="Models">
                <Segmented
                  value={modelMode}
                  onChange={setModelMode}
                  options={[
                    { id: 'auto',   label: 'Top 3 by complexity', hint: 'the calculator picks' },
                    { id: 'manual', label: 'Pick models myself',  hint: 'up to three' },
                  ]}
                />
              </Field>

              {modelMode === 'auto' ? (
                <Field label="How hard is the task?" hint="sets the minimum quality bar">
                  <Segmented options={COMPLEXITY} value={complexity} onChange={setComplexity} />
                </Field>
              ) : (
                <div className="space-y-2">
                  {manualIds.map((id, i) => (
                    <select
                      key={i}
                      value={id}
                      onChange={e => setManualIds(ids => ids.map((x, j) => (j === i ? e.target.value : x)))}
                      className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-400"
                    >
                      <option value="">{`Model ${i + 1} — choose…`}</option>
                      {choosable.map(m => (
                        <option key={m.id} value={m.id}>{m.creator} · {m.name}</option>
                      ))}
                    </select>
                  ))}
                </div>
              )}
            </Section>

            <Section step={2} title="Volume and size">
              <div className="grid grid-cols-2 gap-3">
                <Field label={`${unitCap}s per day`}>
                  <NumberInput value={cfg.perDay} onChange={set('perDay')} />
                </Field>
                <Field label="Days per month" hint="30 = every day">
                  <NumberInput value={cfg.days} onChange={set('days')} max={31} />
                </Field>
              </div>

              {cfg.shape === 'dialog' ? (
                <>
                  <Field label="Customer messages per conversation" hint="the agent answers each one">
                    <NumberInput value={cfg.turns} onChange={set('turns')} min={1} max={60} />
                  </Field>
                  <Field label="Typical message length">
                    <Segmented options={MESSAGE_LENGTHS} value={cfg.messageLength} onChange={set('messageLength')} />
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Size of each input">
                    <Segmented options={INPUT_SIZES} value={cfg.inputSize} onChange={set('inputSize')} />
                  </Field>
                  <Field label="Size of each output">
                    <Segmented options={OUTPUT_SIZES} value={cfg.outputSize} onChange={set('outputSize')} />
                  </Field>
                </>
              )}

              <Field label="Instructions for the agent" hint="rules, tone, steps">
                <Segmented options={INSTRUCTION_SIZES} value={cfg.instructions} onChange={set('instructions')} />
              </Field>
              <Field label="Reference info per answer" hint="price list, policies, documents">
                <Segmented options={REFERENCE_SIZES} value={cfg.reference} onChange={set('reference')} />
              </Field>
            </Section>

            <Section step={3} title="The person doing it today">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Cost per hour" hint="with taxes">
                  <NumberInput value={cfg.hourly} onChange={set('hourly')} suffix="$/h" step={0.5} />
                </Field>
                <Field label={`Minutes per ${cfg.unit}`}>
                  <NumberInput value={cfg.humanMinutes} onChange={set('humanMinutes')} suffix="min" step={0.5} />
                </Field>
              </div>
              <Field label="Results today" hint={`share of ${cfg.unit}s that end in a result`}>
                <NumberInput value={cfg.humanOutcome} onChange={set('humanOutcome')} suffix="%" max={100} />
              </Field>
            </Section>

            <Section step={4} title="Reality check">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Results with AI" hint="booking, closed ticket…">
                  <NumberInput value={cfg.outcome} onChange={set('outcome')} suffix="%" max={100} />
                </Field>
                <Field label="Handed to a person">
                  <NumberInput value={cfg.handoff} onChange={set('handoff')} suffix="%" max={100} />
                </Field>
                <Field label="Checked by a person">
                  <NumberInput value={cfg.review} onChange={set('review')} suffix="%" max={100} />
                </Field>
                <Field label="Minutes per check">
                  <NumberInput value={cfg.reviewMinutes} onChange={set('reviewMinutes')} suffix="min" step={0.5} />
                </Field>
                <Field label="Retry buffer" hint="failed calls, long tails">
                  <NumberInput value={cfg.retry} onChange={set('retry')} suffix="%" max={300} />
                </Field>
                <Field label="Fixed costs" hint="platform, support">
                  <NumberInput value={cfg.fixed} onChange={set('fixed')} suffix="$/mo" step={10} />
                </Field>
              </div>
            </Section>
          </div>

          {/* ── RESULTS ── */}
          <div className="lg:sticky lg:top-6 space-y-4">
            {isSample && !loading && (
              <div className="flex gap-2 text-[12px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                <Info size={14} className="shrink-0 mt-0.5" />
                Live prices are unavailable, showing a small sample list of models.
              </div>
            )}

            <HumanCard r={baseline} cfg={cfg} />

            {loading ? (
              <div className="flex items-center justify-center gap-2 text-sm text-gray-500 bg-white border border-gray-200 rounded-2xl p-8">
                <Loader2 size={16} className="animate-spin" /> Loading model prices…
              </div>
            ) : results.length === 0 ? (
              <div className="text-sm text-gray-500 bg-white border border-gray-200 rounded-2xl p-6">
                {modelMode === 'manual' ? 'Choose at least one model.' : 'No priced models clear this quality bar.'}
              </div>
            ) : (
              results.map(({ pick, r }) => <ModelCard key={pick.model.id + pick.role} pick={pick} r={r} cfg={cfg} />)
            )}

            {results[0] && (
              <div className="bg-white border border-gray-200 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Where the AI cost goes</h3>
                <p className="text-[12px] text-gray-400 mb-3">
                  ~{num(results[0].r.tokens.input)} input and ~{num(results[0].r.tokens.output)} output tokens
                  per {cfg.unit} ({results[0].pick.model.name})
                </p>
                <DriversBar drivers={results[0].r.drivers} />
                <p className="text-[12px] text-gray-500 mt-3 leading-relaxed">
                  {driverAdvice(results[0].r.drivers, cfg.shape)}
                </p>
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Not in the money, but real</h3>
              <div className="space-y-2 text-[12.5px] text-gray-600">
                <div className="flex gap-2"><Clock size={14} className="text-gray-400 mt-0.5 shrink-0" />Answer time drops from hours to seconds.</div>
                <div className="flex gap-2"><Moon size={14} className="text-gray-400 mt-0.5 shrink-0" />Works nights, weekends and peaks without extra hires.</div>
              </div>
              <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
                Estimates only. Token counts are approximate (1 page ≈ 700 English tokens);
                prices come from Artificial Analysis. Validate on real test conversations before quoting a client.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
