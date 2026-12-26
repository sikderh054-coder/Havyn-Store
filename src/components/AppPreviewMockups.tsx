import { useState, useEffect, useMemo } from 'react';
import { Shield, Lock, Smartphone, Check, Copy } from 'lucide-react';
import { AppPreviewSlide, HavynApp } from '../types/havyn';
import { sanitizeImageUrl } from '../utils/sanitize';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBanglaDigits(str: string): string {
  return str.replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)]);
}

const EN_ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function numberToEnglishWords(rawNum: number): string {
  if (!Number.isFinite(rawNum)) return 'Invalid';
  if (rawNum === 0) return 'Zero';
  const negative = rawNum < 0;
  const abs = Math.abs(rawNum);
  const intPart = Math.floor(abs);

  const convertChunk = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return EN_ONES[n];
    if (n < 100) return `${EN_TENS[Math.floor(n / 10)]}${n % 10 ? ` ${EN_ONES[n % 10]}` : ''}`;
    return `${EN_ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${convertChunk(n % 100)}` : ''}`;
  };

  let words = '';
  let rem = intPart;
  if (rem >= 1_000_000) {
    words += `${convertChunk(Math.floor(rem / 1_000_000))} Million `;
    rem %= 1_000_000;
  }
  if (rem >= 1000) {
    words += `${convertChunk(Math.floor(rem / 1000))} Thousand `;
    rem %= 1000;
  }
  if (rem > 0) {
    words += convertChunk(rem);
  }
  if (!words.trim()) words = 'Zero';
  return `${negative ? 'Minus ' : ''}${words.trim()}`;
}

const BN_NUMS = [
  'শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ',
  'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ', 'বিশ',
  'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'ঊনত্রিশ', 'ত্রিশ',
  'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ', 'চল্লিশ',
  'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ', 'পঞ্চাশ',
  'একান্ন', 'বায়ান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট', 'ষাট',
  'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর', 'সত্তর',
  'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি', 'আশি',
  'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'ঊননব্বই', 'নব্বই',
  'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
];

function numberToBanglaWords(rawNum: number): string {
  if (!Number.isFinite(rawNum)) return 'অবৈধ';
  const abs = Math.floor(Math.abs(rawNum));
  if (abs === 0) return 'শূন্য';
  const neg = rawNum < 0 ? 'ঋণাত্মক ' : '';
  let rem = abs;
  const parts: string[] = [];
  if (rem >= 10_000_000) {
    parts.push(`${numberToBanglaWords(Math.floor(rem / 10_000_000))} কোটি`);
    rem %= 10_000_000;
  }
  if (rem >= 100_000) {
    parts.push(`${BN_NUMS[Math.floor(rem / 100_000)] || Math.floor(rem / 100_000)} লক্ষ`);
    rem %= 100_000;
  }
  if (rem >= 1000) {
    parts.push(`${BN_NUMS[Math.floor(rem / 1000)] || Math.floor(rem / 1000)} হাজার`);
    rem %= 1000;
  }
  if (rem >= 100) {
    parts.push(`${BN_NUMS[Math.floor(rem / 100)]} শত`);
    rem %= 100;
  }
  if (rem > 0) {
    parts.push(BN_NUMS[rem] || String(rem));
  }
  return `${neg}${parts.join(' ')}`;
}

function safeEvalSimple(expr: string): number {
  const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!/^[0-9+\-*/.() ]+$/.test(sanitized)) return NaN;
  const tokens = sanitized.match(/\d+(\.\d+)?|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return 0;

  let total = parseFloat(tokens[0]);
  if (!Number.isFinite(total)) return NaN;
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const next = parseFloat(tokens[i + 1]);
    if (!Number.isFinite(next)) break;
    if (op === '+') total += next;
    if (op === '-') total -= next;
    if (op === '*') total *= next;
    if (op === '/') total = next === 0 ? NaN : total / next;
  }
  return Math.round(total * 10000) / 10000;
}

function PhoneFrame({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[34px] border border-white/15 bg-[#050507] p-2.5 shadow-[0_32px_70px_-20px_rgba(0,0,0,0.95)]">
      <div className="relative overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#08090d]">
        {/* Dynamic pill notch */}
        <div className="flex items-center justify-between px-4 pt-2.5 pb-1 text-[10px] font-mono text-zinc-400">
          <span>9:41</span>
          <div className="h-3.5 w-14 rounded-full bg-black border border-white/10" />
          <span>100%</span>
        </div>
        {fullBleed ? (
          <div className="h-[420px] w-full overflow-hidden">{children}</div>
        ) : (
          <div className="p-3.5">{children}</div>
        )}
      </div>
    </div>
  );
}

function CalcCorePreview() {
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [expr, setExpr] = useState('1250×2');

  const result = useMemo(() => safeEvalSimple(expr), [expr]);
  const displayExpr = lang === 'bn' ? toBanglaDigits(expr) : expr;
  const displayResult = Number.isFinite(result)
    ? lang === 'bn'
      ? toBanglaDigits(result.toLocaleString('en-US'))
      : result.toLocaleString('en-US')
    : 'Error';
  const wordLine = Number.isFinite(result)
    ? lang === 'bn'
      ? numberToBanglaWords(result)
      : numberToEnglishWords(result)
    : 'Invalid expression';

  const handleKey = (key: string) => {
    if (key === 'C') {
      setExpr('0');
      return;
    }
    if (key === '⌫') {
      setExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === '=') {
      if (Number.isFinite(result)) {
        setExpr(String(result));
      }
      return;
    }
    setExpr((prev) => (prev === '0' && /[0-9]/.test(key) ? key : `${prev}${key}`));
  };

  const keys = [
    'C', '⌫', '÷', '×',
    '7', '8', '9', '−',
    '4', '5', '6', '+',
    '1', '2', '3', '=',
    '0', '00', '.',
  ];

  return (
    <PhoneFrame>
      <div className="flex items-center justify-between pb-2.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
          Havyn Calc
        </span>
        <div className="flex items-center gap-0.5 rounded-full border border-white/12 bg-white/[0.04] p-0.5 text-[10px] font-medium">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`cursor-pointer rounded-full px-2 py-0.5 transition-colors ${
              lang === 'en' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('bn')}
            className={`cursor-pointer rounded-full px-2 py-0.5 transition-colors ${
              lang === 'bn' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>

      {/* Display */}
      <div className="mb-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 text-right">
        <div className="min-h-[16px] truncate font-mono text-xs text-zinc-400">{displayExpr}</div>
        <div className="mt-1 truncate font-sans text-3xl font-semibold tracking-tight text-white tabular-nums">
          {displayResult}
        </div>
        <div className="mt-1.5 min-h-[30px] border-t border-white/[0.06] pt-1.5 text-[11px] leading-snug text-zinc-300">
          {wordLine}
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-1.5">
        {keys.map((k) => {
          const isOp = ['÷', '×', '−', '+'].includes(k);
          const isEq = k === '=';
          const isZero = k === '0';
          return (
            <button
              key={k}
              type="button"
              onClick={() => handleKey(k)}
              className={`flex h-9 cursor-pointer items-center justify-center rounded-xl text-xs font-semibold transition-transform active:scale-95 ${
                isZero ? 'col-span-2' : ''
              } ${
                isEq
                  ? 'bg-white text-black shadow-[0_0_16px_-4px_rgba(255,255,255,0.6)]'
                  : isOp
                    ? 'border border-white/15 bg-white/[0.09] text-white'
                    : 'border border-white/[0.06] bg-white/[0.035] text-zinc-200 hover:bg-white/[0.08]'
              }`}
            >
              {lang === 'bn' && /[0-9]/.test(k) ? toBanglaDigits(k) : k}
            </button>
          );
        })}
      </div>
    </PhoneFrame>
  );
}

function CalcFinancePreview() {
  const [bill, setBill] = useState(4800);
  const [discount, setDiscount] = useState(15);
  const [people, setPeople] = useState(4);

  const saved = (bill * discount) / 100;
  const finalTotal = bill - saved;
  const perPerson = finalTotal / Math.max(1, people);

  return (
    <PhoneFrame>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            Discount &amp; Split
          </span>
          <span className="font-mono text-[10px] text-zinc-500">Live Mode</span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5">
          <div>
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Bill Amount</span>
              <span className="font-mono text-white tabular-nums">৳ {bill.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={500}
              max={20000}
              step={100}
              value={bill}
              onChange={(e) => setBill(Number(e.target.value))}
              className="mt-1.5 w-full accent-white"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Discount</span>
              <span className="font-mono text-white tabular-nums">{discount}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="mt-1.5 w-full accent-white"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Split People</span>
              <span className="font-mono text-white tabular-nums">{people}</span>
            </div>
            <div className="mt-1.5 grid grid-cols-5 gap-1">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPeople(n)}
                  className={`h-7 cursor-pointer rounded-lg font-mono text-[11px] transition-colors ${
                    people === n
                      ? 'bg-white text-black font-semibold'
                      : 'border border-white/10 bg-white/[0.04] text-zinc-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-2.5">
            <div className="text-[10px] text-zinc-400">You Save</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-zinc-200 tabular-nums">
              ৳ {saved.toFixed(0)}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-2.5">
            <div className="text-[10px] text-zinc-400">Final Total</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
              ৳ {finalTotal.toFixed(0)}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/[0.08] p-3 text-center">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-300">
            Per Person Share
          </div>
          <div className="mt-0.5 font-sans text-2xl font-bold text-white tabular-nums">
            ৳ {perPerson.toFixed(2)}
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

function CalcAgePreview() {
  const [dob, setDob] = useState('2003-08-14');

  const age = useMemo(() => {
    const birth = new Date(`${dob}T00:00:00`);
    const now = new Date();
    if (Number.isNaN(birth.getTime()) || birth > now) {
      return { years: 0, months: 0, days: 0, nextDays: 0 };
    }
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    let days = now.getDate() - birth.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const nextBday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBday < now) {
      nextBday.setFullYear(now.getFullYear() + 1);
    }
    const nextDays = Math.ceil((nextBday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { years, months, days, nextDays };
  }, [dob]);

  return (
    <PhoneFrame>
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            Exact Age
          </span>
          <span className="font-mono text-[10px] text-zinc-500">Gregorian</span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <label className="block text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            Date of Birth
          </label>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-white/35"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] py-3 text-center">
            <div className="font-mono text-xl font-bold text-white tabular-nums">{age.years}</div>
            <div className="text-[10px] text-zinc-400">Years</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] py-3 text-center">
            <div className="font-mono text-xl font-bold text-white tabular-nums">{age.months}</div>
            <div className="text-[10px] text-zinc-400">Months</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] py-3 text-center">
            <div className="font-mono text-xl font-bold text-white tabular-nums">{age.days}</div>
            <div className="text-[10px] text-zinc-400">Days</div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 text-center">
          <div className="text-[10px] uppercase tracking-wider text-zinc-400">Next Birthday In</div>
          <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
            {age.nextDays} days
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

function CipherWorkbenchPreview() {
  const [text, setText] = useState('Havyn::ZeroKnowledge');
  const [hash, setHash] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const compute = async () => {
      try {
        const encoded = new TextEncoder().encode(text);
        const buf = await crypto.subtle.digest('SHA-256', encoded);
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        if (active) setHash(hex);
      } catch {
        if (active) setHash('Web Crypto unavailable in current context');
      }
    };
    compute();
    return () => {
      active = false;
    };
  }, [text]);

  const b64 = useMemo(() => {
    try {
      return btoa(unescape(encodeURIComponent(text)));
    } catch {
      return '';
    }
  }, [text]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <PhoneFrame>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
            <Lock className="h-3 w-3" />
            Havyn Cipher
          </span>
          <span className="font-mono text-[10px] text-red-300/80">Offline</span>
        </div>

        <div className="rounded-2xl border border-amber-400/20 bg-red-950/20 p-2.5">
          <label className="block font-mono text-[10px] text-zinc-400">Input Payload</label>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-amber-400/50"
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-2.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-zinc-400">SHA-256 Digest</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-amber-300 hover:text-amber-200"
            >
              {copied ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="break-all font-mono text-[10px] leading-relaxed text-zinc-200">
            {hash || 'Computing...'}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-2.5 space-y-1">
          <span className="font-mono text-[10px] text-zinc-400">Base64 Frame</span>
          <div className="break-all font-mono text-[10px] text-amber-100/90">
            {b64 || '—'}
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

export function AppPreviewStage({
  app,
  slide,
}: {
  app: HavynApp;
  slide: AppPreviewSlide;
}) {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [slide.imageUrl]);

  if (slide.type === 'calc-core') {
    return <CalcCorePreview />;
  }
  if (slide.type === 'calc-finance') {
    return <CalcFinancePreview />;
  }
  if (slide.type === 'calc-age') {
    return <CalcAgePreview />;
  }
  if (slide.type === 'cipher-workbench') {
    return <CipherWorkbenchPreview />;
  }
  if (slide.type === 'screenshot-phone' && slide.imageUrl && !imgErr) {
    const safeUrl = sanitizeImageUrl(slide.imageUrl);
    if (safeUrl) {
      return (
        <PhoneFrame fullBleed>
          <img
            src={safeUrl}
            alt={slide.title}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover object-top"
          />
        </PhoneFrame>
      );
    }
  }
  if (slide.type === 'showcase-image' && slide.imageUrl && !imgErr) {
    const safeUrl = sanitizeImageUrl(slide.imageUrl);
    if (safeUrl) {
      return (
        <div className="overflow-hidden rounded-2xl border border-white/12 bg-black">
          <img
            src={safeUrl}
            alt={slide.title}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="aspect-video w-full object-cover"
          />
        </div>
      );
    }
  }

  const safeIcon = sanitizeImageUrl(app.icon || app.iconUrl);

  return (
    <PhoneFrame>
      <div className="space-y-4 py-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/[0.05]">
          {safeIcon ? (
            <img src={safeIcon} alt={app.name} className="h-full w-full object-cover" />
          ) : app.visibility === 'vault' ? (
            <Shield className="h-6 w-6 text-amber-300" />
          ) : (
            <span className="font-mono text-lg font-bold text-white">
              {app.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            {app.category} · {app.version}
          </div>
          <div className="text-lg font-semibold text-white">{app.name}</div>
          <p className="text-xs leading-relaxed text-zinc-400">{app.description}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2 text-left font-mono text-[10px]">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
            <div className="text-zinc-500">Package</div>
            <div className="mt-0.5 text-zinc-200">{app.size}</div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
            <div className="text-zinc-500">Release</div>
            <div className="mt-0.5 text-zinc-200">{app.releaseDate}</div>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}
