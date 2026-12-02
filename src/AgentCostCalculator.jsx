import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2, User, Bot, TrendingDown, TrendingUp, Info, Clock, Moon, ChevronDown, ArrowRight, ArrowDown, Plus, Minus,
  Link2, Check, Mail, Printer,
} from 'lucide-react';
import { loadModels } from './modelData.js';
import {
  PRESETS, LANGUAGES, INSTRUCTION_SIZES, REFERENCE_SIZES, MESSAGE_LENGTHS,
  INPUT_SIZES, OUTPUT_SIZES, COMPLEXITY,
  compare, pickBestModel, selectableModels, qualityTier, priceTier, displayName,
  heads, personHoursMonth, PAYBACK_GOOD, PAYBACK_MAX,
} from './costModel.js';
import { STRINGS, UI_LANGS, translateOptions, initialLang, saveLang } from './i18n.js';

/* ─────────────────────────────────────────────────────────────
   CURRENCY
   The model works in USD (AI prices are in USD). Money inputs and
   outputs are shown in the chosen currency at the user's rate.
───────────────────────────────────────────────────────────── */
const CURRENCIES = [
  { id: 'USD', sym: '$', rate: 1 },
  { id: 'EUR', sym: '€', rate: 0.86 },
  { id: 'UAH', sym: '₴', rate: 41.5 },
];
const curById = id => CURRENCIES.find(c => c.id === id) || CURRENCIES[0];
const symFirst = cur => cur.id === 'USD';

/* ─────────────────────────────────────────────────────────────
   FORMATTING (locale- and currency-aware)
───────────────────────────────────────────────────────────── */
function makeFormat(locale, cur) {
  const fixed = (a, d) => a.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const wrap = (sign, s) => (symFirst(cur) ? `${sign}${cur.sym}${s}` : `${sign}${s} ${cur.sym}`);
  const money = usd => {
    if (usd == null || !isFinite(usd)) return '—';
    const v = usd * cur.rate;
    const sign = v < 0 ? '−' : '';
    const a = Math.abs(v);
    if (a === 0)  return wrap('', '0');
    if (a < 0.01) return wrap(sign, fixed(a, 4));
    if (a < 1)    return wrap(sign, fixed(a, 3));
    if (a < 100)  return wrap(sign, fixed(a, 2));
    return wrap(sign, fixed(Math.round(a), 0));
  };
  const num = v => fixed(Math.round(v), 0);
  const pct = v => `${Math.round(v * 100)}%`;
  const date = (iso, withDay) => {
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(locale, withDay
      ? { day: 'numeric', month: 'long', year: 'numeric' }
      : { month: 'long', year: 'numeric' });
  };
  const months = v => (v < 1 ? '< 1' : v < 10 ? fixed(Math.round(v * 10) / 10, v % 1 ? 1 : 0) : fixed(Math.round(v), 0));
  return { money, num, pct, date, months };
}

/* Palette: warm off-white, near-black ink, muted brown-grey, two soft accents */
const C = {
  ink:    '#0b0d10',
  orange: '#eba96e',
  blue:   '#8fc3d8',
};

const COST_COLORS = {
  model:  C.ink,
  people: C.orange,
  fixed:  '#b8b0a3',
};

/* Where the money with AI goes: model bill, staff time, fixed costs */
function costParts(r) {
  return { model: r.aiModelMonth, people: r.humanWithAi, fixed: r.fixed };
}

function costAdvice(t, r, shape) {
  const parts = costParts(r);
  const top = Object.entries(parts).sort((a, b) => b[1] - a[1])[0][0];
  if (top !== 'model') return t.costAdvice[top];
  const tokenTop = Object.entries(r.drivers).sort((a, b) => b[1] - a[1])[0][0];
  return [t.costAdvice.model, shape === 'dialog' ? t.adviceDialog : '', t.advice[tokenTop]].filter(Boolean).join(' ');
}

/* Share link: the whole input state in ?s= */
function encodeState(state) {
  try { return btoa(JSON.stringify(state)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  catch { return ''; }
}
function decodeState() {
  try {
    const raw = new URLSearchParams(window.location.search).get('s');
    if (!raw) return null;
    return JSON.parse(atob(raw.replace(/-/g, '+').replace(/_/g, '/')));
  } catch { return null; }
}
const SHARED = typeof window !== 'undefined' ? decodeState() : null;

function loadPref(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(`getbestai.${key}`)); return v ?? fallback; } catch { return fallback; }
}
function savePref(key, value) {
  try { localStorage.setItem(`getbestai.${key}`, JSON.stringify(value)); } catch { /* ignore */ }
}

// Where "Discuss implementation" leads. Empty hides the button.
const CONTACT_EMAIL = 'stas@hrytsko.com';

