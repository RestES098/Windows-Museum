import type {
  BrowserBookmark,
  ClassicEraId,
  ClassicSiteId,
  ClassicSiteMeta,
} from './browserTypes';

export const CLASSIC_SITES_CATALOG: ClassicSiteMeta[] = [
  {
    id: 'bbs85',
    url: 'bbs://compuserve.1985',
    title: 'CompuServe / Retro BBS (1985)',
    titleFa: 'ترمینال BBS دهه ۸۰ (۱۹۸۵)',
    year: '1985',
    eraHint: '1.0',
    keywords: ['bbs', 'compuserve', '1985', 'dialup', 'terminal', 'modem', 'ascii', 'prodigy'],
    descriptionEn: '2400-baud phosphor dial-up bulletin board system with ANSI menus.',
    descriptionFa: 'تابلوی اعلانات مودمی ۲۴۰۰ باد با منوی متنی و رنگ فسفری CRT.',
    approxBytesKB: 12.4,
  },
  {
    id: 'cern93',
    url: 'http://info.cern.ch',
    title: 'CERN WorldWideWeb (1993)',
    titleFa: 'نخستین وب‌سایت دنیا — CERN (۱۹۹۳)',
    year: '1993',
    eraHint: '3.1',
    keywords: ['cern', 'www', 'worldwideweb', 'tim', 'berners', 'hypertext', '1991', '1993', 'mosaic'],
    descriptionEn: 'The birth of hypertext — CERN’s original WorldWideWeb project directory.',
    descriptionFa: 'زادگاه ابرمتن؛ نخستین فهرست رسمی پروژه WorldWideWeb در سرن.',
    approxBytesKB: 8.2,
  },
  {
    id: 'yahoo98',
    url: 'http://www.yahoo.com',
    title: 'Yahoo! Web Directory (1998)',
    titleFa: 'دایرکتوری کلاسیک یاهو! (۱۹۹۸)',
    year: '1998',
    eraHint: '95',
    keywords: ['yahoo', 'portal', 'directory', 'news', 'search', '98', '1998', 'mail'],
    descriptionEn: 'Dense 14-category 1998 Yahoo! directory, news ticker & classic search.',
    descriptionFa: 'فهرست ۱۴‌گانه نوستالژیک یاهو! در سال ۱۹۹۸ با جستجو و اخبار روز.',
    approxBytesKB: 42.6,
  },
  {
    id: 'geocities99',
    url: 'http://www.geocities.com/SiliconValley/98',
    title: 'GeoCities SiliconValley/98 (1999)',
    titleFa: 'سایت شخصی ژئوسیتیز (۱۹۹۹)',
    year: '1999',
    eraHint: '95',
    keywords: ['geocities', 'siliconvalley', 'marquee', 'guestbook', 'under construction', '1999'],
    descriptionEn: 'Personal 90s homepage complete with hit counter, marquee & Under Construction.',
    descriptionFa: 'وب‌سایت شخصی دهه ۹۰ با شمارنده بازدید، متن متحرک و نشانگر در دست ساخت.',
    approxBytesKB: 64.8,
  },
  {
    id: 'google03',
    url: 'http://www.google.com',
    title: 'Google Search (2003)',
    titleFa: 'موتور جستجوی گوگل (۲۰۰۳)',
    year: '2003',
    eraHint: 'xp',
    keywords: ['google', 'search', 'lucky', 'pagerank', '2003', '2004', 'xp'],
    descriptionEn: 'Crisp early-2000s beveled Google Search with I’m Feeling Lucky.',
    descriptionFa: 'صفحه جستجوی ساده و کلاسیک گوگل در سال ۲۰۰۳ همراه با I’m Feeling Lucky.',
    approxBytesKB: 18.9,
  },
  {
    id: 'hotmail02',
    url: 'http://www.hotmail.com',
    title: 'MSN Hotmail (2002)',
    titleFa: 'صندوق ایمیل هات‌میل (۲۰۰۲)',
    year: '2002',
    eraHint: 'xp',
    keywords: ['hotmail', 'msn', 'mail', 'email', 'inbox', '2002', '2004'],
    descriptionEn: 'Classic 2 MB inbox with early-2000s chain mails and attachments.',
    descriptionFa: 'اینباکس معروف ۲ مگابایتی هات‌میل با ایمیل‌های نوستالژیک دهه ۸۰ شمسی.',
    approxBytesKB: 39.4,
  },
  {
    id: 'download04',
    url: 'http://www.download.com',
    title: 'CNET Download.com (2004)',
    titleFa: 'مرکز دانلود Download.com (۲۰۰۴)',
    year: '2004',
    eraHint: 'xp',
    keywords: ['download', 'cnet', 'winamp', 'winrar', 'shareware', 'freeware', '2004', 'software'],
    descriptionEn: 'Essential 2004 shareware hub featuring Winamp, archives & retro utilities.',
    descriptionFa: 'مرجع دانلود نرم‌افزارهای کلاسیک مثل Winamp، آرشیوها و ابزارهای رایگان.',
    approxBytesKB: 56.2,
  },
];

