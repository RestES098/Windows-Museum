import type { EraId } from '../kernel/types';

export type GuideAction =
  | 'bios'
  | 'browser'
  | 'setup'
  | 'lock'
  | 'degauss'
  | 'explorer'
  | 'screensaver'
  | 'minesweeper'
  | 'floppy'
  | 'defrag'
  | 'yahoo'
  | 'cdburner'
  | 'archive'
  | 'shutdown'
  | 'personalize'
  | 'rover'
  | 'winamp'
  | 'flip3d'
  | 'aero-peek'
  | 'gadgets'
  | 'sticky-keys'
  | 'taskmgr';

export interface GuideMission {
  id: string;
  title: { en: string; fa: string };
  desc: { en: string; fa: string };
  spotlightId: string;
  action: GuideAction;
  achievementId?: string;
}

export interface EraGuideSpec {
  era: EraId;
  personaTitle: { en: string; fa: string };
  thenVsNow: { en: string; fa: string };
  missions: GuideMission[];
}

export const ERA_GUIDES: Record<EraId, EraGuideSpec> = {
  '1.0': {
    era: '1.0',
    personaTitle: { en: 'Did You Know? (1985 Edition)', fa: 'آیا می‌دانستید؟ (نسخه ۱۹۸۵)' },
    thenVsNow: {
      en: 'Then vs. Now: Windows 1.0 ran in 256 KB of RAM and couldn’t overlap windows—a single 4K browser tab today uses 1,000× more memory!',
      fa: 'دیروز در برابر امروز: ویندوز ۱.۰ با فقط ۲۵۶ کیلوبایت رم اجرا می‌شد و پنجره‌ها روی هم قرار نمی‌گرفتند؛ امروز یک تب مرورگر ۱۰۰۰ برابر آن رم می‌گیرد!',
    },
    missions: [
      {
        id: '1-bios',
        title: { en: 'Enter 1990s Blue/Yellow BIOS', fa: 'ورود به تنظیمات BIOS کلاسیک' },
        desc: { en: 'Inspect CPU clock & CRT settings via ChronoDock BIOS.', fa: 'تغییر سرعت پردازنده و تنظیمات CRT از دکمه BIOS.' },
        spotlightId: 'dock-bios',
        action: 'bios',
        achievementId: 'bios-hacker',
      },
      {
        id: '1-browser',
        title: { en: 'Visit the 1991 First Web Page', fa: 'بازدید از اولین صفحه وب ۱۹۹۱' },
        desc: { en: 'Open Mosaic Web Viewer to explore info.cern.ch.', fa: 'مرورگر Mosaic را باز کنید و صفحه CERN را ببینید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: '1-setup',
        title: { en: 'Launch Text-Mode DOS Setup', fa: 'اجرای نصب متنی ویندوز' },
        desc: { en: 'Experience floppy disk installation prompts.', fa: 'از دکمه Setup نصب آبی‌رنگ داس را امتحان کنید.' },
        spotlightId: 'dock-setup',
        action: 'setup',
        achievementId: 'os-installer',
      },
      {
        id: '1-lock',
        title: { en: 'Test the DOS Terminal Lock', fa: 'آزمایش صفحه قفل متنی (Alt+L)' },
        desc: { en: 'Press Alt+L to see the classic monochrome password prompt.', fa: 'صفحه قفل سیاه‌وسفید داس را آزمایش کنید.' },
        spotlightId: 'dock-guide',
        action: 'lock',
      },
      {
        id: '1-degauss',
        title: { en: 'Press CRT DEGAUSS Button', fa: 'فشار دادن دکمه DEGAUSS مانیتور' },
        desc: { en: 'Trigger a magnetic CRT monitor degauss wobble!', fa: 'لرزش مغناطیسی و تغییر رنگ لحظه‌ای CRT را ببینید.' },
        spotlightId: 'bezel-degauss',
        action: 'degauss',
        achievementId: 'crt-purist',
      },
    ],
  },
  '3.1': {
    era: '3.1',
    personaTitle: { en: 'Program Manager Tip of the Day', fa: 'نکته روز ویندوز ۳.۱' },
    thenVsNow: {
      en: 'Then vs. Now: Windows 3.1 shipped on six 1.44 MB floppy disks (~8 MB total)—smaller than two smartphone photos today!',
      fa: 'دیروز در برابر امروز: کل ویندوز ۳.۱ روی ۶ فلاپی ۱.۴۴ مگابایتی (حدود ۸ مگابایت) عرضه می‌شد؛ یعنی کمتر از حجم دو عکس گوشی امروزی!',
    },
    missions: [
      {
        id: '31-winfile',
        title: { en: 'Explore WINFILE Split Pane', fa: 'گشودن File Manager دو ستونه' },
        desc: { en: 'Open File Manager and browse shared Time-Travel C:\\ files.', fa: 'وارد File Manager شوید و فایل‌های C:\\ را ببینید.' },
        spotlightId: 'start-btn',
        action: 'explorer',
      },
      {
        id: '31-pipes',
        title: { en: 'Watch 3D Pipes Screensaver', fa: 'تماشای محافظ صفحه لوله‌های سه‌بعدی' },
        desc: { en: 'Launch 3D Pipes and spot the rare Teapot Easter egg!', fa: 'محافظ صفحه لوله‌های سه‌بعدی را ببینید و قوری مخفی را پیدا کنید!' },
        spotlightId: 'dock-guide',
        action: 'screensaver',
      },
      {
        id: '31-mines',
        title: { en: 'Sweep Mines in Minesweeper', fa: 'بازی کلاسیک مین‌روب (Minesweeper)' },
        desc: { en: 'Flag a mine with right-click for the Minesweeper Tactician badge.', fa: 'بازی مین‌روب را باز کنید و یک پرچم قرمز بگذارید.' },
        spotlightId: 'start-btn',
        action: 'minesweeper',
        achievementId: 'minesweeper-tactician',
      },
      {
        id: '31-bios',
        title: { en: 'Tweak CMOS Settings in BIOS', fa: 'تنظیمات CMOS در بایوس' },
        desc: { en: 'Open BIOS and switch CPU clock speed.', fa: 'وارد BIOS شوید و فرکانس پردازنده را تغییر دهید.' },
        spotlightId: 'dock-bios',
        action: 'bios',
        achievementId: 'bios-hacker',
      },
      {
        id: '31-browser',
        title: { en: 'Surf Netscape 1994 & CERN', fa: 'گشت‌وگذار در نت‌اسکیپ ۱۹۹۴' },
        desc: { en: 'Launch Netscape Navigator from the Start Menu.', fa: 'مرورگر کلاسیک Netscape را باز کنید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
    ],
  },
  '95': {
    era: '95',
    personaTitle: { en: 'Windows 98 — Did You Know?', fa: 'آیا می‌دانستید؟ (نوستالژی ویندوز ۹۸)' },
    thenVsNow: {
      en: 'Then vs. Now: Downloading one 4 MB MP3 over a 56k dial-up modem took 12–15 minutes—unless someone picked up the house phone!',
      fa: 'دیروز در برابر امروز: دانلود یک فایل MP3 چهار مگابایتی با مودم دایل‌آپ حدود ۱۵ دقیقه طول می‌کشید—به شرطی که کسی تلفن خانه را برندارد!',
    },
    missions: [
      {
        id: '95-floppy',
        title: { en: 'Test 1.44 MB Floppy Drive (A:\\)', fa: 'صدای فلاپی‌درایو ۱.۴۴ مگابایتی (A:\\)' },
        desc: { en: 'Mount a virtual 1.44 MB floppy & hear the stepper motor rattle.', fa: 'فلاپی ۱.۴۴ مگابایتی را وارد کنید و صدای تق‌تق مکانیکی آن را بشنوید!' },
        spotlightId: 'start-btn',
        action: 'floppy',
      },
      {
        id: '95-defrag',
        title: { en: 'Watch Disk Defrag Mosaic', fa: 'تماشای چیدمان رنگی دیفراگ هارد' },
        desc: { en: 'Run Disk Defragmenter and watch the colored cluster mosaic.', fa: 'برنامه Disk Defragmenter را اجرا کنید و مربع‌های رنگی را ببینید.' },
        spotlightId: 'start-btn',
        action: 'defrag',
        achievementId: 'defrag-zen',
      },
      {
        id: '95-yahoo',
        title: { en: 'Send a BUZZ!!! in Yahoo! Messenger', fa: 'ارسال لرزش BUZZ در یاهو مسنجر' },
        desc: { en: 'Open Yahoo! Messenger, pick a buddy, and smash BUZZ!!!', fa: 'یاهو مسنجر را باز کنید، یک دوست را انتخاب کنید و دکمه BUZZ را بزنید!' },
        spotlightId: 'start-btn',
        action: 'yahoo',
        achievementId: 'buzz-master',
      },
      {
        id: '95-cdburner',
        title: { en: 'Burn a Mixtape in CD Burning ROM', fa: 'رایت یک سی‌دی آهنگ در CD Burning ROM' },
        desc: { en: 'Open CD Burning ROM, queue nostalgic tracks & burn at 52x.', fa: 'برنامه رایت سی‌دی را باز کنید و دیسک خود را رایت کنید.' },
        spotlightId: 'start-btn',
        action: 'cdburner',
        achievementId: 'mixtape-burner',
      },
      {
        id: '95-trial',
        title: { en: 'Dismiss the 40-Day Archive Trial', fa: 'بستن خطای همیشگی آزمون ۴۰ روزه' },
        desc: { en: 'Open Project_Backup_Final_v9.rar for the 40-day reminder!', fa: 'فایل .rar را باز کنید و پیام آزمون ۴۰ روزه را ببینید!' },
        spotlightId: 'start-btn',
        action: 'archive',
        achievementId: 'forever-trial',
      },
      {
        id: '95-orange',
        title: { en: 'See "Safe to Turn Off" Shutdown Screen', fa: 'دیدن صفحه نارنجی خاموش کردن ویندوز ۹۸' },
        desc: { en: 'Open Shut Down dialog to see the iconic orange screen.', fa: 'گزینه Shut Down را بزنید تا صفحه نارنجی کلاسیک بیاید.' },
        spotlightId: 'start-btn',
        action: 'shutdown',
        achievementId: 'safe-turn-off',
      },
    ],
  },
  xp: {
    era: 'xp',
    personaTitle: { en: 'Windows XP Tour with Rover', fa: 'تور راهنمای ویندوز XP با رووِر' },
    thenVsNow: {
      en: 'Then vs. Now: Most Windows XP PCs ran with 256 MB of RAM and 40 GB hard drives—today a single AAA game needs 400× more space!',
      fa: 'دیروز در برابر امروز: بیشتر کامپیوترهای ویندوز XP فقط ۲۵۶ مگابایت رم و هارد ۴۰ گیگابایتی داشتند—امروز یک بازی جدید ۴۰۰ برابر آن فضا می‌خواهد!',
    },
    missions: [
      {
        id: 'xp-rover',
        title: { en: 'Meet Talking Dog Rover in My Computer', fa: 'ملاقات با سگ سخنگوی Rover در My Computer' },
        desc: { en: 'Open My Computer to chat with Rover, do tricks & search VFS files!', fa: 'My Computer را باز کنید تا با سگ زرد XP حرف بزنید و فایل‌ها را جستجو کنید!' },
        spotlightId: 'start-btn',
        action: 'rover',
        achievementId: 'file-historian',
      },
      {
        id: 'xp-theme',
        title: { en: 'Switch Luna to Olive Green or Silver', fa: 'تغییر تم لونا به سبز زیتونی یا نقره‌ای' },
        desc: { en: 'Open Display Properties → Appearance to switch themes live!', fa: 'در Display Properties تم Olive Green یا Silver را انتخاب کنید.' },
        spotlightId: 'start-btn',
        action: 'personalize',
        achievementId: 'theme-nostalgist',
      },
      {
        id: 'xp-winamp',
        title: { en: 'Play Music in Winamp + Sound Museum', fa: 'پخش موزیک در Winamp و موزه صداها' },
        desc: { en: 'Launch Winamp and test classic chimes in its Sound Museum tab.', fa: 'برنامه Winamp را باز کنید و افکت‌های قدیمی را در موزه صدا بشنوید.' },
        spotlightId: 'start-btn',
        action: 'winamp',
      },
      {
        id: 'xp-browser',
        title: { en: 'Browse Google 2003 & MySpace in IE 6', fa: 'گشت‌وگذار در گوگل ۲۰۰۳ و MySpace با IE6' },
        desc: { en: 'Open Internet Explorer 6 and try 2004 Toolbar Chaos!', fa: 'مرورگر IE6 را باز کنید و صفحه گوگل ۲۰۰۳ و نوارهای شلوغ ۲۰۰۴ را ببینید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: 'xp-yahoo',
        title: { en: 'BUZZ!!! a Friend on Yahoo! Messenger', fa: 'فرستادن BUZZ!!! در یاهو مسنجر' },
        desc: { en: 'Open Yahoo! Messenger and rattle the chat window.', fa: 'یاهو مسنجر را باز کنید و پنجره چت را با BUZZ بلرزانید!' },
        spotlightId: 'start-btn',
        action: 'yahoo',
        achievementId: 'buzz-master',
      },
      {
        id: 'xp-lock',
        title: { en: 'Visit Blue Welcome Lock Screen', fa: 'دیدن صفحه لاگین آبی ویندوز XP' },
        desc: { en: 'See your XP avatar on the iconic blue Welcome screen.', fa: 'صفحه خوش‌آمد آبی XP را با آواتار انتخابی خود ببینید.' },
        spotlightId: 'dock-profile',
        action: 'lock',
      },
    ],
  },
  vista: {
    era: 'vista',
    personaTitle: { en: 'Windows Vista Welcome Center', fa: 'مرکز خوش‌آمدگویی ویندوز ویستا' },
    thenVsNow: {
      en: 'Then vs. Now: Vista introduced GPU-composited Aero Glass & Sidebar Gadgets in 2007—many 512 MB PCs struggled until modern hardware arrived!',
      fa: 'دیروز در برابر امروز: ویستا در سال ۲۰۰۷ اولین بار افکت شیشه سه‌بعدی Aero و گجت‌های دسکتاپ را آورد که برای بسیاری از رم‌های ۵۱۲ مگابایتی آن زمان بسیار سنگین بود!',
    },
    missions: [
      {
        id: 'vista-flip3d',
        title: { en: 'Launch Flip 3D (Ctrl+Shift+Tab)', fa: 'اجرای نمای سه‌بعدی Flip 3D' },
        desc: { en: 'Open Windows Flip 3D glass window cascade.', fa: 'نمای سه‌بعدی پنجره‌های شیشه‌ای ویستا را ببینید.' },
        spotlightId: 'start-btn',
        action: 'flip3d',
      },
      {
        id: 'vista-tint',
        title: { en: 'Customize Aero Glass Tint', fa: 'تغییر رنگ و شفافیت شیشه Aero' },
        desc: { en: 'Open Personalize to pick Sky/Ruby/Leaf Aero Glass.', fa: 'رنگ شیشه‌های پنجره ویستا را در Personalize تغییر دهید.' },
        spotlightId: 'start-btn',
        action: 'personalize',
        achievementId: 'theme-nostalgist',
      },
      {
        id: 'vista-peek',
        title: { en: 'Try Aero Peek on Desktop', fa: 'آزمایش شفاف‌سازی Aero Peek' },
        desc: { en: 'Turn open windows into translucent glass wireframes!', fa: 'پنجره‌ها را به شیشه شفاف تبدیل کنید تا دسکتاپ دیده شود.' },
        spotlightId: 'start-btn',
        action: 'aero-peek',
        achievementId: 'aero-acrobat',
      },
      {
        id: 'vista-ie7',
        title: { en: 'Open Multi-Tab Aero IE7 (YouTube 2009)', fa: 'مرورگر تب‌دار IE7 و یوتیوب ۲۰۰۹' },
        desc: { en: 'Open IE7, open multiple tabs, and rate 5 stars on YouTube 2009!', fa: 'مرورگر شیشه‌ای IE7 را باز کنید و به ویدیوی ۲۰۰۹ امتیاز ۵ ستاره بدهید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: 'vista-gadgets',
        title: { en: 'Show Vista Desktop Gadgets', fa: 'نمایش گجت‌های دسکتاپ ویستا' },
        desc: { en: 'Reveal Clock, CPU Dial & Sticky Note gadgets on the right.', fa: 'گجت‌های ساعت، مصرف CPU و یادداشت را روی دسکتاپ ببینید.' },
        spotlightId: 'dock-guide',
        action: 'gadgets',
      },
    ],
  },
  '7': {
    era: '7',
    personaTitle: { en: 'Windows 7 Aero Experience Guide', fa: 'راهنمای تجربه ویندوز ۷' },
    thenVsNow: {
      en: 'Then vs. Now: Released in 2009, Windows 7 perfected Aero Glass, Jump Lists, and Snap—remaining beloved on millions of PCs for over a decade!',
      fa: 'دیروز در برابر امروز: ویندوز ۷ در سال ۲۰۰۹ اوج تعادل سرعت و زیبایی شیشه Aero بود و بیش از یک دهه سیستم‌عامل محبوب میلیون‌ها کاربر باقی ماند!',
    },
    missions: [
      {
        id: '7-peek-shake',
        title: { en: 'Trigger Aero Peek', fa: 'آزمایش شفاف‌سازی Aero Peek' },
        desc: { en: 'Turn all windows transparent (also try shaking a window titlebar!).', fa: 'تمام پنجره‌ها را شفاف کنید یا نوار عنوان یک پنجره را سریع تکان دهید!' },
        spotlightId: 'start-btn',
        action: 'aero-peek',
        achievementId: 'aero-acrobat',
      },
      {
        id: '7-browser',
        title: { en: 'Explore YouTube & Facebook 2009 in IE8', fa: 'بازدید از یوتیوب و فیسبوک ۲۰۰۹ در IE8' },
        desc: { en: 'Watch HyperCam 2 YouTube 2009 or send a Poke on Facebook 2009!', fa: 'در IE8 شیشه‌ای، یوتیوب ۲۰۰۹ یا دکمه Poke فیسبوک ۲۰۰۹ را ببینید!' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: '7-bubbles',
        title: { en: 'Preview Iridescent Aero Bubbles', fa: 'تماشای حباب‌های شفاف روی دسکتاپ' },
        desc: { en: 'Watch shimmering soap bubbles float right over your desktop!', fa: 'حباب‌های رنگین‌کمانی شفاف را روی دسکتاپ تماشا کنید.' },
        spotlightId: 'dock-guide',
        action: 'screensaver',
      },
      {
        id: '7-trial',
        title: { en: 'Open the Retro 40-Day .RAR Archive', fa: 'باز کردن فایل RAR و آزمون ۴۰ روزه' },
        desc: { en: 'Open Project_Backup_Final_v9.rar to see the 40-day popup!', fa: 'فایل فشرده را باز کنید تا پیام آزمون ۴۰ روزه ظاهر شود.' },
        spotlightId: 'start-btn',
        action: 'archive',
        achievementId: 'forever-trial',
      },
      {
        id: '7-lock',
        title: { en: 'Inspect Windows 7 Aero Lock Screen', fa: 'بررسی صفحه قفل ویندوز ۷' },
        desc: { en: 'See your custom avatar framed in frosted Aero Glass.', fa: 'صفحه قفل ویندوز ۷ را با آواتار شیشه‌ای خود ببینید.' },
        spotlightId: 'dock-profile',
        action: 'lock',
      },
    ],
  },
  '8': {
    era: '8',
    personaTitle: { en: 'Windows 8 Metro Start Tips', fa: 'راهنمای طراحی مترو ویندوز ۸' },
    thenVsNow: {
      en: 'Then vs. Now: In 2012 Microsoft bet boldly on touch-first flat Live Tiles—introducing the colorful Ribbon This PC and slide-up Lock Screen.',
      fa: 'دیروز در برابر امروز: در سال ۲۰۱۲ مایکروسافت با حذف شیشه و دکمه Start سنتی، طراحی تخت Metro و قفل صفحه کشویی را معرفی کرد.',
    },
    missions: [
      {
        id: '8-explorer',
        title: { en: 'Inspect the New Ribbon "This PC"', fa: 'بررسی نوار ریبون در This PC' },
        desc: { en: 'Open This PC and see how My Computer evolved into flat Ribbon UI.', fa: 'پنجره This PC را باز کنید و نوار ریبون تخت آن را ببینید.' },
        spotlightId: 'start-btn',
        action: 'explorer',
      },
      {
        id: '8-ie10',
        title: { en: 'Browse the 2012 Flat Metro IE10 Portal', fa: 'مشاهده پرتال مترو در IE10' },
        desc: { en: 'Open IE10 for full-bleed flat Metro tile news cards.', fa: 'مرورگر مترو IE10 را باز کنید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: '8-lock',
        title: { en: 'Swipe Up the Metro Lock Curtain', fa: 'بالا کشیدن پرده قفل صفحه مترو' },
        desc: { en: 'Open Lock Screen, then click or press Space to slide it up!', fa: 'صفحه قفل را باز کنید و با کلیک یا Space پرده را بالا ببرید.' },
        spotlightId: 'dock-guide',
        action: 'lock',
      },
      {
        id: '8-sticky',
        title: { en: 'Trigger 5× Shift Sticky Keys', fa: 'ایستر اگ بوق Sticky Keys' },
        desc: { en: 'Hear the classic PC speaker 3-tone Sticky Keys chirp (or tap Shift 5×)!', fa: 'صدای بوق سه‌گانه Sticky Keys و دیالوگ آن را ببینید!' },
        spotlightId: 'dock-guide',
        action: 'sticky-keys',
        achievementId: 'sticky-fingers',
      },
    ],
  },
  '10': {
    era: '10',
    personaTitle: { en: 'Windows 10 Tips & Action Center', fa: 'نکات و میان‌برهای ویندوز ۱۰' },
    thenVsNow: {
      en: 'Then vs. Now: Windows 10 brought back the Start Menu alongside Metro tiles, color-coded Folders in This PC, Dark Mode, and Microsoft Edge.',
      fa: 'دیروز در برابر امروز: ویندوز ۱۰ منوی استارت را برگرداند و پوشه‌های رنگی This PC، تم تاریک، مرکز اعلان‌ها و مرورگر Edge را اضافه کرد.',
    },
    missions: [
      {
        id: '10-thispc',
        title: { en: 'Open Color-Coded Folders in This PC', fa: 'مشاهده پوشه‌های رنگی ویندوز ۱۰' },
        desc: { en: 'Launch This PC to see Desktop, Documents, Downloads & Music.', fa: 'پنجره This PC را باز کنید و آیکون‌های رنگی پوشه‌ها را ببینید.' },
        spotlightId: 'start-btn',
        action: 'explorer',
      },
      {
        id: '10-dark',
        title: { en: 'Toggle Light / Dark Mode & Accent', fa: 'تغییر حالت تاریک و روشن (Dark Mode)' },
        desc: { en: 'Open Personalize to switch Dark Mode & accent colors live.', fa: 'تنظیمات Personalize را باز کنید و حالت Dark Mode را امتحان کنید.' },
        spotlightId: 'start-btn',
        action: 'personalize',
      },
      {
        id: '10-edge',
        title: { en: 'Jump Back via Edge Time Machine', fa: 'استفاده از ماشین زمان وب در Edge' },
        desc: { en: 'Open Microsoft Edge and visit any 1991–2009 retro website!', fa: 'مرورگر Edge را باز کنید و به سایت‌های تاریخی دهه ۹۰ برگردید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: '10-lock',
        title: { en: 'Explore Windows Spotlight Lock Screen', fa: 'دیدن قفل صفحه Spotlight ویندوز ۱۰' },
        desc: { en: 'Open Spotlight Lock Screen & hover the top-right badge.', fa: 'قفل صفحه Spotlight را باز کنید و نشان بالای تصویر را ببینید.' },
        spotlightId: 'dock-guide',
        action: 'lock',
      },
    ],
  },
  '11': {
    era: '11',
    personaTitle: { en: 'Windows 11 Fluent 2 Guide', fa: 'راهنمای ویندوز ۱۱ (Fluent 2)' },
    thenVsNow: {
      en: 'Then vs. Now: Four decades after 256 KB Windows 1.0, Windows 11 brings centered Mica docks, tabbed File Explorer, Snap Layouts & Windows Hello!',
      fa: 'دیروز در برابر امروز: چهار دهه پس از ویندوز ۱.۰ (۲۵۶ کیلوبایت رم)، ویندوز ۱۱ تسک‌بار وسط‌چین، اکسپلورر تب‌دار، چیدمان هوشمند و تشخیص چهره Windows Hello را به ارمغان آورد!',
    },
    missions: [
      {
        id: '11-tabs',
        title: { en: 'Test Fluent Tabbed File Explorer (+)', fa: 'تست تب‌های File Explorer ویندوز ۱۱' },
        desc: { en: 'Open This PC and click + New Tab in the Mica top strip!', fa: 'اکسپلورر This PC را باز کنید و روی دکمه + بالای پنجره کلیک کنید.' },
        spotlightId: 'start-btn',
        action: 'explorer',
      },
      {
        id: '11-hello',
        title: { en: 'Experience Windows Hello Face Unlock', fa: 'تجربه تشخیص چهره Windows Hello' },
        desc: { en: 'Watch the animated Windows Hello face scan sign you in!', fa: 'انیمیشن اسکن چهره Windows Hello را تماشا کنید!' },
        spotlightId: 'dock-guide',
        action: 'lock',
      },
      {
        id: '11-timemachine',
        title: { en: 'Launch Edge + Copilot Sidebar', fa: 'مرورگر Edge و نوار کناری Copilot' },
        desc: { en: 'Open Microsoft Edge and click Sidebar or browse retro sites!', fa: 'مرورگر Edge را باز کنید و نوار کناری Sidebar را امتحان کنید.' },
        spotlightId: 'start-btn',
        action: 'browser',
        achievementId: 'web-time-traveler',
      },
      {
        id: '11-taskmgr',
        title: { en: 'Open Live CPU Task Manager', fa: 'مشاهده نمودار زنده CPU در Task Manager' },
        desc: { en: 'Inspect live Performance sparklines in modern Task Manager.', fa: 'نمودار زنده پردازنده و برنامه‌های در حال اجرا را ببینید.' },
        spotlightId: 'dock-guide',
        action: 'taskmgr',
      },
    ],
  },
};