/* The answer: a headline, three or four key numbers, the rest goes to the details */
function buildVerdict(results, cfg, t, f, unit, models) {
  if (!results.length) return null;
  const best = [...results].sort((a, b) => b.r.savingsMonth - a.r.savingsMonth)[0];
  const { r } = best;
  const name = best.pick.model.name;
  const { money, num, pct, months } = f;

  const qt = qualityTier(best.pick.model, models);
  const pt = priceTier(best.pick.model, models);
  const modelTile = {
    label: t.sModel,
    value: displayName(name),
    sub: [qt && t.tiers[qt], pt && t.priceTiers[pt]].filter(Boolean).join(' · '),
    small: true,
  };
  const dayToday = heads(r.peopleDayToday);
  const dayAi = heads(r.peopleDayAi);
  const peopleTile = {
    label: t.sPeopleMonth,
    value: `${r.headsToday} → ${r.headsAi}`,
    sub: t.sPeopleMonthSub,
  };
  const peopleDayTile = (dayToday !== r.headsToday || dayAi !== r.headsAi)
    ? { label: t.sPeopleDay, value: `${dayToday} → ${dayAi}`, sub: t.sPeopleSub }
    : null;
  const paybackTile = r.paybackMonths != null && r.setup > 0 ? {
    label: t.sPayback,
    value: `${months(r.paybackMonths)} ${t.sMonths}`,
    sub: r.paybackMonths <= PAYBACK_GOOD ? t.paybackGood : r.paybackMonths <= PAYBACK_MAX ? t.paybackOk : t.paybackBad,
    tone: r.paybackMonths <= PAYBACK_GOOD ? 'good' : r.paybackMonths <= PAYBACK_MAX ? 'warn' : 'bad',
  } : null;
  const cheaperTile = { label: t.sCheaper, value: pct(r.savingsPct), sub: t.sCheaperSub };
  const yearTile = r.setup > 0 ? { label: t.sYear, value: money(r.yearNet), sub: t.sYearSub } : null;
  const breakevenTile = r.breakevenPerDay != null
    ? { label: t.sPaysOff, value: num(r.breakevenPerDay), sub: t.sPaysOffSub(unit.many, num(cfg.perDay)) }
    : null;
  const slackTile = r.slackHours >= 1
    ? { label: t.sSlack, value: `${num(r.slackHours)} ${t.sHours}`, sub: t.sSlackSub(money(r.slackValue)) }
    : null;
  const recoveredTile = r.recoveredRevenue >= 1
    ? { label: t.sRecovered, value: `+${money(r.recoveredRevenue)}`, sub: t.sRecoveredSub, tone: 'good' }
    : null;

  const tooSlow = r.paybackMonths != null && r.setup > 0 && r.paybackMonths > PAYBACK_MAX;

  if (r.savingsMonth > 0 && !tooSlow) {
    const main = [paybackTile || cheaperTile, peopleTile, yearTile || slackTile, recoveredTile].filter(Boolean);
    const details = [modelTile, paybackTile ? cheaperTile : null, breakevenTile, peopleDayTile,
      yearTile ? slackTile : null].filter(Boolean);
    return { good: true, best, title: t.vSavesTitle(money(r.savingsMonth)), main, details, lines: [] };
  }

  let reason, title = t.vNotTitle;
  if (tooSlow) {
    title = t.vSlowTitle(months(r.paybackMonths));
    reason = t.vReasonSlow(PAYBACK_GOOD);
  } else if (r.aiPerUnit >= r.humanTimePerUnit) {
    reason = t.vReasonAi(displayName(name), money(r.aiPerUnit), money(r.humanTimePerUnit), unit.one);
  } else if (r.headsAi >= r.headsToday) {
    reason = t.vReasonHeads(r.headsToday);
  } else {
    reason = t.vReasonVolume(money(r.fixed), r.breakevenPerDay != null ? num(r.breakevenPerDay) : '—', unit.many, num(cfg.perDay));
  }
  return {
    good: false, best, title,
    main: [
      tooSlow ? paybackTile : { label: t.sCostsMore, value: money(-r.savingsMonth), sub: t.perMoShort },
      peopleTile,
      recoveredTile,
    ].filter(Boolean),
    details: [modelTile, breakevenTile, peopleDayTile, slackTile].filter(Boolean),
    lines: [reason, recoveredTile ? t.vRecoveredLine(money(r.recoveredRevenue)) : null].filter(Boolean),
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

function Section({ step, stepLabel, title, children }) {
  return (
    <section className="border-t border-[#0b0d10] pt-5 pb-10">
      <Eyebrow className="mb-2">{String(step).padStart(2, '0')} · {stepLabel}</Eyebrow>
      <h2 className="text-[26px] lg:text-[30px] leading-[1.1] tracking-[-0.02em] text-[#0b0d10] mb-6">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-2 min-h-[20px]">
        <label className="text-[14px] text-[#0b0d10]">{label}</label>
        {hint && <span className="text-[12px] text-[#8f887d] text-right">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const inputBox = 'border border-[#dcd8d1] bg-white focus-within:border-[#0b0d10] transition-colors';

function Select({ value, onChange, children, compact }) {
  return (
    <div className={`relative ${inputBox}`}>
      <select
        value={value}
        onChange={onChange}
        className={`w-full appearance-none bg-transparent ${compact ? 'px-3 py-2 pr-8 text-[13px]' : 'px-4 py-3 pr-10 text-[15px]'} text-[#0b0d10] outline-none rounded-none`}
      >
        {children}
      </select>
      <ChevronDown size={compact ? 14 : 16} strokeWidth={1.5} className={`absolute ${compact ? 'right-2.5' : 'right-3.5'} top-1/2 -translate-y-1/2 pointer-events-none text-[#0b0d10]`} />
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

/* A money field: the value is kept in USD, shown and typed in the chosen currency */
function MoneyInput({ usd, onChange, cur, suffix, step = 1, factor = 1 }) {
  const shown = Math.round((usd || 0) * factor * cur.rate * 100) / 100;
  return (
    <NumberInput
      value={shown}
      onChange={v => onChange(v / cur.rate / factor)}
      suffix={suffix ?? cur.sym}
      step={step}
    />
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

/* Small text toggle in a field's hint slot */
function MiniToggle({ options, value, onChange }) {
  return (
    <span className="flex gap-1 text-[12px]">
      {options.map(o => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)}
          className={`px-1.5 py-0.5 border transition-colors ${o.id === value
            ? 'border-[#0b0d10] bg-[#0b0d10] text-white'
            : 'border-[#dcd8d1] text-[#5f584e] hover:border-[#0b0d10]'}`}>
          {o.label}
        </button>
      ))}
    </span>
  );
}

function PresetInfo({ items, title }) {
  if (!items?.length) return null;
  return (
    <div className="mt-2 bg-[#f2f0ec] px-4 py-3">
      <p className="text-[12px] uppercase tracking-[0.14em] text-[#5f584e] mb-1.5">{title}</p>
      <ul className="space-y-1">
        {items.map(x => (
          <li key={x} className="flex gap-2 text-[14px] leading-snug text-[#0b0d10]">
            <span className="text-[#8f887d]">—</span><span>{x}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({ label, value, strong, muted, tone }) {
  const toneCls = tone === 'bad' ? 'text-[#b4542a]' : 'text-[#0b0d10]';
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className={`text-[14px] ${muted ? 'text-[#8f887d]' : 'text-[#5f584e]'}`}>{label}</span>
      <span className={`text-[14px] tabular-nums text-right ${strong ? 'font-semibold' : ''} ${muted ? 'text-[#8f887d]' : toneCls}`}>{value}</span>
    </div>
  );
}

function Divider() {
  return <div className="border-t border-[#dcd8d1] my-2" />;
}

function CostBar({ r, t, f }) {
  const parts = costParts(r);
  const total = Object.values(parts).reduce((x, y) => x + y, 0) || 1;
  const keys = Object.keys(COST_COLORS);
  return (
    <div>
      <div className="flex h-3 overflow-hidden bg-white">
        {keys.map(k => parts[k] / total > 0.001 && (
          <div key={k} style={{ width: `${(parts[k] / total) * 100}%`, background: COST_COLORS[k] }} />
        ))}
      </div>
      <div className="space-y-1.5 mt-3">
        {keys.map(k => (
          <div key={k} className="flex items-center gap-2 text-[14px] text-[#5f584e]">
            <span className="w-2.5 h-2.5 shrink-0" style={{ background: COST_COLORS[k] }} />
            <span>{t.costParts[k]}</span>
            <span className="ml-auto tabular-nums text-[#0b0d10]">{f.money(parts[k])}</span>
            <span className="w-10 text-right tabular-nums text-[#8f887d]">{f.pct(parts[k] / total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function NextStep({ t, link, verdict }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setManual(true); }
  };
  const mailto = CONTACT_EMAIL
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.mailSubject)}&body=${encodeURIComponent(t.mailBody(verdict?.title || '', link))}`
    : '';
  const btn = 'flex items-center justify-between gap-3 text-[15px] px-5 py-3.5 transition-colors';
  return (
    <div className="border border-[#0b0d10] p-6 print:hidden">
      <Eyebrow className="mb-3">{t.nextTitle}</Eyebrow>
      <div className="grid sm:grid-cols-3 gap-3">
        {mailto && (
          <a href={mailto} className={`${btn} bg-[#0b0d10] text-white hover:bg-black`}>
            {t.ctaDiscuss} <Mail size={17} strokeWidth={1.5} className="shrink-0" />
          </a>
        )}
        <button type="button" onClick={() => window.print()} className={`${btn} bg-[#f2f0ec] text-[#0b0d10] hover:bg-[#e8e5df] text-left`}>
          {t.ctaPdf} <Printer size={17} strokeWidth={1.5} className="shrink-0" />
        </button>
        <button type="button" onClick={copy} className={`${btn} bg-[#f2f0ec] text-[#0b0d10] hover:bg-[#e8e5df] text-left`}>
          {copied ? t.ctaCopied : t.ctaShare}
          {copied ? <Check size={17} strokeWidth={1.5} className="shrink-0" /> : <Link2 size={17} strokeWidth={1.5} className="shrink-0" />}
        </button>
      </div>
      <p className="text-[13px] text-[#8f887d] mt-3">{t.shareHint}</p>
      {manual && (
        <input readOnly value={link} onFocus={e => e.target.select()}
          className="mt-3 w-full border border-[#dcd8d1] px-3 py-2 text-[13px] text-[#0b0d10] outline-none" />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   RESULT BLOCKS
───────────────────────────────────────────────────────────── */
const TONE = { good: '#2f7d4f', warn: '#c28a1e', bad: '#b4542a' };

function Stat({ label, value, sub, small, tone, big }) {
  return (
    <div className="bg-white/45 px-4 py-3 min-w-0">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[#0b0d10]/70">{label}</p>
      <p className={`${small ? 'text-[18px] leading-snug' : big ? 'text-[32px] leading-none tracking-[-0.02em]' : 'text-[26px] leading-none tracking-[-0.02em]'} tabular-nums text-[#0b0d10] mt-1.5 break-words`}>{value}</p>
      {sub && (
        <p className="text-[12px] text-[#0b0d10]/70 mt-1 flex items-center gap-1.5">
          {tone && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: TONE[tone] }} />}
          {sub}
        </p>
      )}
    </div>
  );
}

function Verdict({ verdict, t, onDetails }) {
  return (
    <div className="p-6 lg:p-7" style={{ background: verdict.good ? C.blue : C.orange }}>
      <div className="flex items-center gap-2 mb-3">
        {verdict.good ? <TrendingDown size={16} strokeWidth={1.5} /> : <TrendingUp size={16} strokeWidth={1.5} />}
        <Eyebrow className="!text-[#0b0d10]">{verdict.good ? t.worth : t.notWorth}</Eyebrow>
      </div>
      <h3 className="text-[30px] lg:text-[36px] leading-[1.05] tracking-[-0.03em] text-[#0b0d10]">{verdict.title}</h3>
      <div className={`grid gap-2 mt-5 ${verdict.main.length === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
        {verdict.main.map((s, i) => (
          <div key={i} className={verdict.main.length === 3 && i === 2 ? 'col-span-2 sm:col-span-1 grid' : 'grid'}>
            <Stat big {...s} />
          </div>
        ))}
      </div>
      {verdict.lines.map((l, i) => (
        <p key={i} className="text-[14px] leading-relaxed text-[#0b0d10] mt-4">{l}</p>
      ))}
      <button type="button" onClick={onDetails}
        className="mt-5 inline-flex items-center gap-2 text-[14px] text-[#0b0d10] border-b border-[#0b0d10] pb-0.5 print:hidden">
        {t.toDetails} <ArrowDown size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
}

/* The few numbers that move the answer most, next to the other inputs */
function KeyAssumptions({ cfg, set, r, t, cur, sfxMonth }) {
  const limit = r?.handoffLimit;
  return (
    <div className="border border-[#0b0d10] p-5">
      <Eyebrow className="mb-1">{t.assumeTitle}</Eyebrow>
      <p className="text-[13px] text-[#8f887d] mb-4">{t.assumeHint}</p>
      <div className="grid grid-cols-3 gap-2">
        <Field label={t.handoff}>
          <NumberInput value={cfg.handoff} onChange={set('handoff')} suffix="%" max={100} />
        </Field>
        <Field label={t.checked}>
          <NumberInput value={cfg.review} onChange={set('review')} suffix="%" max={100} />
        </Field>
        <Field label={t.fixedShort}>
          <MoneyInput usd={cfg.fixed} onChange={set('fixed')} cur={cur} suffix={sfxMonth} step={10} />
        </Field>
      </div>
      {r && (
        <p className="text-[14px] text-[#0b0d10] mt-4 flex gap-2">
          <span className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: TONE.warn }} />
          {limit == null ? t.limitNone : limit >= 100 ? t.limitAll : t.limitLine(limit)}
        </p>
      )}
    </div>
  );
}

/* Missed requests (logic from the SpaceLife calculator): lost today and won back by the agent */
function MissedCard({ r, t, f }) {
  if (!(r.missedPerDay > 0)) return null;
  const hasValue = r.lostRevenue > 0 || r.recoveredRevenue > 0;
  return (
    <div className="border border-[#dcd8d1] p-6">
      <Eyebrow className="mb-1">{t.missedTitle}</Eyebrow>
      <p className="text-[13px] text-[#8f887d] mb-3">{t.missedLead}</p>
      <Row label={t.missedPerDay} value={f.num(r.missedPerDay)} />
      <Row label={t.lostResultsDay} value={f.num(r.lostResults)} muted />
      {hasValue && <Row label={t.lostRevenue} value={f.money(r.lostRevenue)} tone="bad" />}
      <Divider />
      <Row label={t.recoveredResults} value={f.num(r.recoveredResults)} />
      {hasValue
        ? <Row label={t.recoveredRevenue} value={`+${f.money(r.recoveredRevenue)}`} strong />
        : <p className="text-[13px] text-[#5f584e] mt-2">{t.missedNoValue}</p>}
      {hasValue && <p className="text-[12.5px] text-[#8f887d] mt-3 leading-relaxed">{t.missedNote}</p>}
    </div>
  );
}

function PricesNote({ source, savedAt, t, f }) {
  if (source === 'live') return null;
  const d = source === 'cache' ? f.date(savedAt, true) : f.date(savedAt);
  // Ukrainian dates end in "р.", so the sentence's own period would double it
  const text = (source === 'cache' ? t.pricesCache(d) : t.pricesSnapshot(d)).replace(/\.\./g, '.');
  return (
    <div className="flex gap-2.5 text-[13px] text-[#5f584e] bg-[#f2f0ec] px-4 py-3">
      <Info size={15} strokeWidth={1.5} className="shrink-0 mt-0.5" />
      {text}
    </div>
  );
}

function HumanCard({ r, t, f, unit }) {
  return (
    <div className="bg-[#f2f0ec] p-6">
      <div className="flex items-center gap-2 mb-1">
        <User size={16} strokeWidth={1.5} className="text-[#0b0d10]" />
        <Eyebrow>{t.peopleToday}</Eyebrow>
      </div>
      <div className="text-[40px] leading-none tracking-[-0.03em] tabular-nums text-[#0b0d10] mt-3 mb-1">
        {f.money(r.humanOnlyMonth)}
        <span className="text-[16px] tracking-normal text-[#5f584e] ml-2">{t.perMonth}</span>
      </div>
      <Divider />
      <Row label={t.perUnit(unit.one)} value={f.money(r.humanPerUnit)} />
      <Row label={t.perResult} value={f.money(r.costPerResultHuman)} />
      <Row label={t.staffNeeded} value={t.staffVal(r.staffToday)} />
      <Row label={t.unitsPerMonth(unit.many)} value={f.num(r.units)} muted />
    </div>
  );
}

function ModelCard({ pick, r, t, f, unit, tier, recommended }) {
  const good = r.savingsMonth >= 0;
  return (
    <div className={`bg-[#f2f0ec] ${recommended ? 'outline outline-1 outline-[#0b0d10]' : ''}`}>
      <div className="p-6 pb-5">
        <div className="flex items-center gap-2 mb-3">
          <Bot size={16} strokeWidth={1.5} className="text-[#0b0d10] shrink-0" />
          <Eyebrow>{t.roles[pick.role]}</Eyebrow>
          {recommended && (
            <span className="ml-auto text-[11px] uppercase tracking-[0.14em] bg-[#0b0d10] text-white px-2 py-1 shrink-0">{t.recommended}</span>
          )}
        </div>
        <h3 className="text-[24px] leading-tight tracking-[-0.02em] text-[#0b0d10]" title={pick.model.name}>{displayName(pick.model.name)}</h3>
        <p className="text-[13px] text-[#5f584e] mt-1">
          {pick.model.creator}{tier ? ` · ${t.tiers[tier]}` : ''}
        </p>
      </div>

      <div className="px-6 py-5" style={{ background: good ? C.blue : C.orange }}>
        <div className="flex items-center gap-1.5 text-[13px] text-[#0b0d10] mb-1">
          {good ? <TrendingDown size={15} strokeWidth={1.5} /> : <TrendingUp size={15} strokeWidth={1.5} />}
          <span>{good ? t.saves : t.costsMore}</span>
        </div>
        <div className="text-[40px] leading-none tracking-[-0.03em] tabular-nums text-[#0b0d10]">
          {f.money(Math.abs(r.savingsMonth))}
          <span className="text-[16px] tracking-normal ml-2">{f.pct(Math.abs(r.savingsPct))}</span>
        </div>
      </div>

      <div className="p-6 pt-4">
        <Row label={t.aiBillPer(unit.one)} value={f.money(r.aiPerUnit)} />
        <Row label={t.perUnitStaff(unit.one)} value={f.money(r.aiAllInPerUnit)} />
        <Row label={t.perResult} value={f.money(r.costPerResultAi)} strong />

        <Divider />
        <Row label={t.aiBillMonth} value={f.money(r.aiModelMonth)} />
        <Row label={t.staffTime(r.headsAi)} value={f.money(r.humanWithAi)} />
        <Row label={t.fixed} value={f.money(r.fixed)} />
        <Row label={t.totalAi} value={f.money(r.aiTotalMonth)} strong />

        {Math.abs(r.extraResults) >= 1 && (
          <>
            <Divider />
            <Row
              label={t.resultsVsToday}
              value={`${r.extraResults > 0 ? '+' : '−'}${f.num(Math.abs(r.extraResults))} ${t.perMoShort}`}
              tone={r.extraResults > 0 ? undefined : 'bad'}
            />
          </>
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

function LangSwitch({ lang, onChange }) {
  return (
    <div className="flex border border-[#0b0d10]" role="group" aria-label="Language">
      {UI_LANGS.map(l => (
        <button
          key={l.id}
          type="button"
          onClick={() => onChange(l.id)}
          aria-pressed={lang === l.id}
          className={`px-3 py-2 text-[13px] tracking-[0.06em] transition-colors ${
            lang === l.id ? 'bg-[#0b0d10] text-white' : 'bg-white text-[#0b0d10] hover:bg-[#f2f0ec]'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

function initialCurrency() {
  const s = SHARED?.cur;
  const saved = s && s.id ? s : loadPref('cur', null);
  const base = curById(saved?.id);
  const rate = Number(saved?.rate) > 0 && base.id !== 'USD' ? Number(saved.rate) : base.rate;
  return { ...base, rate };
}

export default function AgentCostCalculator() {
  const [lang, setLang] = useState(initialLang);
  const t = STRINGS[lang];
  const locale = UI_LANGS.find(l => l.id === lang).locale;

  const [cur, setCur] = useState(initialCurrency);
  const [payMode, setPayMode] = useState(() => SHARED?.payMode || loadPref('payMode', 'month'));
  useEffect(() => { savePref('cur', { id: cur.id, rate: cur.rate }); }, [cur]);
  useEffect(() => { savePref('payMode', payMode); }, [payMode]);

  const f = useMemo(() => makeFormat(locale, cur), [locale, cur]);
  const sfx = s => s.replace('$', cur.sym);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
    saveLang(lang);
  }, [lang, t]);

  const [models, setModels]   = useState([]);
  const [prices, setPrices]   = useState({ source: 'live', savedAt: null });
  const [loading, setLoading] = useState(true);
  const [refine, setRefine]   = useState(false);

  const [cfg, setCfg] = useState(() => (SHARED?.cfg ? { ...presetToCfg(PRESETS[0]), ...SHARED.cfg } : presetToCfg(PRESETS[0])));
  const [modelMode, setModelMode] = useState(SHARED?.mode === 'manual' ? 'manual' : 'auto');
  const [manualIds, setManualIds] = useState(
    Array.isArray(SHARED?.manualIds) ? [0, 1, 2].map(i => SHARED.manualIds[i] || '') : ['', '', '']);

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
  const unit = t.units[cfg.unit] || { one: cfg.unit, many: `${cfg.unit}s` };
  const personHours = personHoursMonth(cfg.days) || 1;

  const opts = useMemo(() => ({
    presets:      translateOptions(t, 'presets', PRESETS),
    languages:    translateOptions(t, 'languages', LANGUAGES),
    instructions: translateOptions(t, 'instructions', INSTRUCTION_SIZES),
    reference:    translateOptions(t, 'reference', REFERENCE_SIZES),
    messages:     translateOptions(t, 'messages', MESSAGE_LENGTHS),
    inputs:       translateOptions(t, 'inputs', INPUT_SIZES),
    outputs:      translateOptions(t, 'outputs', OUTPUT_SIZES),
    complexity:   translateOptions(t, 'complexity', COMPLEXITY),
  }), [t]);

  const picks = useMemo(() => {
    if (modelMode === 'auto') return pickBestModel(models, cfg, cfg.complexity);
    return manualIds
      .map(id => choosable.find(m => m.id === id))
      .filter(Boolean)
      .map(model => ({ role: 'manual', model }));
  }, [modelMode, models, cfg, manualIds, choosable]);

  const results  = useMemo(() => picks.map(p => ({ pick: p, r: compare(cfg, p.model) })), [picks, cfg]);
  const baseline = useMemo(() => compare(cfg, { price_input_per_1m: 0, price_output_per_1m: 0 }), [cfg]);
  const verdict  = useMemo(() => buildVerdict(results, cfg, t, f, unit, models), [results, cfg, t, f, unit, models]);
  const shareLink = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const state = { cfg, mode: modelMode, cur: { id: cur.id, rate: cur.rate }, payMode,
      ...(modelMode === 'manual' ? { manualIds } : {}) };
    return `${window.location.origin}${window.location.pathname}?s=${encodeState(state)}&lang=${lang}`;
  }, [cfg, modelMode, manualIds, lang, cur, payMode]);
  const focus    = verdict?.best ?? results[0];
  const missedR  = verdict?.best?.r ?? baseline;

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="min-h-screen bg-white text-[#0b0d10] font-sans">

      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#dcd8d1] print:hidden">
        <div className="max-w-6xl mx-auto px-5 lg:px-10 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 bg-[#0b0d10]" />
            <span className="text-[20px] tracking-[-0.01em]">GetBestAI</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => scrollTo('results')}
              className="lg:hidden inline-flex items-center gap-1.5 text-[13px] border border-[#0b0d10] px-3 py-2 hover:bg-[#0b0d10] hover:text-white transition-colors"
            >
              {t.ctaAnswerShort} <ArrowDown size={14} strokeWidth={1.5} />
            </button>
            <div className="w-[92px]" title={t.currency}>
              <Select compact value={cur.id} onChange={e => setCur(curById(e.target.value))}>
                {CURRENCIES.map(c => <option key={c.id} value={c.id}>{c.sym} {c.id}</option>)}
              </Select>
            </div>
            <LangSwitch lang={lang} onChange={setLang} />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 lg:px-10">

        {/* Hero: one line, the calculator starts right below */}
        <section className="pt-8 lg:pt-12 pb-8 lg:pb-10">
          <Eyebrow className="mb-3">{t.heroEyebrow}</Eyebrow>
          <h1 className="text-[30px] sm:text-[38px] lg:text-[46px] leading-[1.05] tracking-[-0.03em] max-w-4xl">
            {t.heroTitle}
          </h1>
          <p className="text-[16px] lg:text-[17px] leading-relaxed text-[#5f584e] mt-3 max-w-2xl">{t.heroLead}</p>
        </section>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:items-start print:block">

          {/* ── INPUTS ── */}
          <div id="inputs" className="scroll-mt-20">
            <Section step={1} stepLabel={t.step} title={t.s1}>
              <Field label={t.typeOfWork} hint={t.typeOfWorkHint}>
                <Select
                  value={cfg.presetId}
                  onChange={e => setCfg(c => presetToCfg(PRESETS.find(p => p.id === e.target.value), c))}
                >
                  {opts.presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                </Select>
                <PresetInfo items={t.presetInfo[cfg.presetId]} title={t.includesTitle} />
              </Field>
              <Field label={t.hard} hint={t.hardHint}>
                <Segmented options={opts.complexity} value={cfg.complexity} onChange={set('complexity')} />
              </Field>
              <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                <Field label={t.perDay(unit.many)}>
                  <NumberInput value={cfg.perDay} onChange={set('perDay')} />
                </Field>
                <Field label={t.minutesPer(unit.one)} hint={t.minutesPerHint}>
                  <NumberInput value={cfg.humanMinutes} onChange={set('humanMinutes')} suffix={t.sfxMin} step={0.5} />
                </Field>
              </div>
              <Field
                label={payMode === 'month' ? t.salaryMonth : t.staffCost}
                hint={<MiniToggle value={payMode} onChange={setPayMode}
                  options={[{ id: 'month', label: t.payMonth }, { id: 'hour', label: t.payHour }]} />}
              >
                {payMode === 'month' ? (
                  <MoneyInput usd={cfg.hourly} factor={personHours} onChange={set('hourly')} cur={cur}
                    suffix={sfx(t.sfxMonth)} step={50} />
                ) : (
                  <MoneyInput usd={cfg.hourly} onChange={set('hourly')} cur={cur} suffix={sfx(t.sfxHour)} step={0.5} />
                )}
                <p className="text-[12px] text-[#8f887d] mt-1.5">
                  {payMode === 'month'
                    ? t.salaryMonthHint(f.money(cfg.hourly))
                    : t.salaryHourHint(f.money(cfg.hourly * personHours))}
                </p>
              </Field>
              {cur.id !== 'USD' && (
                <Field label={t.rate} hint={t.rateHint}>
                  <NumberInput value={cur.rate} onChange={v => setCur(c => ({ ...c, rate: v > 0 ? v : c.rate }))}
                    suffix={`${cur.sym} = 1 $`} step={0.01} />
                </Field>
              )}
              <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                <Field label={t.missed} hint={t.missedHint}>
                  <NumberInput value={cfg.missed ?? 0} onChange={set('missed')} suffix="%" max={100} />
                </Field>
                <Field label={t.value} hint={t.valueHint}>
                  <MoneyInput usd={cfg.value ?? 0} onChange={set('value')} cur={cur} step={5} />
                </Field>
              </div>
              <Field label={t.setup} hint={t.setupHint}>
                <MoneyInput usd={cfg.setup} onChange={set('setup')} cur={cur} step={500} />
              </Field>
              <KeyAssumptions cfg={cfg} set={set} r={verdict?.best?.r} t={t} cur={cur} sfxMonth={sfx(t.sfxMonth)} />
            </Section>

            {/* Refine toggle */}
            <button
              type="button"
              onClick={() => setRefine(v => !v)}
              aria-expanded={refine}
              className="w-full flex items-center justify-between gap-4 border border-[#0b0d10] px-5 py-4 text-left hover:bg-[#f2f0ec] transition-colors mb-10 print:hidden"
            >
              <span>
                <span className="block text-[16px]">{refine ? t.refineClose : t.refineOpen}</span>
                <span className="block text-[13px] text-[#8f887d] mt-0.5">{t.refineHint}</span>
              </span>
              {refine ? <Minus size={20} strokeWidth={1.5} className="shrink-0" /> : <Plus size={20} strokeWidth={1.5} className="shrink-0" />}
            </button>

            {refine && (
              <div className="print:hidden">
                <Section step={2} stepLabel={t.step} title={t.s2}>
                  <Field label={t.howWork}>
                    <Segmented
                      value={cfg.shape}
                      onChange={set('shape')}
                      options={[
                        { id: 'dialog', label: t.shapeDialog, hint: t.shapeDialogHint },
                        { id: 'single', label: t.shapeSingle, hint: t.shapeSingleHint },
                      ]}
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                    <Field label={t.textLang} hint={t.textLangHint}>
                      <Select value={cfg.language} onChange={e => set('language')(e.target.value)}>
                        {opts.languages.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                      </Select>
                    </Field>
                    <Field label={t.days}>
                      <NumberInput value={cfg.days} onChange={set('days')} max={31} />
                    </Field>
                  </div>

                  {cfg.shape === 'dialog' ? (
                    <>
                      <Field label={t.turns} hint={t.turnsHint}>
                        <NumberInput value={cfg.turns} onChange={set('turns')} min={1} max={60} />
                      </Field>
                      <Field label={t.msgLen}>
                        <Segmented options={opts.messages} value={cfg.messageLength} onChange={set('messageLength')} />
                      </Field>
                    </>
                  ) : (
                    <>
                      <Field label={t.docSize}>
                        <Segmented options={opts.inputs} value={cfg.inputSize} onChange={set('inputSize')} />
                      </Field>
                      <Field label={t.resSize}>
                        <Segmented options={opts.outputs} value={cfg.outputSize} onChange={set('outputSize')} />
                      </Field>
                    </>
                  )}

                  <Field label={t.instr} hint={t.instrHint}>
                    <Segmented options={opts.instructions} value={cfg.instructions} onChange={set('instructions')} />
                  </Field>
                  <Field label={t.ref} hint={t.refHint}>
                    <Segmented options={opts.reference} value={cfg.reference} onChange={set('reference')} />
                  </Field>
                </Section>

                <Section step={3} stepLabel={t.step} title={t.s3}>
                  <Segmented
                    value={modelMode}
                    onChange={setModelMode}
                    options={[
                      { id: 'auto',   label: t.modeAuto,   hint: t.modeAutoHint },
                      { id: 'manual', label: t.modeManual, hint: t.modeManualHint },
                    ]}
                  />
                  {modelMode === 'manual' && (
                    <div className="space-y-2">
                      {manualIds.map((id, i) => (
                        <Select
                          key={i}
                          value={id}
                          onChange={e => setManualIds(ids => ids.map((x, j) => (j === i ? e.target.value : x)))}
                        >
                          <option value="">{t.modelN(i + 1)}</option>
                          {choosable.map(m => (
                            <option key={m.id} value={m.id}>{m.creator} · {m.name}</option>
                          ))}
                        </Select>
                      ))}
                    </div>
                  )}
                </Section>

                <Section step={4} stepLabel={t.step} title={t.s4}>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                    <Field label={t.resToday} hint={t.resTodayHint}>
                      <NumberInput value={cfg.humanOutcome} onChange={set('humanOutcome')} suffix="%" max={100} />
                    </Field>
                    <Field label={t.resAi}>
                      <NumberInput value={cfg.outcome} onChange={set('outcome')} suffix="%" max={100} />
                    </Field>
                    <Field label={t.checkMin}>
                      <NumberInput value={cfg.reviewMinutes} onChange={set('reviewMinutes')} suffix={t.sfxMin} step={0.5} />
                    </Field>
                    <Field label={t.redo} hint={t.redoHint}>
                      <NumberInput value={cfg.retry} onChange={set('retry')} suffix="%" max={300} />
                    </Field>
                  </div>
                </Section>
              </div>
            )}
          </div>

          {/* ── THE ANSWER (short, stays in view) ── */}
          <div id="results" className="lg:sticky lg:top-24 scroll-mt-20 border-t border-[#0b0d10] pt-5 pb-10 print:static">
            <Eyebrow className="mb-2">{t.answerEyebrow}</Eyebrow>
            <h2 className="text-[26px] lg:text-[30px] leading-[1.1] tracking-[-0.02em] mb-6">{t.answerTitle}</h2>
            {loading ? (
              <div className="flex items-center justify-center gap-2 text-[14px] text-[#5f584e] bg-[#f2f0ec] p-10">
                <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> {t.loading}
              </div>
            ) : verdict ? (
              <Verdict verdict={verdict} t={t} onDetails={() => scrollTo('details')} />
            ) : (
              <div className="text-[15px] text-[#5f584e] bg-[#f2f0ec] p-6">
                {modelMode === 'manual' ? t.chooseOne : t.noneStrong}
              </div>
            )}
          </div>
        </div>

        {/* ── DETAILS (full width) ── */}
        <section id="details" className="scroll-mt-20 border-t border-[#0b0d10] pt-5 pb-20 print:break-before-page">
          <Eyebrow className="mb-2">{t.detailsEyebrow}</Eyebrow>
          <h2 className="text-[26px] lg:text-[30px] leading-[1.1] tracking-[-0.02em] mb-6">{t.detailsTitle}</h2>

          <div className="lg:grid lg:grid-cols-2 lg:gap-12 space-y-3 lg:space-y-0 print:block print:space-y-3">
            <div className="space-y-3">
              {verdict?.details?.length > 0 && (
                <div className="bg-[#f2f0ec] p-2 grid grid-cols-2 gap-2">
                  {verdict.details.map((s, i) => <Stat key={i} {...s} />)}
                </div>
              )}
              <MissedCard r={missedR} t={t} f={f} />
              {focus && (
                <div className="bg-[#f2f0ec] p-6">
                  <Eyebrow className="mb-2">{t.costTitle}</Eyebrow>
                  <p className="text-[14px] text-[#5f584e] mb-4">{t.costFor(f.money(focus.r.aiTotalMonth))}</p>
                  <CostBar r={focus.r} t={t} f={f} />
                  <p className="text-[15px] text-[#0b0d10] mt-5 leading-relaxed">
                    {costAdvice(t, focus.r, cfg.shape)}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Eyebrow className="pt-1 lg:pt-0">{t.optionsCompared}</Eyebrow>
              <HumanCard r={baseline} t={t} f={f} unit={unit} />
              {!loading && results.map(({ pick, r }) => (
                <ModelCard
                  key={pick.model.id + pick.role}
                  pick={pick}
                  r={r}
                  t={t}
                  f={f}
                  unit={unit}
                  tier={qualityTier(pick.model, models)}
                  recommended={verdict?.good && verdict.best.pick === pick}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3 mt-3 lg:mt-12">
            {!loading && verdict && <NextStep t={t} link={shareLink} verdict={verdict} />}
            <div className="grid lg:grid-cols-2 gap-3">
              <div className="border border-[#dcd8d1] p-6">
                <Eyebrow className="mb-3">{t.notMoney}</Eyebrow>
                <div className="space-y-2.5 text-[15px] text-[#0b0d10]">
                  <div className="flex gap-2.5"><Clock size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />{t.fast}</div>
                  <div className="flex gap-2.5"><Moon size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />{t.nights}</div>
                </div>
              </div>
              <div className="space-y-3">
                {!loading && <PricesNote {...prices} t={t} f={f} />}
                <p className="text-[12.5px] text-[#8f887d] leading-relaxed px-1">{t.disclaimer}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