export const EASTER_EGG_URLS: Array<{
  url: string;
  title: string;
  siteId: ClassicSiteId;
  desc: string;
}> = [
  {
    url: 'about:mozilla',
    title: 'The Book of Mozilla',
    siteId: 'about_mozilla',
    desc: 'Classic crimson Netscape / Mozilla easter egg verse.',
  },
  {
    url: 'about:blank',
    title: 'about:blank',
    siteId: 'about_blank',
    desc: 'Empty blank browser document.',
  },
];

export function getDefaultHomeUrl(era: ClassicEraId): string {
  switch (era) {
    case '1.0':
      return 'bbs://compuserve.1985';
    case '3.1':
      return 'http://info.cern.ch';
    case '95':
      return 'http://www.yahoo.com';
    case 'xp':
    default:
      return 'http://www.google.com';
  }
}

export function getDefaultBookmarks(): BrowserBookmark[] {
  return [
    { id: 'bm-bbs', title: 'CompuServe BBS (1985)', url: 'bbs://compuserve.1985', eraHint: '1.0' },
    { id: 'bm-cern', title: 'CERN WWW (1993)', url: 'http://info.cern.ch', eraHint: '3.1' },
    { id: 'bm-yahoo', title: 'Yahoo! Portal (1998)', url: 'http://www.yahoo.com', eraHint: '95' },
    {
      id: 'bm-geo',
      title: 'GeoCities SiliconValley',
      url: 'http://www.geocities.com/SiliconValley/98',
      eraHint: '95',
    },
    { id: 'bm-google', title: 'Google (2003)', url: 'http://www.google.com', eraHint: 'xp' },
    { id: 'bm-hotmail', title: 'MSN Hotmail (2002)', url: 'http://www.hotmail.com', eraHint: 'xp' },
    { id: 'bm-download', title: 'Download.com (2004)', url: 'http://www.download.com', eraHint: 'xp' },
    { id: 'bm-mozilla', title: 'about:mozilla', url: 'about:mozilla', eraHint: 'all' },
  ];
}

export function getSiteMetaById(id: ClassicSiteId): ClassicSiteMeta | undefined {
  return CLASSIC_SITES_CATALOG.find((s) => s.id === id);
}

