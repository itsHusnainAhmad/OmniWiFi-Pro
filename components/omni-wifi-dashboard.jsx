'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const initialDashboard = {
  current: null,
  networks: [],
  profiles: [],
  stats: null,
  systemTime: null,
};

function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

function clampNumber(value, minimum = 0, maximum = 100) {
  return Math.min(maximum, Math.max(minimum, value));
}

async function fetchJson(path) {
  const response = await fetch(path, {
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || payload.message || `Request failed with status ${response.status}.`);
  }

  return payload;
}

function formatDateTime(value) {
  if (!value) {
    return 'Unavailable';
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(value));
}

function formatClock(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(value);
}

function formatDuration(seconds) {
  if (seconds == null) {
    return '--:--:--';
  }

  const safeSeconds = Math.max(0, seconds);
  const hours = String(Math.floor(safeSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((safeSeconds % 3600) / 60)).padStart(2, '0');
  const remainingSeconds = String(safeSeconds % 60).padStart(2, '0');

  return `${hours}:${minutes}:${remainingSeconds}`;
}

function formatBytes(bytes) {
  if (bytes == null) {
    return 'Unavailable';
  }

  if (bytes === 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;

  return `${value.toFixed(value >= 100 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

function formatValue(value, fallback = 'Unavailable') {
  return value == null || value === '' ? fallback : value;
}

function formatTimeAgo(value, now) {
  if (!value || !now) {
    return 'Awaiting live sync';
  }

  const seconds = Math.max(0, Math.floor((now.getTime() - new Date(value).getTime()) / 1000));

  if (seconds < 2) {
    return 'Updated just now';
  }

  if (seconds < 60) {
    return `Updated ${seconds}s ago`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `Updated ${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  return `Updated ${hours}h ago`;
}

function maskSecret(value) {
  if (!value) {
    return 'Hidden';
  }

  return '•'.repeat(Math.max(8, value.length));
}

function getSignalMeta(signalPercent) {
  if (signalPercent == null) {
    return {
      label: 'Unknown',
      color: '#94a3b8',
      badgeClass: 'border-white/10 bg-white/5 text-slate-300',
      securityClass: 'border-white/10 bg-white/[0.04] text-slate-300',
      leftBarClass: 'from-slate-500 to-slate-300',
      ringGlowClass: 'shadow-[0_0_30px_rgba(148,163,184,0.1)]',
      textClass: 'text-slate-200',
      pulseClass: '',
    };
  }

  if (signalPercent >= 75) {
    return {
      label: 'Strong',
      color: '#FF6900',
      badgeClass: 'border-primary/30 bg-primary/10 text-primary shadow-orange',
      securityClass: 'border-primary/20 bg-primary/10 text-primary',
      leftBarClass: 'from-primary via-primary to-primary',
      ringGlowClass: 'shadow-[0_0_45px_rgba(255,105,0,0.18)]',
      textClass: 'text-primary',
      pulseClass: 'animate-signal-pulse',
    };
  }

  if (signalPercent >= 45) {
    return {
      label: 'Medium',
      color: '#CC5500',
      badgeClass: 'border-primary/30 bg-primary/10 text-primary',
      securityClass: 'border-primary/20 bg-primary/10 text-primary',
      leftBarClass: 'from-primary via-primary to-orange-300',
      ringGlowClass: 'shadow-[0_0_45px_rgba(255, 105, 0, 0.16)]',
      textClass: 'text-primary',
      pulseClass: '',
    };
  }

  return {
    label: 'Weak',
    color: '#994400',
    badgeClass: 'border-primary/30 bg-primary/10 text-primary',
    securityClass: 'border-primary/20 bg-primary/10 text-primary',
    leftBarClass: 'from-primary via-primary to-primary',
    ringGlowClass: 'shadow-[0_0_45px_rgba(255, 105, 0, 0.16)]',
    textClass: 'text-primary',
    pulseClass: '',
  };
}

function WiFiIcon({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
      <path d="M2 8.82C7.53 4.39 16.47 4.39 22 8.82" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.64 12.55C9.18 9.72 14.82 9.72 18.36 12.55" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.27 16.27C10.84 15.02 13.16 15.02 14.73 16.27" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="19" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

function WifiBarsIcon({ className = 'h-4 w-4', signalPercent = 0 }) {
  const activeBars = signalPercent >= 75 ? 4 : signalPercent >= 50 ? 3 : signalPercent >= 25 ? 2 : signalPercent > 0 ? 1 : 0;

  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
      {[0, 1, 2, 3].map((barIndex) => {
        const heights = [4, 7, 10, 13];
        const xPositions = [1, 5, 9, 13];
        const height = heights[barIndex];

        return (
          <rect
            key={barIndex}
            x={xPositions[barIndex]}
            y={15 - height}
            width="2"
            height={height}
            rx="1"
            opacity={barIndex < activeBars ? 1 : 0.2}
          />
        );
      })}
    </svg>
  );
}

function RefreshIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
      <path d="M20 11a8 8 0 1 0 2.15 5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 4v7h-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EyeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <path d="M2 12s3.64-6 10-6 10 6 10 6-3.64 6-10 6-10-6-10-6Z" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeSlashIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <path d="m3 3 18 18" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.58 10.58A2 2 0 0 0 13.42 13.42" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.71 6.72C4.36 8.28 2.94 10.63 2 12c1.23 1.79 4.47 6 10 6 1.57 0 2.98-.34 4.21-.88" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.88 4.24A12.3 12.3 0 0 1 12 4c6.36 0 10 6 10 6a17.8 17.8 0 0 1-3.18 3.93" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <rect x="4" y="11" width="16" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" strokeLinecap="round" />
    </svg>
  );
}

function CopyIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <rect x="9" y="9" width="10" height="10" rx="2" />
      <path d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TerminalIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <path d="m6 8 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 16h5" strokeLinecap="round" />
    </svg>
  );
}

