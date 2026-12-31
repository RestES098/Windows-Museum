import React from 'react';
import type { ClassicSiteRenderProps } from '../browserTypes';
import { CLASSIC_SITES_CATALOG, getDefaultHomeUrl, getSiteMetaById } from '../classicWebRegistry';

export const AboutBlankPage: React.FC<ClassicSiteRenderProps> = () => {
  return <div className="min-h-full w-full bg-white text-black" aria-label="Blank page" />;
};

export const AboutMozillaPage: React.FC<ClassicSiteRenderProps> = ({ lang, navigate, era }) => {
  const isFa = lang === 'fa';
  return (
    <div
      className="min-h-full w-full flex flex-col items-center justify-center p-6 sm:p-10 select-text"
      style={{
        background: 'radial-gradient(circle at 50% 35%, #9B0000 0%, #800000 55%, #4A0000 100%)',
        color: '#FFFFFF',
        fontFamily: 'Georgia, "Times New Roman", serif',
      }}
    >
      <div className="max-w-xl w-full space-y-6">
        <p className="text-lg sm:text-2xl italic leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
          And so at last the beast <strong>fell</strong> and the unbelievers rejoiced. But all was
          not lost, for from the ash rose a <em>great bird</em>. The bird gazed down upon the
          unbelievers and cast <strong>fire</strong> and <em>thunder</em> upon them. For the beast
          had been <em>reborn</em> with its strength <strong>renewed</strong>, and the followers of{' '}
          <em>Mammon</em> cowered in horror.
        </p>
        <div className="text-right text-sm sm:text-base tracking-wide opacity-95">
          from <strong>The Book of Mozilla,</strong> 7:15
        </div>
        <div className="pt-4 border-t border-white/25 flex items-center justify-between gap-3 text-xs font-sans">
          <span className="opacity-75">
            {isFa
              ? 'ایستر اگ کلاسیک مرورگرهای Netscape / Mozilla (۱۹۹۵ تا ۲۰۰۳)'
              : 'Classic Netscape / Mozilla browser Easter egg (1995–2003)'}
          </span>
          <button
            type="button"
            onClick={() => navigate(getDefaultHomeUrl(era))}
            className="px-3 py-1 rounded bg-white/15 hover:bg-white/25 border border-white/35 text-white cursor-pointer"
          >
            {isFa ? 'بازگشت به صفحه اصلی' : 'Return Home'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Ie6DnsErrorPage: React.FC<ClassicSiteRenderProps> = ({
  url,
  era,
  lang,
  navigate,
}) => {
  const isFa = lang === 'fa';
  return (
    <div
      className="min-h-full w-full bg-white text-black p-6 sm:p-10 select-text"
      style={{ fontFamily: 'Tahoma, Verdana, Arial, sans-serif' }}
    >
      <div className="max-w-xl space-y-4">
        <div className="flex items-start gap-3">
          {/* Authentic classic tiny white document + exclamation SVG icon */}
          <svg width="28" height="32" viewBox="0 0 28 32" className="shrink-0 mt-0.5" aria-hidden="true">
            <path d="M2 1h17l7 7v23H2V1Z" fill="#FFFFFF" stroke="#5A6C86" strokeWidth="1.5" />
            <path d="M19 1v7h7" fill="#DCE6F2" stroke="#5A6C86" strokeWidth="1.2" />
            <circle cx="14" cy="19" r="6.5" fill="#1E5CC7" />
            <path d="M14 15v5M14 22.3v.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
          </svg>
          <div>
            <h1 className="text-lg sm:text-xl font-normal text-black leading-tight">
              The page cannot be displayed
            </h1>
            {isFa && (
              <p dir="rtl" className="text-xs text-[#444] mt-1">
                این صفحه قابل نمایش نیست — آدرس در آرشیو موزه یافت نشد.
              </p>
            )}
          </div>
        </div>

        <p className="text-[11.5px] leading-relaxed text-[#222]">
          The page you are looking for is currently unavailable (requested:{' '}
          <span className="font-mono text-[#003399] break-all">{url}</span>). The Web site might be
          experiencing technical difficulties, or you may need to adjust your browser settings.
        </p>

        <hr className="border-t border-[#CCCCCC]" />

        <div className="text-[11.5px] space-y-2 text-[#222]">
          <p>Please try the following:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              Click the{' '}
              <button
                type="button"
                onClick={() => navigate(url)}
                className="text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0"
              >
                Refresh / Try Again
              </button>{' '}
              button, or return to{' '}
              <button
                type="button"
                onClick={() => navigate(getDefaultHomeUrl(era))}
                className="text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0"
              >
                Home Page
              </button>
              .
            </li>
            <li>Visit one of the preserved museum sites in the archive below:</li>
          </ul>
          <div className="flex flex-wrap gap-1.5 pt-1 pl-6">
            {CLASSIC_SITES_CATALOG.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => navigate(s.url)}
                className="px-2 py-0.5 text-[11px] bg-[#ECE9D8] hover:bg-[#D8D4C2] border border-[#7F9DB9] text-[#0000CC] cursor-pointer"
              >
                {s.url.replace(/^https?:\/\//, '').replace(/^bbs:\/\//, 'bbs://')}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 text-[11px] font-bold text-[#333]">
          Cannot find server or DNS Error
          <br />
          Internet Explorer
        </div>
      </div>
    </div>
  );
};

export const ClassicSitePreviewStub: React.FC<ClassicSiteRenderProps> = ({
  siteId,
  url,
  query,
  lang,
  navigate,
  triggerPopupTest,
}) => {
  const isFa = lang === 'fa';
  const meta = getSiteMetaById(siteId) ?? CLASSIC_SITES_CATALOG[0];

  // Authentic phosphor CRT BBS terminal preview for 1985
  if (siteId === 'bbs85') {
    return (
      <div
        className="min-h-full w-full p-4 sm:p-6 font-mono text-[12px] sm:text-[13px] leading-relaxed select-text"
        style={{
          background: '#031210',
          color: '#39FF88',
          textShadow: '0 0 6px rgba(57,255,136,0.45)',
        }}
      >
        <div className="max-w-2xl space-y-3 border border-[#00E5FF]/40 p-4 bg-[#041C18]/90">
          <div className="text-[#00E5FF] font-bold border-b border-[#00E5FF]/35 pb-2">
            +============================================================+
            <br />
            |  COMPUSERVE / RETRO BBS ARCHIVE (1985)  •  2400 BAUD NODE  |
            <br />
            +============================================================+
          </div>
          <p className="text-[#B8FFD4]">
            {isFa
              ? 'به سیستم تابلوی اعلانات مودمی ۱۹۸۵ خوش آمدید. در این دوران هنوز HTML و تصویر گرافیکی وجود نداشت.'
              : 'Welcome to the 1985 dial-up Bulletin Board System. Graphical web browsers would not exist for another 8 years.'}
          </p>
          <div className="space-y-1.5 pt-1">
            <div className="text-[#00E5FF] font-bold">
              {isFa ? '» پرش سریع به سایت‌های آرشیو موزه:' : '» QUICK ARCHIVE JUMP MENU:'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {CLASSIC_SITES_CATALOG.filter((s) => s.id !== 'bbs85').map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => navigate(s.url)}
                  className="text-left px-2 py-1 border border-[#39FF88]/40 hover:bg-[#39FF88]/20 text-[#39FF88] cursor-pointer"
                >
                  [{idx + 1}] {s.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate('about:mozilla')}
                className="text-left px-2 py-1 border border-[#FF5555]/50 hover:bg-[#FF5555]/20 text-[#FF9999] cursor-pointer"
              >
                [M] about:mozilla
              </button>
            </div>
          </div>
          <div className="pt-2 border-t border-[#00E5FF]/25 text-[11px] text-[#00E5FF]/85">
            {isFa
              ? 'یادداشت موزه: نسخه کامل تعاملی این BBS در فاز 4C-2 فعال خواهد شد.'
              : 'Museum Note: Full interactive BBS experience arrives in Phase 4C-2.'}
          </div>
        </div>
      </div>
    );
  }

  // Stark 1993 Hypertext preview for CERN
  if (siteId === 'cern93') {
    return (
      <div
        className="min-h-full w-full bg-[#EEEEEE] text-black p-5 sm:p-8 select-text"
        style={{ fontFamily: '"Times New Roman", Georgia, serif' }}
      >
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight">World Wide Web</h1>
          <p className="text-[15px] leading-relaxed">
            The WorldWideWeb (W3) is a wide-area{' '}
            <button
              type="button"
              onClick={() => navigate('http://www.yahoo.com')}
              className="text-[#0000EE] underline cursor-pointer bg-transparent border-0 p-0 text-[15px]"
            >
              hypermedia
            </button>{' '}
            information retrieval initiative aiming to give universal access to a large universe of
            documents.
          </p>
          <dl className="space-y-2 pl-2 text-[14px]">
            <dt>
              <button
                type="button"
                onClick={() => navigate('http://www.geocities.com/SiliconValley/98')}
                className="text-[#0000EE] underline cursor-pointer bg-transparent border-0 p-0 font-bold"
              >
                What&apos;s out there? (1993–2004 Archive)
              </button>
            </dt>
            <dd className="pl-6">
              Jump directly to preserved snapshots:{' '}
              {CLASSIC_SITES_CATALOG.filter((s) => s.id !== 'cern93').map((s, idx) => (
                <React.Fragment key={s.id}>
                  {idx > 0 && ' · '}
                  <button
                    type="button"
                    onClick={() => navigate(s.url)}
                    className="text-[#0000EE] underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    {s.year} {s.id}
                  </button>
                </React.Fragment>
              ))}
            </dd>
            <dt>
              <button
                type="button"
                onClick={() => navigate('about:mozilla')}
                className="text-[#0000EE] underline cursor-pointer bg-transparent border-0 p-0 font-bold"
              >
                The Book of Mozilla (Easter Egg)
              </button>
            </dt>
            <dd className="pl-6">Hidden crimson tribute preserved inside Netscape &amp; Mozilla.</dd>
          </dl>
          <div className="pt-4 mt-4 border-t border-[#999999] text-[12px] font-sans text-[#444]">
            {isFa
              ? 'یادداشت موزه: نسخه کامل تعاملی CERN 1993 در فاز 4C-2 اضافه می‌شود.'
              : 'Museum Archive Preview Stub — full interactive CERN 1993 site drops in Phase 4C-2.'}
          </div>
        </div>
      </div>
    );
  }

  // Period-styled directory preview card for Yahoo! 98 / GeoCities 99 / Google 03 / Hotmail 02 / Download.com 04
  const accentMap: Record<string, { headerBg: string; border: string; accent: string }> = {
    yahoo98: { headerBg: '#660099', border: '#9933CC', accent: '#CC0000' },
    geocities99: { headerBg: '#000080', border: '#00CCCC', accent: '#FF00AA' },
    google03: { headerBg: '#3366CC', border: '#3366CC', accent: '#008000' },
    hotmail02: { headerBg: '#336699', border: '#336699', accent: '#FF9900' },
    download04: { headerBg: '#264D73', border: '#264D73', accent: '#D95B00' },
  };
  const palette = accentMap[siteId] ?? accentMap.yahoo98;

  return (
    <div
      className="min-h-full w-full bg-white text-[#111] p-4 sm:p-6 select-text"
      style={{ fontFamily: 'Verdana, Tahoma, Arial, sans-serif' }}
    >
      <div
        className="max-w-2xl mx-auto border-2 bg-white shadow-sm overflow-hidden"
        style={{ borderColor: palette.border }}
      >
        <div
          className="px-4 py-2.5 text-white flex items-center justify-between gap-2 flex-wrap"
          style={{ background: palette.headerBg }}
        >
          <div>
            <div className="text-sm sm:text-base font-bold tracking-tight">{meta.title}</div>
            <div className="text-[10.5px] opacity-90 font-mono">{url}</div>
          </div>
          <span className="px-2 py-0.5 bg-white/20 border border-white/40 text-[10px] font-bold">
            ARCHIVE {meta.year}
          </span>
        </div>

        <div className="p-4 space-y-4 text-[12px]">
          {query && (
            <div className="px-3 py-2 bg-[#FFFFCC] border border-[#CCCC66] text-[11.5px]">
              <strong>Search Query:</strong> &ldquo;{query}&rdquo;
            </div>
          )}

          <p className="leading-relaxed text-[#222]">
            {isFa ? meta.descriptionFa : meta.descriptionEn}
          </p>

          {/* Interactive Test Pop-Up Ad Banner (lets users immediately test IE6 Yellow Blocker!) */}
          <div className="p-3 bg-[#FFF8DC] border-2 border-dashed border-[#CC6600] flex items-center justify-between gap-3 flex-wrap">
            <div className="space-y-0.5">
              <div className="text-[11.5px] font-bold text-[#990000]">
                {isFa
                  ? 'آزمایش مسدودکننده پاپ‌آپ IE6 (تبلیغ ۲۰۰۴)'
                  : '2004 Retro Pop-Up Ad Banner (Test IE6 Blocker)'}
              </div>
              <div className="text-[10.5px] text-[#444]">
                {isFa
                  ? 'روی دکمه مقابل کلیک کنید تا نوار زرد Pop-Up Blocker یا پنجره برنده یک‌میلیون‌ام را ببینید!'
                  : 'Click to trigger the classic yellow XP Pop-Up Blocker bar & comedic 1,000,000th Visitor ad.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerPopupTest(`${meta.title} Promo`)}
              className="px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer shrink-0 border border-black/30"
              style={{ background: palette.accent }}
            >
              {isFa ? 'تست پاپ‌آپ تبلیغاتی!' : 'Trigger Test Pop-Up!'}
            </button>
          </div>

          {/* Working Cross-Site Navigation Directory */}
          <div>
            <div className="text-[11px] font-bold text-[#333] mb-1.5 border-b border-[#DDD] pb-1">
              {isFa ? 'پرش سریع به همه ۷ سایت کلاسیک و ایستر اگ:' : 'Jump to All 7 Classic Sites & Easter Eggs:'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CLASSIC_SITES_CATALOG.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => navigate(s.url)}
                  className={`px-2 py-1 text-[11px] border cursor-pointer ${
                    s.id === siteId
                      ? 'bg-[#E6F0FF] border-[#316AC5] font-bold text-[#003399]'
                      : 'bg-[#F4F4F4] hover:bg-[#E8E8E8] border-[#BBBBBB] text-[#0000CC] underline'
                  }`}
                >
                  {s.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate('about:mozilla')}
                className="px-2 py-1 text-[11px] border border-[#800000] bg-[#FFF0F0] hover:bg-[#FFE0E0] text-[#800000] font-bold cursor-pointer"
              >
                about:mozilla
              </button>
              <button
                type="button"
                onClick={() => navigate('http://missing-server-1999.invalid')}
                className="px-2 py-1 text-[11px] border border-[#999] bg-[#F8F8F8] hover:bg-[#ECECEC] text-[#444] cursor-pointer"
              >
                {isFa ? 'تست خطای DNS' : 'Test DNS Error'}
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E0E0E0] flex items-center justify-between gap-2 text-[10.5px] text-[#666] flex-wrap">
            <span>
              {isFa
                ? 'پیش‌نمایش آرشیو موزه — محتوای کامل تعاملی در فازهای 4C-2 و 4C-3 جایگزین می‌شود.'
                : 'Museum Archive Preview Stub — full interactive site drops in Phases 4C-2 & 4C-3.'}
            </span>
            <span className="font-mono">~{meta.approxBytesKB} KB</span>
          </div>
        </div>
      </div>
    </div>
  );
};