export function resolveClassicUrl(
  rawInput: string,
): { url: string; siteId: ClassicSiteId; query?: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { url: 'about:blank', siteId: 'about_blank' };
  }
  const lower = trimmed.toLowerCase();

  if (lower === 'about:blank') return { url: 'about:blank', siteId: 'about_blank' };
  if (lower === 'about:mozilla') return { url: 'about:mozilla', siteId: 'about_mozilla' };

  // Extract optional search query (?q=...)
  let extractedQuery: string | undefined;
  const qMatch = /[?&]q=([^&]+)/i.exec(trimmed);
  if (qMatch) {
    try {
      extractedQuery = decodeURIComponent(qMatch[1].replace(/\+/g, ' '));
    } catch {
      extractedQuery = qMatch[1];
    }
  }

  if (
    lower.includes('compuserve') ||
    lower.startsWith('bbs://') ||
    lower === 'bbs' ||
    lower.includes('bbs.1985')
  ) {
    const normalized = lower.startsWith('bbs://') ? trimmed : 'bbs://compuserve.1985';
    return { url: normalized, siteId: 'bbs85' };
  }
  if (lower.includes('cern.ch') || lower === 'cern' || lower === 'www.cern.ch') {
    const subMatch = /info\.cern\.ch(\/[^?#]*)/i.exec(trimmed);
    const sub = subMatch && subMatch[1] !== '/' ? subMatch[1] : '';
    return { url: `http://info.cern.ch${sub}`, siteId: 'cern93' };
  }
  if (lower.includes('geocities') || lower.includes('siliconvalley')) {
    const subMatch = /geocities\.com(\/[^?#]*)/i.exec(trimmed);
    const sub = subMatch && subMatch[1] !== '/' ? subMatch[1] : '/SiliconValley/98';
    return { url: `http://www.geocities.com${sub}`, siteId: 'geocities99' };
  }
  if (lower.includes('hotmail') || lower.includes('msn.com')) {
    return { url: 'http://www.hotmail.com', siteId: 'hotmail02' };
  }
  if (lower.includes('download.com') || lower.includes('cnet') || lower === 'download') {
    return { url: 'http://www.download.com', siteId: 'download04', query: extractedQuery };
  }
  if (lower.includes('yahoo')) {
    const catMatch = /yahoo\.com(\/cat\/[a-z0-9-]+)/i.exec(trimmed);
    if (catMatch) {
      return { url: `http://www.yahoo.com${catMatch[1].toLowerCase()}`, siteId: 'yahoo98' };
    }
    if (lower.includes('/search') || extractedQuery) {
      const qs = extractedQuery ? `?q=${encodeURIComponent(extractedQuery)}` : '';
      return {
        url: `http://www.yahoo.com/search${qs}`,
        siteId: 'yahoo98',
        query: extractedQuery,
      };
    }
    return { url: 'http://www.yahoo.com', siteId: 'yahoo98', query: extractedQuery };
  }
  if (lower.includes('google')) {
    if (lower.includes('/images')) {
      return { url: 'http://www.google.com/images', siteId: 'google03' };
    }
    if (lower.includes('/cached')) {
      const targetMatch = /[?&]target=([^&]+)/i.exec(trimmed);
      const qs = targetMatch ? `?target=${targetMatch[1]}` : '';
      return { url: `http://www.google.com/cached${qs}`, siteId: 'google03' };
    }
    if (lower.includes('/search') || extractedQuery) {
      const qs = extractedQuery ? `?q=${encodeURIComponent(extractedQuery)}` : '';
      return { url: `http://www.google.com/search${qs}`, siteId: 'google03', query: extractedQuery };
    }
    return { url: 'http://www.google.com', siteId: 'google03', query: extractedQuery };
  }

  // Unknown address -> authentic IE6 DNS Error page
  const normalized = /^https?:\/\/|^bbs:\/\/|^about:/i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;
  return { url: normalized, siteId: 'dns_error' };
}

export function filterAutocompleteSuggestions(input: string): Array<{
  url: string;
  title: string;
  badge: string;
}> {
  const q = input.trim().toLowerCase();
  const base = [
    ...CLASSIC_SITES_CATALOG.map((s) => ({
      url: s.url,
      title: s.title,
      badge: s.year,
      haystack: `${s.url} ${s.title} ${s.keywords.join(' ')}`.toLowerCase(),
    })),
    ...EASTER_EGG_URLS.map((e) => ({
      url: e.url,
      title: e.title,
      badge: 'Easter Egg',
      haystack: `${e.url} ${e.title} ${e.desc}`.toLowerCase(),
    })),
  ];

  if (!q) {
    return base.map(({ url, title, badge }) => ({ url, title, badge }));
  }

  return base
    .filter((item) => item.haystack.includes(q))
    .map(({ url, title, badge }) => ({ url, title, badge }));
}

export function generatePeriodHtmlSource(siteId: ClassicSiteId, url: string): string {
  switch (siteId) {
    case 'bbs85':
      return [
        ';; =====================================================',
        ';; COMPUSERVE INFORMATION SERVICE  —  ANSI / VT100 NODE',
        ';; LINE: COM1  2400,N,8,1   MODEM: HAYES SMARTMODEM 2400',
        ';; =====================================================',
        'ATZ',
        'OK',
        'ATDT 555-0198',
        'CONNECT 2400',
        '',
        '[ESC][2J[ESC][1;36m',
        '  +------------------------------------------+',
        '  |  WELCOME TO COMPUSERVE  (1985 ARCHIVE)   |',
        '  +------------------------------------------+',
        '  [1] Computing & MS-DOS Forums',
        '  [2] Electronic Mail (CB Simulator)',
        '  [3] Download Library (1200/2400 baud XMODEM)',
        '  [4] Press G to Disconnect (ATH0)',
        '',
        'NO HTML — HYPERTEXT WOULD NOT ARRIVE UNTIL 1991.',
      ].join('\n');

    case 'cern93': {
      const l = url.toLowerCase();
      if (l.includes('/history')) {
        return [
          '<HEADER><TITLE>History to Date -- W3 Project</TITLE></HEADER>',
          '<BODY>',
          '<H1>History to Date (1989-1993)</H1>',
          '<!-- Sticker on CERN NeXTcube: "This machine is a server. DO NOT POWER IT DOWN!!" -->',
          '<UL>',
          '<LI>March 1989: Information Management Proposal</LI>',
          '<LI>December 1990: First server online on NeXTcube</LI>',
          '<LI>April 1993: Public domain release at CERN</LI>',
          '</UL>',
          '</BODY>',
        ].join('\n');
      }
      if (l.includes('/technical')) {
        return [
          '<HEADER><TITLE>Technical Details -- HTTP/0.9</TITLE></HEADER>',
          '<BODY>',
          '<H1>Technical Details</H1>',
          '<PRE>GET /hypermedia HTTP/0.9</PRE>',
          '<P>The original HTML 1.0 draft contained only 18 tags.</P>',
          '</BODY>',
        ].join('\n');
      }
      if (l.includes('/people')) {
        return [
          '<HEADER><TITLE>People -- W3 Project</TITLE></HEADER>',
          '<BODY>',
          '<H1>People involved in the WorldWideWeb project</H1>',
          '<UL><LI>Tim Berners-Lee</LI><LI>Robert Cailliau</LI><LI>Nicola Pellow</LI></UL>',
          '</BODY>',
        ].join('\n');
      }
      return [
        '<HEADER>',
        '<TITLE>The World Wide Web project</TITLE>',
        '<NEXTID N="55">',
        `<!-- Requested: ${url} -->`,
        '</HEADER>',
        '<BODY>',
        '<H1>World Wide Web</H1>',
        'The WorldWideWeb (W3) is a wide-area',
        '<A NAME=0 HREF="/hypermedia">hypermedia</A>',
        'information retrieval initiative aiming to give universal',
        'access to a large universe of documents.',
        '<DL>',
        '<DT><A HREF="/hypermedia">What is HyperText?</A>',
        '<DT><A HREF="/technical">Technical Details</A>',
        '<DT><A HREF="/history">History to Date</A>',
        '<DT><A HREF="/people">People at CERN</A>',
        '</DL>',
        '<!-- Served by CERN HTTPd 0.1 on NeXTcube -->',
        '</BODY>',
      ].join('\n');
    }

    case 'yahoo98':
      return [
        '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2 Final//EN">',
        '<html>',
        '<head>',
        '  <title>Yahoo!</title>',
        '  <meta name="GENERATOR" content="Yahoo! Static Directory Engine 1998">',
        `  <!-- Source URL: ${url} -->`,
        '</head>',
        '<body bgcolor="#FFFFFF" link="#0000CC" vlink="#660099">',
        '  <center>',
        '    <img src="yahoo_logo_1998.gif" width="234" height="58" alt="Yahoo!">',
        '    <form action="http://search.yahoo.com/bin/search">',
        '      <input size="30" name="p"> <input type="submit" value="Search">',
        '    </form>',
        '  </center>',
        '  <table border="0" cellpadding="4" cellspacing="0" width="600" align="center">',
        '    <tr>',
        '      <td valign="top"><font face="Arial, Helvetica" size="2">',
        '        <b><a href="/Arts/">Arts &amp; Humanities</a></b><br>',
        '        <b><a href="/Computers/">Computers &amp; Internet</a></b><br>',
        '        <b><a href="/Entertainment/">Entertainment</a></b>',
        '      </font></td>',
        '      <td valign="top"><font face="Arial, Helvetica" size="2">',
        '        <b><a href="/News/">News &amp; Media</a></b><br>',
        '        <b><a href="/Science/">Science</a></b><br>',
        '        <b><a href="/Society/">Society &amp; Culture</a></b>',
        '      </font></td>',
        '    </tr>',
        '  </table>',
        '</body>',
        '</html>',
      ].join('\n');

    case 'geocities99':
      return [
        '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2 Final//EN">',
        '<html>',
        '<head>',
        '  <title>~* WELCOME TO SILICONVALLEY/98 *~</title>',
        '  <meta name="GENERATOR" content="Microsoft FrontPage 4.0">',
        '  <bgsound src="cyber_dreams.mid" loop="infinite">',
        '</head>',
        '<body bgcolor="#000028" text="#00FFCC" link="#FFFF00">',
        '  <center>',
        '    <marquee bgcolor="#000080" behavior="scroll">',
        '      *** UNDER CONSTRUCTION — SIGN MY 1999 GUESTBOOK!! ***',
        '    </marquee>',
        '    <font face="Comic Sans MS, Arial" size="5">',
        '      Welcome to Cyber\'s 1999 Page!',
        '    </font>',
        '    <table border="3" cellpadding="6" bordercolor="#FF00FF">',
        '      <tr><td>Best viewed in <b>800x600</b> with Netscape 4.0 or IE 5!</td></tr>',
        '    </table>',
        '    <p>Visitor Counter: <img src="led_counter.cgi" alt="0019991"></p>',
        '    <!-- WebRing Navigation + Guestbook Form -->',
        '  </center>',
        '</body>',
        '</html>',
      ].join('\n');

    case 'google03':
      return [
        '<html>',
        '<head>',
        '  <meta http-equiv="content-type" content="text/html; charset=ISO-8859-1">',
        '  <title>Google</title>',
        '  <style>body,td,a,p,.h{font-family:arial,sans-serif;}</style>',
        '</head>',
        '<body bgcolor="#ffffff" text="#000000" link="#0000cc" vlink="#551a8b">',
        '  <center>',
        '    <img src="/images/logo_2003.gif" width="276" height="110" alt="Google">',
        '    <form action="/search" name="f">',
        '      <input maxLength="256" size="55" name="q" value=""><br>',
        '      <input type="submit" value="Google Search" name="btnG">',
        '      <input type="submit" value="I\'m Feeling Lucky" name="btnI">',
        '    </form>',
        '    <font size="-2">Searching 3,307,998,701 web pages</font>',
        '  </center>',
        '</body>',
        '</html>',
      ].join('\n');

    case 'hotmail02':
      return [
        '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.0 Transitional//EN">',
        '<html>',
        '<head>',
        '  <title>MSN Hotmail - Inbox (2.0 MB Storage)</title>',
        '  <meta name="DESCRIPTION" content="Free Web-based E-mail by Microsoft">',
        '</head>',
        '<body bgcolor="#336699" leftmargin="0" topmargin="0">',
        '  <table width="100%" cellpadding="2" cellspacing="0" bgcolor="#FFFFFF">',
        '    <tr bgcolor="#DBEAF5">',
        '      <td><b>From</b></td><td><b>Subject</b></td><td><b>Date</b></td>',
        '    </tr>',
        '    <tr>',
        '      <td>Friend_98</td><td>FW: FW: RE: Funny Cat PowerPoint.pps!</td><td>Today</td>',
        '    </tr>',
        '    <tr>',
        '      <td>Hotmail Staff</td><td>Your 2 MB Inbox is 89% Full</td><td>Yesterday</td>',
        '    </tr>',
        '  </table>',
        '</body>',
        '</html>',
      ].join('\n');

    case 'download04':
      return [
        '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">',
        '<html>',
        '<head>',
        '  <title>Free Downloads &amp; Software Reviews - CNET Download.com</title>',
        '  <meta name="GENERATOR" content="CNET Publishing Engine 2004">',
        '</head>',
        '<body bgcolor="#EEEEEE" text="#222222">',
        '  <table width="760" align="center" bgcolor="#FFFFFF" border="1" bordercolor="#CCCCCC">',
        '    <tr><td bgcolor="#264D73"><font color="#FFFFFF"><b>DOWNLOAD.COM</b></font></td></tr>',
        '    <tr><td>',
        '      <h3>Most Popular Downloads (2004)</h3>',
        '      <ul>',
        '        <li><b>Winamp 5.0 Full</b> — Freeware — 4.1 MB (It really whips...)</li>',
        '        <li><b>Retro Archiver 3.4</b> — 40-Day Trial — 980 KB</li>',
        '        <li><b>Windows 98 Plus! Screensaver Pack</b> — 1.8 MB</li>',
        '      </ul>',
        '    </td></tr>',
        '  </table>',
        '</body>',
        '</html>',
      ].join('\n');

    case 'about_mozilla':
      return [
        '<html>',
        '<head><title>The Book of Mozilla, 7:15</title></head>',
        '<body bgcolor="#800000" text="#FFFFFF">',
        '  <p style="font-family:Georgia,serif; font-style:italic; font-size:20px;">',
        '    And so at last the beast fell and the unbelievers rejoiced.',
        '    But all was not lost, for from the ash rose a great bird.',
        '  </p>',
        '  <p align="right">from <b>The Book of Mozilla,</b> 7:15</p>',
        '</body>',
        '</html>',
      ].join('\n');

    case 'about_blank':
      return '<html><head></head><body></body></html>';

    case 'dns_error':
    default:
      return [
        '<!-- INTERNET EXPLORER 6.0 BUILT-IN ERROR RESOURCE -->',
        '<!-- res://C:\\WINDOWS\\system32\\shdoclc.dll/dnserror.htm -->',
        '<html>',
        '<head><title>Cannot find server</title></head>',
        '<body bgcolor="#FFFFFF" text="#000000">',
        '  <h1>The page cannot be displayed</h1>',
        `  <p>Requested URL: ${url}</p>`,
        '  <p>Cannot find server or DNS Error<br>Internet Explorer</p>',
        '</body>',
        '</html>',
      ].join('\n');
  }
}