function BackgroundEffects() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute left-[8%] top-[10%] h-72 w-72 rounded-full bg-[rgba(255,105,0,0.26)] blur-[130px] animate-float-orb" />
      <div className="absolute right-[10%] top-[18%] h-80 w-80 rounded-full bg-[rgba(255,105,0,0.18)] blur-[140px] animate-float-orb-alt" />
      <div className="absolute bottom-[8%] left-[28%] h-96 w-96 rounded-full bg-[rgba(255,105,0,0.14)] blur-[160px] animate-float-orb" />
      <div className="absolute inset-x-0 top-[28%] h-px bg-gradient-to-r from-transparent via-[rgba(255,105,0,0.35)] to-transparent opacity-60" />
    </div>
  );
}

function SectionDivider() {
  return <div className="neon-rule" />;
}

function CountUpValue({ value, formatter, className = '', fallback = '--', duration = 900 }) {
  const [displayValue, setDisplayValue] = useState(value ?? null);
  const displayRef = useRef(value ?? 0);

  useEffect(() => {
    if (value == null || Number.isNaN(value)) {
      displayRef.current = 0;
      setDisplayValue(null);
      return;
    }

    let animationFrameId;
    const startTime = performance.now();
    const startValue = displayRef.current;
    const targetValue = value;

    const updateFrame = (now) => {
      const progress = clampNumber((now - startTime) / duration, 0, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      const nextValue = startValue + (targetValue - startValue) * easedProgress;
      displayRef.current = nextValue;
      setDisplayValue(nextValue);

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(updateFrame);
      } else {
        displayRef.current = targetValue;
        setDisplayValue(targetValue);
      }
    };

    animationFrameId = window.requestAnimationFrame(updateFrame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [duration, value]);

  if (displayValue == null) {
    return <span className={className}>{fallback}</span>;
  }

  return <span className={className}>{formatter(displayValue)}</span>;
}
function LiveBadge({ connected }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.28em] text-primary">
      <span className={classNames('h-2.5 w-2.5 rounded-full bg-primary', connected ? 'animate-signal-pulse' : '')} />
      {connected ? 'Live' : 'Idle'}
    </div>
  );
}

function SectionHeader({ label, title, description, icon = null }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="section-label">{label}</p>
        <div className="mt-3 flex items-center gap-3">
          {icon ? (
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[rgba(255,105,0,0.2)] bg-[rgba(255,105,0,0.08)] text-primary">
              {icon}
            </div>
          ) : null}
          <div>
            <h2 className="text-2xl font-semibold text-white sm:text-[1.9rem]">{title}</h2>
            <div className="mt-2 h-px w-24 bg-gradient-to-r from-[rgba(255,105,0,0.95)] to-[rgba(255,105,0,0.8)]" />
          </div>
        </div>
      </div>
      {description ? <p className="max-w-2xl text-sm leading-7 text-slate-400">{description}</p> : null}
    </div>
  );
}

function AnimatedPanel({ children, className = '', delay = 0 }) {
  return (
    <section
      className={classNames('glass-panel animate-fade-in-up', className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </section>
  );
}

function StatPill({ label, value, hint, accent = 'from-[rgba(255,105,0,0.95)] to-[rgba(255,105,0,0.85)]', delay = 0, numeric = false, formatter = (number) => Math.round(number).toString() }) {
  return (
    <article
      className="shimmer-border glass-card animate-fade-in-up min-h-[110px] overflow-hidden p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="relative pl-4">
        <span className={classNames('absolute inset-y-0 left-0 w-[2px] rounded-full bg-gradient-to-b', accent)} />
        <div className="min-h-[38px] text-2xl font-semibold leading-tight text-white">
          {numeric ? (
            <CountUpValue value={value} formatter={formatter} className="font-mono" />
          ) : (
            <span className="break-all">{value}</span>
          )}
        </div>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.36em] text-slate-500">{label}</p>
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      </div>
    </article>
  );
}

function DetailCard({ label, value, hint, accentClass = 'text-slate-100' }) {
  return (
    <article className="glass-card min-h-[110px] border-white/5 bg-[rgba(255,255,255,0.025)] p-4">
      <p className="section-label">{label}</p>
      <p className={classNames('mt-4 break-all font-mono text-lg font-semibold', accentClass)}>{value}</p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </article>
  );
}

function SignalRing({ signalPercent }) {
  const meta = getSignalMeta(signalPercent);
  const value = clampNumber(signalPercent ?? 0, 0, 100);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (value / 100) * circumference;

  return (
    <div className={classNames('relative flex h-40 w-40 items-center justify-center rounded-full border border-white/5 bg-black/20', meta.ringGlowClass)}>
      <svg className="h-36 w-36 -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="transparent" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="transparent"
          stroke={meta.color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <CountUpValue
          value={value}
          formatter={(number) => `${Math.round(number)}%`}
          className="font-mono text-3xl font-semibold text-white"
        />
        <span className={classNames('mt-1 font-mono text-xs uppercase tracking-[0.28em]', meta.textClass)}>{meta.label}</span>
      </div>
    </div>
  );
}

function TrafficBar({ label, value, percent }) {
  return (
    <div className="glass-card border-white/5 bg-[rgba(255,255,255,0.025)] p-4">
      <div className="flex items-center justify-between gap-4">
        <p className="section-label">{label}</p>
        <p className="font-mono text-sm text-primary">{Math.round(percent)}%</p>
      </div>
      <div className="mt-3 flex items-end justify-between gap-4">
        <CountUpValue
          value={value ?? null}
          formatter={(number) => formatBytes(Math.round(number))}
          fallback="Unavailable"
          className="font-mono text-base font-semibold text-white"
        />
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/40">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#FF6900] via-[#CC5500] to-[#FF6900] transition-all duration-700"
          style={{ width: `${Math.max(8, Math.round(percent) || 0)}%` }}
        />
      </div>
    </div>
  );
}

function NetworkEmptyState() {
  return (
    <div className="glass-card flex min-h-[280px] flex-col items-center justify-center gap-6 border-dashed border-white/10 bg-[rgba(255,255,255,0.025)] p-8 text-center">
      <div className="relative flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border border-[rgba(255,105,0,0.18)] bg-[radial-gradient(circle,rgba(255,105,0,0.08),transparent_62%)]">
        <div className="absolute inset-5 rounded-full border border-[rgba(255,105,0,0.16)]" />
        <div className="absolute inset-10 rounded-full border border-[rgba(255,105,0,0.16)]" />
        <div className="absolute inset-0 origin-center animate-radar-sweep bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,105,0,0.4)_55deg,transparent_110deg)] opacity-90" />
        <div className="absolute h-3 w-3 rounded-full bg-primary shadow-orange" />
      </div>
      <div>
        <h3 className="text-xl font-semibold text-white">No nearby networks detected</h3>
        <p className="mt-3 max-w-md text-sm leading-7 text-slate-400">
          `netsh wlan show networks mode=bssid` did not return any visible SSIDs. Refresh the sweep after Windows finishes scanning.
        </p>
      </div>
    </div>
  );
}

function NetworkRow({ network, isSelected, hasSavedProfile, onSelect, delay = 0 }) {
  const meta = getSignalMeta(network.signalPercent);

  return (
    <button
      type="button"
      onClick={() => onSelect(network)}
      title="Click to inspect"
      className={classNames(
        'group relative w-full overflow-hidden rounded-[24px] border bg-[rgba(255,255,255,0.03)] px-0 text-left shadow-glass backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-orange animate-fade-in-up',
        isSelected ? 'border-[rgba(255,105,0,0.45)]' : 'border-[rgba(255,105,0,0.15)] hover:border-[rgba(255,105,0,0.32)]',
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className={classNames('absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b', meta.leftBarClass)} />
      <span className="pointer-events-none absolute right-5 top-4 hidden rounded-full border border-[rgba(255,105,0,0.18)] bg-black/35 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.26em] text-primary opacity-0 transition duration-300 group-hover:opacity-100 md:block">
        Click to inspect
      </span>
      <div className="grid gap-4 px-5 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="md:pr-24">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-semibold text-white">{formatValue(network.ssid, '<hidden network>')}</h3>
            {hasSavedProfile ? (
              <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.26em] text-primary">
                Saved profile detected
              </span>
            ) : null}
          </div>
          <p className="mt-2 break-all font-mono text-xs text-slate-500">{formatValue(network.bssid)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <span className={classNames('inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 py-2 font-mono text-xs', meta.badgeClass)}>
            <WifiBarsIcon signalPercent={network.signalPercent || 0} />
            <span className={classNames(meta.pulseClass)}>
              {network.signalPercent != null ? `${network.signalPercent}%` : 'Unknown'}
            </span>
          </span>
          <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-primary/18 bg-primary/10 px-3 py-2 font-mono text-xs text-primary">
            <LockIcon className="h-3.5 w-3.5" />
            {formatValue(network.securityType)}
          </span>
          <span className="inline-flex min-h-[36px] items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300">
            CH {formatValue(network.channel, '--')}
          </span>
          <span className="inline-flex min-h-[36px] items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300">
            {formatValue(network.radioType)}
          </span>
        </div>
      </div>
    </button>
  );
}
function VaultCard({ profileName, passwordState, isVisible, onToggle, onCopy, copied, delay = 0 }) {
  const passwordValue = passwordState?.value || null;
  const revealedText = passwordState?.status === 'loading'
    ? 'Reading the saved wireless profile...'
    : passwordValue || passwordState?.message || 'No clear-text password available.';

  return (
    <article
      className="shimmer-border glass-card animate-fade-in-up overflow-hidden p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-semibold text-white">{profileName}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.32em] text-slate-500">Saved native profile</p>
        </div>
        <button
          type="button"
          onClick={() => onToggle(profileName)}
          aria-label={isVisible ? `Hide password for ${profileName}` : `Reveal password for ${profileName}`}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-200 transition duration-300 hover:border-primary/30 hover:bg-primary/10 hover:text-cyan-100"
        >
          <span className="transition-opacity duration-300">{isVisible ? <EyeSlashIcon /> : <EyeIcon />}</span>
        </button>
      </div>

      <div className="mt-5 rounded-[22px] border border-white/8 bg-black/25 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="section-label">Password</p>
          {isVisible && passwordValue ? (
            <button
              type="button"
              onClick={() => onCopy(passwordValue, profileName)}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary transition hover:shadow-orange"
              aria-label={`Copy password for ${profileName}`}
            >
              <CopyIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <p
          className={classNames(
            'password-reveal mt-3 min-h-[28px] break-all font-mono text-sm leading-7 text-slate-100',
            isVisible ? 'animate-reveal-secret opacity-100 blur-0' : 'opacity-80 blur-[8px]',
          )}
        >
          {isVisible ? revealedText : maskSecret(passwordValue)}
        </p>
      </div>

      <div className="mt-3 min-h-[20px] text-xs font-mono text-primary">{copied ? 'Copied to clipboard' : ''}</div>
    </article>
  );
}

function TrafficCard({ label, bytes, updatedAt, now, gradientId, strokeColor }) {
  return (
    <article className="glass-card overflow-hidden p-5">
      <p className="section-label">{label}</p>
      <div className="mt-5 text-4xl font-semibold leading-none text-white glow-heading sm:text-5xl">
        <CountUpValue
          value={bytes ?? null}
          formatter={(number) => formatBytes(Math.round(number))}
          fallback="Unavailable"
          className="font-mono"
        />
      </div>
      <p className="mt-3 text-xs text-slate-500">{formatTimeAgo(updatedAt, now)}</p>
      <div className="mt-5 overflow-hidden rounded-2xl border border-white/6 bg-black/20 px-3 py-2">
        <svg viewBox="0 0 140 28" className="h-10 w-full">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF6900" />
              <stop offset="100%" stopColor={strokeColor} />
            </linearGradient>
          </defs>
          <path
            d="M4 19 C 18 19, 22 6, 36 6 S 54 22, 68 22 S 82 10, 96 10 S 112 18, 136 12"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray="160"
            className="animate-spark"
          />
        </svg>
      </div>
    </article>
  );
}

function ClockStat({ label, value }) {
  return (
    <div className="glass-card flex min-h-[116px] items-start gap-3 border-white/5 bg-[rgba(255,255,255,0.025)] p-4">
      <div className="mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-primary/18 bg-primary/10 text-primary">
        <ClockIcon />
      </div>
      <div>
        <p className="section-label">{label}</p>
        <p className="mt-3 font-mono text-sm leading-7 text-cyan-100">{value}</p>
      </div>
    </div>
  );
}

export default function OmniWiFiDashboard() {
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [clock, setClock] = useState(null);
  const [isMounted, setIsMounted] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState(null);
  const [passwordCache, setPasswordCache] = useState({});
  const [revealedProfiles, setRevealedProfiles] = useState({});
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const passwordCacheRef = useRef({});
  const copyTimeoutRef = useRef(null);

  useEffect(() => {
    passwordCacheRef.current = passwordCache;
  }, [passwordCache]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const savedProfileSet = useMemo(() => new Set(dashboard.profiles), [dashboard.profiles]);
  const currentConnection = dashboard.current;
  const stats = dashboard.stats;
  const systemTime = dashboard.systemTime;

  const totalUsage = useMemo(() => {
    const values = [stats?.bytesReceived || 0, stats?.bytesSent || 0];
    return Math.max(values.reduce((sum, value) => sum + value, 0), 1);
  }, [stats?.bytesReceived, stats?.bytesSent]);

  const currentPasswordState = currentConnection?.ssid ? passwordCache[currentConnection.ssid] : null;
  const selectedPasswordState = selectedNetwork?.ssid ? passwordCache[selectedNetwork.ssid] : null;
  const currentSignalMeta = getSignalMeta(currentConnection?.signalPercent);
  const selectedSignalMeta = getSignalMeta(selectedNetwork?.signalPercent);

  const loadPassword = useCallback(async (ssid) => {
    if (!ssid) {
      return null;
    }

    const cachedEntry = passwordCacheRef.current[ssid];
    if (cachedEntry?.status === 'loaded' || cachedEntry?.status === 'loading') {
      return cachedEntry;
    }

    setPasswordCache((previous) => ({
      ...previous,
      [ssid]: {
        status: 'loading',
        value: previous[ssid]?.value || null,
        message: 'Reading the saved wireless profile...',
      },
    }));

    try {
      const response = await fetchJson(`/api/wifi/password/${encodeURIComponent(ssid)}`);
      const entry = {
        status: 'loaded',
        value: response.password || null,
        message: response.message || (response.password ? 'Saved password retrieved.' : 'No clear-text password was found.'),
      };

      setPasswordCache((previous) => ({
        ...previous,
        [ssid]: entry,
      }));

      return entry;
    } catch (passwordError) {
      const entry = {
        status: 'error',
        value: null,
        message: passwordError.message,
      };

      setPasswordCache((previous) => ({
        ...previous,
        [ssid]: entry,
      }));

      return entry;
    }
  }, []);

  const loadDashboard = useCallback(async (initialLoad = false) => {
    if (initialLoad) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const [current, networksResponse, profilesResponse, statsResponse, systemResponse] = await Promise.all([
        fetchJson('/api/wifi/current'),
        fetchJson('/api/wifi/networks'),
        fetchJson('/api/wifi/profiles'),
        fetchJson('/api/wifi/stats'),
        fetchJson('/api/system/time'),
      ]);

      const nextNetworks = networksResponse.networks || [];
      const nextProfiles = profilesResponse.profiles || [];

      setDashboard({
        current,
        networks: nextNetworks,
        profiles: nextProfiles,
        stats: statsResponse,
        systemTime: systemResponse,
      });

      setSelectedNetwork((previous) => {
        if (!previous) {
          return null;
        }

        return nextNetworks.find((network) => network.bssid === previous.bssid && network.ssid === previous.ssid) || previous;
      });

      setError('');
    } catch (dashboardError) {
      setError(dashboardError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const refreshLivePanels = useCallback(async () => {
    try {
      const [current, statsResponse, systemResponse] = await Promise.all([
        fetchJson('/api/wifi/current'),
        fetchJson('/api/wifi/stats'),
        fetchJson('/api/system/time'),
      ]);

      setDashboard((previous) => ({
        ...previous,
        current,
        stats: statsResponse,
        systemTime: systemResponse,
      }));
      setError('');
    } catch (refreshError) {
      setError(refreshError.message);
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);
  }, [loadDashboard]);

  useEffect(() => {
    setIsMounted(true);
    setClock(new Date());

    const intervalId = window.setInterval(() => {
      setClock(new Date());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      refreshLivePanels();
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [refreshLivePanels]);

  const handleToggleCurrentPassword = useCallback(async () => {
    if (!currentConnection?.ssid) {
      return;
    }

    const nextVisible = !showCurrentPassword;
    setShowCurrentPassword(nextVisible);

    if (nextVisible) {
      await loadPassword(currentConnection.ssid);
    }
  }, [currentConnection?.ssid, loadPassword, showCurrentPassword]);

  const handleSelectNetwork = useCallback(async (network) => {
    setSelectedNetwork(network);

    if (savedProfileSet.has(network.ssid)) {
      await loadPassword(network.ssid);
    }
  }, [loadPassword, savedProfileSet]);

  const toggleProfileVisibility = useCallback(async (profileName) => {
    const nextVisible = !revealedProfiles[profileName];

    setRevealedProfiles((previous) => ({
      ...previous,
      [profileName]: nextVisible,
    }));

    if (nextVisible) {
      await loadPassword(profileName);
    }
  }, [loadPassword, revealedProfiles]);

  const handleCopyPassword = useCallback(async (password, key) => {
    if (!password) {
      return;
    }

    try {
      await navigator.clipboard.writeText(password);
      setCopiedKey(key);

      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }

      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedKey('');
      }, 1800);
    } catch {
      setError('Clipboard access failed while copying the password.');
    }
  }, []);

  return (
    <main className="relative isolate min-h-screen overflow-hidden">
      <BackgroundEffects />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <AnimatedPanel className="overflow-hidden p-6 sm:p-7" delay={0}>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <p className="section-label">{'// SYSTEM OVERVIEW'}</p>
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-[rgba(255,105,0,0.22)] bg-[rgba(255,105,0,0.08)] text-primary shadow-orange">
                  <div className="absolute inset-2 rounded-2xl border border-primary/15 animate-wifi-pulse" />
                  <WiFiIcon className="relative h-8 w-8" />
                </div>
                <div>
                  <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl italic uppercase">OmniWiFi <span className="text-[#FF6900]">Pro</span></h1>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base font-medium">
                    Advanced wireless diagnostics and telemetry for Windows infrastructure. Sweep access points, audit saved profiles, and monitor real-time traffic pulse from a single high-fidelity dashboard.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:w-full sm:max-w-md sm:grid-cols-1 lg:max-w-sm">
              <div className="glass-card rounded-[24px] border-white/6 px-4 py-4 text-left sm:text-right">
                <p className="section-label">Live clock</p>
                <p className="mt-3 font-mono text-xl font-semibold text-primary glow-orange sm:text-2xl" suppressHydrationWarning>
                  {isMounted && clock ? formatClock(clock) : '--'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadDashboard()}
                disabled={refreshing}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6900] to-[#CC5500] px-5 py-3 font-mono text-sm font-medium text-white transition duration-300 hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(255,105,0,0.6)] disabled:cursor-wait disabled:opacity-75"
              >
                <RefreshIcon className={classNames('h-4 w-4', refreshing ? 'animate-spin' : '')} />
                {refreshing ? 'Refreshing...' : 'Refresh All Data'}
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <StatPill label="Nearby Networks" value={dashboard.networks.length} hint="Live sweep count" delay={50} numeric />
            <StatPill label="Saved Profiles" value={dashboard.profiles.length} hint="Native Windows profiles" delay={100} numeric accent="from-[rgba(255,105,0,0.95)] to-[rgba(255,105,0,0.75)]" />
            <StatPill label="Active SSID" value={formatValue(currentConnection?.ssid, 'No active link')} hint="Current wireless identity" delay={150} accent="from-[rgba(255,105,0,0.85)] to-[rgba(255,105,0,0.25)]" />
            <StatPill label="Signal Strength" value={currentConnection?.signalPercent ?? null} hint="Current radio quality" delay={200} numeric formatter={(number) => `${Math.round(number)}%`} accent="from-[rgba(246,201,14,0.95)] to-[rgba(255,105,0,0.55)]" />
            <StatPill label="Session Uptime" value={formatDuration(systemTime?.connectionDurationSeconds)} hint="Tracked from active link" delay={250} accent="from-[rgba(255,77,109,0.9)] to-[rgba(255,105,0,0.7)]" />
          </div>
        </AnimatedPanel>

        {error ? (
          <div className="glass-card animate-fade-in-up border-primary/25 bg-primary/10 px-4 py-3 text-sm text-primary">
            {error}
          </div>
        ) : null}

        <SectionDivider />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.95fr)]">
          <AnimatedPanel className="overflow-hidden border-t-2 border-t-[rgba(255,105,0,0.72)] p-6 sm:p-7" delay={100}>
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1">
                <SectionHeader
                  label="// CURRENT CONNECTION"
                  title={formatValue(currentConnection?.ssid, 'No WiFi connection detected')}
                  description={currentConnection?.connected ? 'Live interface telemetry from netsh wlan show interfaces.' : 'Connect to a wireless network to populate live interface stats and profile inspection.'}
                  icon={<TerminalIcon />}
                />

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <LiveBadge connected={Boolean(currentConnection?.connected)} />
                  <span className={classNames('inline-flex min-h-[36px] items-center rounded-full border px-3 py-2 font-mono text-xs', currentSignalMeta.badgeClass)}>
                    {currentConnection?.signalPercent != null ? `${currentConnection.signalPercent}% ${currentSignalMeta.label}` : 'Signal unavailable'}
                  </span>
                  <span className="inline-flex min-h-[36px] items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300">
                    {formatValue(currentConnection?.authentication)}
                  </span>
                </div>

                <div className="mt-6 grid gap-3 md:grid-cols-3">
                  <DetailCard label="Speed" value={currentConnection?.speedMbps != null ? `${currentConnection.speedMbps} Mbps` : 'Unavailable'} hint="Peak interface throughput" accentClass="text-primary" />
                  <DetailCard label="IP Address" value={formatValue(currentConnection?.ipAddress)} hint="Primary IPv4" accentClass="text-white" />
                  <DetailCard label="MAC Address" value={formatValue(currentConnection?.macAddress)} hint="Physical adapter" accentClass="text-white" />
                  <DetailCard label="BSSID" value={formatValue(currentConnection?.bssid)} hint="Current access point" accentClass="text-slate-100" />
                  <DetailCard label="Radio Type" value={formatValue(currentConnection?.radioType)} hint="Adapter radio" accentClass="text-primary" />
                  <DetailCard label="Channel" value={formatValue(currentConnection?.channel, '--')} hint="Wireless channel" accentClass="text-primary" />
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <TrafficBar label="Bytes Received" value={stats?.bytesReceived} percent={((stats?.bytesReceived || 0) / totalUsage) * 100} />
                  <TrafficBar label="Bytes Sent" value={stats?.bytesSent} percent={((stats?.bytesSent || 0) / totalUsage) * 100} />
                </div>

                <div className="mt-6 grid gap-4 xl:grid-cols-[auto_minmax(0,1fr)] xl:items-start">
                  <button
                    type="button"
                    onClick={handleToggleCurrentPassword}
                    disabled={!currentConnection?.ssid}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-primary/35 px-4 py-3 font-mono text-sm font-medium text-primary transition duration-300 hover:bg-primary/10 hover:shadow-orange disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {showCurrentPassword ? <EyeSlashIcon /> : <EyeIcon />}
                    {showCurrentPassword ? 'Hide Password' : 'Reveal Password'}
                  </button>

                  <div className="glass-card min-h-[124px] border-white/6 bg-black/20 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="section-label">Current profile secret</p>
                      <span className="font-mono text-xs text-slate-500">Profile vault</span>
                    </div>
                    <p
                      className={classNames(
                        'password-reveal mt-4 break-all font-mono text-sm leading-7 text-slate-100',
                        showCurrentPassword ? 'animate-reveal-secret opacity-100 blur-0' : 'opacity-100 blur-0',
                      )}
                    >
                      {showCurrentPassword
                        ? currentPasswordState?.status === 'loading'
                          ? 'Reading the saved wireless profile...'
                          : currentPasswordState?.value || currentPasswordState?.message || 'No clear-text password available.'
                        : 'Password hidden until you request it.'}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-3 md:grid-cols-2">
                  <ClockStat label="Connected Since" value={formatDateTime(systemTime?.connectionStartedAt)} />
                  <ClockStat label="Active Session" value={formatDuration(systemTime?.connectionDurationSeconds)} />
                </div>
              </div>

              <div className="mx-auto lg:mx-0">
                <SignalRing signalPercent={currentConnection?.signalPercent} />
              </div>
            </div>
          </AnimatedPanel>

          <AnimatedPanel className="p-6 sm:p-7" delay={150}>
            <SectionHeader
              label="// INSPECTION DECK"
              title={selectedNetwork?.ssid || 'Select a network'}
              description="Tap any nearby network row to inspect its wireless profile, channel data, and whether a saved Windows credential exists."
              icon={<WiFiIcon className="h-5 w-5" />}
            />

            <div className="mt-6 space-y-4">
              <div className="glass-card border-white/6 bg-[rgba(255,255,255,0.025)] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={classNames('inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 py-2 font-mono text-xs', selectedSignalMeta.badgeClass)}>
                    <span className={classNames('h-2.5 w-2.5 rounded-full bg-current', selectedSignalMeta.pulseClass)} />
                    {selectedNetwork?.signalPercent != null ? `${selectedNetwork.signalPercent}% ${selectedSignalMeta.label}` : 'No signal selected'}
                  </span>
                  <span className="inline-flex min-h-[36px] items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300">
                    {formatValue(selectedNetwork?.radioType)}
                  </span>
                  <span className="inline-flex min-h-[36px] items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300">
                    Channel {formatValue(selectedNetwork?.channel, '--')}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <DetailCard label="BSSID" value={formatValue(selectedNetwork?.bssid)} hint="Broadcast identity" accentClass="text-slate-100" />
                  <DetailCard label="Security" value={formatValue(selectedNetwork?.securityType)} hint="Authentication suite" accentClass="text-primary" />
                </div>
              </div>

              <div className="glass-card border-white/6 bg-black/20 p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="section-label">Profile vault status</p>
                  {selectedNetwork && savedProfileSet.has(selectedNetwork.ssid) ? (
                    <span className="rounded-full border border-primary/18 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.26em] text-primary">
                      Saved credential found
                    </span>
                  ) : null}
                </div>
                <p className="mt-4 break-all font-mono text-sm leading-7 text-slate-100">
                  {!selectedNetwork
                    ? 'Choose a nearby network to inspect it.'
                    : savedProfileSet.has(selectedNetwork.ssid)
                      ? selectedPasswordState?.status === 'loading'
                        ? 'Reading the saved wireless profile...'
                        : selectedPasswordState?.value || selectedPasswordState?.message || 'Password ready to reveal.'
                      : 'No saved profile was found for this SSID in netsh wlan show profiles.'}
                </p>
              </div>
            </div>
          </AnimatedPanel>
        </div>

        <SectionDivider />

        <AnimatedPanel className="p-6 sm:p-7" delay={200}>
          <SectionHeader
            label="// AVAILABLE NETWORKS"
            title="Wireless Sweep"
            description="Each access point is rendered as a glass row with signal health, radio metadata, and security posture. Select one to inspect the saved credential state."
            icon={<WiFiIcon className="h-5 w-5" />}
          />

          <div className="mt-6 space-y-3">
            {dashboard.networks.length === 0 ? (
              <NetworkEmptyState />
            ) : (
              dashboard.networks.map((network, index) => (
                <NetworkRow
                  key={`${network.ssid}-${network.bssid}`}
                  network={network}
                  isSelected={selectedNetwork?.bssid === network.bssid}
                  hasSavedProfile={savedProfileSet.has(network.ssid)}
                  onSelect={handleSelectNetwork}
                  delay={index * 50}
                />
              ))
            )}
          </div>
        </AnimatedPanel>

        <SectionDivider />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
          <AnimatedPanel className="p-6 sm:p-7" delay={250}>
            <SectionHeader
              label="// CREDENTIAL VAULT"
              title="Credential Vault"
              description="Saved Windows WiFi profiles stay masked by default. Reveal any entry on demand, and copy it to the clipboard once the clear-text key is available."
              icon={<LockIcon className="h-5 w-5" />}
            />

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {dashboard.profiles.length === 0 ? (
                <div className="glass-card border-dashed border-white/10 bg-[rgba(255,255,255,0.025)] p-5 text-sm text-slate-400 md:col-span-2">
                  No saved WiFi profiles were returned by `netsh wlan show profiles`.
                </div>
              ) : (
                dashboard.profiles.map((profileName, index) => (
                  <VaultCard
                    key={profileName}
                    profileName={profileName}
                    passwordState={passwordCache[profileName]}
                    isVisible={Boolean(revealedProfiles[profileName])}
                    onToggle={toggleProfileVisibility}
                    onCopy={handleCopyPassword}
                    copied={copiedKey === profileName}
                    delay={index * 50}
                  />
                ))
              )}
            </div>
          </AnimatedPanel>

          <AnimatedPanel className="p-6 sm:p-7" delay={300}>
            <SectionHeader
              label="// TRAFFIC PULSE"
              title="Traffic Pulse"
              description="Read the adapter totals from netstat -e, track the session runtime, and keep a timestamp on when the counters were last refreshed."
              icon={<ClockIcon className="h-5 w-5" />}
            />

            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-1">
              <TrafficCard
                label="Bytes Received"
                bytes={stats?.bytesReceived}
                updatedAt={stats?.updatedAt}
                now={clock}
                gradientId="received-gradient"
                strokeColor="#FF6900"
              />
              <TrafficCard
                label="Bytes Sent"
                bytes={stats?.bytesSent}
                updatedAt={stats?.updatedAt}
                now={clock}
                gradientId="sent-gradient"
                strokeColor="#FF6900"
              />
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-1">
              <ClockStat label="Session Time" value={formatDuration(stats?.connectionUptimeSeconds)} />
              <ClockStat label="Connect Time" value={formatDateTime(systemTime?.connectionStartedAt)} />
              <ClockStat label="Last System Tick" value={formatDateTime(systemTime?.currentDateTime)} />
            </div>
          </AnimatedPanel>
        </div>

        {loading ? (
          <div className="glass-card flex min-h-[52px] items-center gap-3 px-4 py-3 text-sm text-slate-300">
            <RefreshIcon className="h-4 w-4 animate-spin text-primary" />
            Bootstrapping OmniWiFi Pro and reading Windows network telemetry...
          </div>
        ) : null}
        {/* Footer Section */}
        <footer className="mt-24 border-t border-white/5 py-16">
          <div className="flex flex-col items-center gap-10 text-center">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3">
                <a href="https://husnainahmad.vercel.app/" target="_blank" rel="noopener noreferrer">
                  <img src="/logo.webp" className="w-12 h-12 object-contain hover:scale-110 transition-transform cursor-pointer" alt="Husnain Ahmad" />
                </a>
                <div className="text-left">
                  <a href="https://husnainahmad.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-sm font-black tracking-widest text-white uppercase italic hover:text-[#FF6900] transition-colors block">Husnain Ahmad</a>
                  <div className="text-[11px] font-bold text-[#FF6900] uppercase tracking-tighter">Senior Full-Stack Developer</div>
                </div>
              </div>
              <p className="text-zinc-500 text-xs max-w-md mx-auto font-medium leading-relaxed">
                OmniWiFi Pro provides real-time security auditing and performance monitoring for wireless infrastructure.
              </p>
            </div>

            {/* Social Links Dashboard Style */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              <a href="https://github.com/itsHusnainAhmad" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-github text-lg"></i></a>
              <a href="https://www.linkedin.com/in/husnain-ahmad-9763992a5/" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-[#0077b5] border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-linkedin-in text-lg"></i></a>
              <a href="https://www.facebook.com/husnain.ahmad.246152/" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-[#1877F2] border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-facebook-f text-lg"></i></a>
              <a href="https://x.com/itshusnainahmad" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-black border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-x-twitter text-lg"></i></a>
              <a href="https://www.tiktok.com/@mortalxhusnain" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-black border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-tiktok text-lg"></i></a>
              <a href="https://www.youtube.com/@MortalkayPets" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-[#ff0000] border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-youtube text-lg"></i></a>
              <a href="https://www.instagram.com/mortal_bhai_jaan/" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-instagram text-lg"></i></a>
              <a href="https://wa.me/923446672065" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-[#25D366] border border-white/5 transition-all hover:-translate-y-1"><i className="fa-brands fa-whatsapp text-lg"></i></a>
              <a href="https://husnainahmad.vercel.app/" target="_blank" className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/5 text-zinc-400 hover:text-white hover:bg-[#FF6900] border border-white/5 transition-all hover:-translate-y-1"><svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M24 22.525H0l12-21.05 12 21.05z"/></svg></a>
            </div>

            <div className="space-y-4">
              <a href="https://wa.me/923446672065?text=I'm interested in your development services." target="_blank" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.3em] text-[#FF6900] hover:text-white transition-colors">
                Request Full Diagnostics Suite <i className="fa-solid fa-arrow-right"></i>
              </a>
              <div className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                &copy; 2026 HUSNAIN AHMAD. ALL RIGHTS RESERVED.
              </div>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}



