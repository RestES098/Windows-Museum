/**
 * Phase 5A: Historically Accurate 9-Era Hardware, Device Manager (devmgmt.msc)
 * & Windows Experience Index (WEI) Registry.
 * Covers all 9 Windows eras including distinct Win 95 vs 98 SE and Win 8.0 vs 8.1 profiles.
 */
import type { EraId } from '../kernel/types';

export type DeviceCategoryId =
  | 'computer'
  | 'display'
  | 'sound'
  | 'network'
  | 'storage'
  | 'input'
  | 'system';

export interface DeviceNodeItem {
  id: string;
  name: string;
  vendor: string;
  driverVersion: string;
  driverDate: string;
  resource: string;
  statusEn: string;
  statusFa: string;
}

export interface DeviceCategoryGroup {
  id: DeviceCategoryId;
  labelEn: string;
  labelFa: string;
  devices: DeviceNodeItem[];
}

export interface WeiScoreBreakdown {
  cpu: number;
  ram: number;
  graphics: number;
  gaming: number;
  disk: number;
  scaleMax: number;
}

export interface EraHardwareProfile {
  key: string;
  era: EraId;
  osTitleEn: string;
  osTitleFa: string;
  build: string;
  releaseYear: string;
  arch: string;
  cpu: string;
  ram: string;
  gpu: string;
  display: string;
  audio: string;
  storage: string;
  network: string;
  chipset: string;
  bios: string;
  wei: WeiScoreBreakdown;
  categories: DeviceCategoryGroup[];
}

export function computeWeiBaseScore(wei: WeiScoreBreakdown): number {
  return Math.min(wei.cpu, wei.ram, wei.graphics, wei.gaming, wei.disk);
}

function makeCategories(spec: {
  acpi: string;
  gpu: string;
  gpuVendor: string;
  gpuVer: string;
  gpuDate: string;
  audio: string;
  audioVendor: string;
  audioVer: string;
  nic: string;
  nicVendor: string;
  nicVer: string;
  disk: string;
  diskVendor: string;
  diskVer: string;
  input: string;
  inputVer: string;
  sys: string;
  sysVer: string;
  date: string;
  irqGpu: string;
  irqAudio: string;
  irqNic: string;
}): DeviceCategoryGroup[] {
  const okEn = 'This device is working properly.';
  const okFa = 'این دستگاه بدون خطا و به‌درستی کار می‌کند.';
  return [
    {
      id: 'computer',
      labelEn: 'Computer',
      labelFa: 'رایانه (Computer)',
      devices: [
        {
          id: 'cpu-main',
          name: spec.acpi,
          vendor: 'Microsoft',
          driverVersion: spec.sysVer,
          driverDate: spec.date,
          resource: 'HAL / ACPI Bus 0',
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
    {
      id: 'display',
      labelEn: 'Display adapters',
      labelFa: 'کارت گرافیک (Display adapters)',
      devices: [
        {
          id: 'gpu-main',
          name: spec.gpu,
          vendor: spec.gpuVendor,
          driverVersion: spec.gpuVer,
          driverDate: spec.gpuDate,
          resource: spec.irqGpu,
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
    {
      id: 'sound',
      labelEn: 'Sound, video and game controllers',
      labelFa: 'کارت صدا و مالتی‌مدیا (Sound)',
      devices: [
        {
          id: 'audio-main',
          name: spec.audio,
          vendor: spec.audioVendor,
          driverVersion: spec.audioVer,
          driverDate: spec.date,
          resource: spec.irqAudio,
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
    {
      id: 'network',
      labelEn: 'Network adapters',
      labelFa: 'شبکه و مودم (Network)',
      devices: [
        {
          id: 'nic-main',
          name: spec.nic,
          vendor: spec.nicVendor,
          driverVersion: spec.nicVer,
          driverDate: spec.date,
          resource: spec.irqNic,
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
    {
      id: 'storage',
      labelEn: 'Disk drives',
      labelFa: 'درایوهای ذخیره‌سازی (Storage)',
      devices: [
        {
          id: 'disk-main',
          name: spec.disk,
          vendor: spec.diskVendor,
          driverVersion: spec.diskVer,
          driverDate: spec.date,
          resource: 'DMA Channel 2 / Controller 0',
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
    {
      id: 'input',
      labelEn: 'Keyboards & pointing devices',
      labelFa: 'صفحه‌کلید و ماوس (Input)',
      devices: [
        {
          id: 'input-main',
          name: spec.input,
          vendor: 'Microsoft',
          driverVersion: spec.inputVer,
          driverDate: spec.date,
          resource: 'IRQ 1 / IRQ 12',
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
    {
      id: 'system',
      labelEn: 'System devices',
      labelFa: 'دستگاه‌های سیستم (System)',
      devices: [
        {
          id: 'sys-main',
          name: spec.sys,
          vendor: 'Microsoft',
          driverVersion: spec.sysVer,
          driverDate: spec.date,
          resource: 'I/O 0x0040–0x00CF',
          statusEn: okEn,
          statusFa: okFa,
        },
      ],
    },
  ];
}

const PROFILES: Record<string, EraHardwareProfile> = {
  '1.0': {
    key: '1.0',
    era: '1.0',
    osTitleEn: 'Microsoft Windows 1.01',
    osTitleFa: 'مایکروسافت ویندوز ۱.۰۱',
    build: '1.01 (1985)',
    releaseYear: '1985',
    arch: '16-bit Real Mode',
    cpu: 'Intel 8088 @ 4.77 MHz',
    ram: '640 KB Conventional',
    gpu: 'IBM CGA / Hercules Mono',
    display: '640×200 (4-Color CGA)',
    audio: 'PC Speaker (8253 Timer)',
    storage: '20 MB Seagate ST-225 MFM',
    network: 'Hayes Smartmodem 2400',
    chipset: 'IBM XT 5160 Planar',
    bios: 'IBM ROM BIOS 1982',
    wei: { cpu: 1.0, ram: 1.0, graphics: 1.0, gaming: 1.0, disk: 1.0, scaleMax: 7.9 },
    categories: makeCategories({
      acpi: 'Standard IBM PC/XT 8088 System',
      gpu: 'IBM Color Graphics Adapter (CGA)',
      gpuVendor: 'IBM Corp.',
      gpuVer: '1.01.0.0',
      gpuDate: '1985-11-20',
      audio: 'Internal PC Speaker (8253 PIT)',
      audioVendor: 'Intel / IBM',
      audioVer: '1.0.0.0',
      nic: 'Hayes Smartmodem 2400 Baud COM1',
      nicVendor: 'Hayes Microcomputer',
      nicVer: '1.0.2.0',
      disk: 'Seagate ST-225 20MB MFM HDD',
      diskVendor: 'Seagate',
      diskVer: '1.01.85',
      input: 'IBM 83-Key XT Keyboard + Serial Mouse',
      inputVer: '1.0.1.0',
      sys: 'Intel 8259A Programmable Interrupt',
      sysVer: '1.01.0.0',
      date: '1985-11-20',
      irqGpu: 'I/O 0x03D0–0x03DF',
      irqAudio: 'I/O 0x0061 / 0x0042',
      irqNic: 'IRQ 4 (COM1 0x03F8)',
    }),
  },
  '3.1': {
    key: '3.1',
    era: '3.1',
    osTitleEn: 'Microsoft Windows 3.1',
    osTitleFa: 'مایکروسافت ویندوز ۳.۱',
    build: '3.10.103',
    releaseYear: '1992',
    arch: '16/32-bit Enhanced Mode',
    cpu: 'Intel 80386DX @ 33 MHz',
    ram: '4 MB Extended RAM',
    gpu: 'Tseng Labs ET4000 SVGA',
    display: '640×480 (16/256-Color VGA)',
    audio: 'Sound Blaster 16 (OPL3 FM)',
    storage: '210 MB Conner IDE HDD',
    network: 'USRobotics 14.4k Modem',
    chipset: 'OPTi 386WB ISA',
    bios: 'Award Modular BIOS v4.2',
    wei: { cpu: 1.4, ram: 1.2, graphics: 1.3, gaming: 1.1, disk: 1.2, scaleMax: 7.9 },
    categories: makeCategories({
      acpi: '386 Enhanced Mode PC (AT-Compatible)',
      gpu: 'Tseng Labs ET4000AX SVGA (1 MB)',
      gpuVendor: 'Tseng Labs',
      gpuVer: '3.10.0.4',
      gpuDate: '1992-04-06',
      audio: 'Creative Sound Blaster 16 FM/DSP',
      audioVendor: 'Creative Labs',
      audioVer: '2.10.0.1',
      nic: 'USRobotics Sportster 14.4k Faxmodem',
      nicVendor: 'USRobotics',
      nicVer: '1.4.1.0',
      disk: 'Conner CP-30204 210MB IDE',
      diskVendor: 'Conner Peripherals',
      diskVer: '3.10.103',
      input: 'PS/2 101-Key Keyboard & Microsoft Mouse',
      inputVer: '3.1.0.9',
      sys: 'ISA PnP / DMA 8237A Controller',
      sysVer: '3.10.103',
      date: '1992-04-06',
      irqGpu: 'I/O 0x03B0–0x03DF',
      irqAudio: 'IRQ 5 · DMA 1 · 0x0220',
      irqNic: 'IRQ 3 (COM2 0x02F8)',
    }),
  },
  '95': {
    key: '95',
    era: '95',
    osTitleEn: 'Microsoft Windows 95',
    osTitleFa: 'مایکروسافت ویندوز ۹۵',
    build: '4.00.950',
    releaseYear: '1995',
    arch: 'Hybrid 16/32-bit Chicago',
    cpu: 'Intel Pentium @ 133 MHz',
    ram: '16 MB EDO RAM',
    gpu: 'S3 Trio64V+ PCI (2 MB)',
    display: '800×600 High Color CRT',
    audio: 'Sound Blaster AWE32',
    storage: '1.2 GB Quantum Fireball IDE',
    network: '56k / 33.6k Dial-Up Modem',
    chipset: 'Intel 430FX Triton PCI',
    bios: 'PhoenixBIOS 4.0 Release 5',
    wei: { cpu: 1.9, ram: 1.6, graphics: 1.8, gaming: 1.5, disk: 1.7, scaleMax: 7.9 },
    categories: makeCategories({
      acpi: 'Plug and Play BIOS (Intel Pentium PC)',
      gpu: 'S3 Trio64V+ 765 PCI (2 MB EDO)',
      gpuVendor: 'S3 Incorporated',
      gpuVer: '4.00.0950.2',
      gpuDate: '1995-08-24',
      audio: 'Creative Sound Blaster AWE32 Wave',
      audioVendor: 'Creative Labs',
      audioVer: '4.02.0056',
      nic: '3Com EtherLink III + 33.6k Modem',
      nicVendor: '3Com / Rockwell',
      nicVer: '4.00.950',
      disk: 'Quantum Fireball 1.2GB ATA-2',
      diskVendor: 'Quantum',
      diskVer: '4.00.950',
      input: 'Standard 101/102-Key + PS/2 Wheel Mouse',
      inputVer: '4.00.950',
      sys: 'Intel 82437FX PCI System Controller',
      sysVer: '4.00.950',
      date: '1995-08-24',
      irqGpu: 'IRQ 11 · PCI Bus 0 Dev 8',
      irqAudio: 'IRQ 5 · DMA 1/5 · 0x0220',
      irqNic: 'IRQ 10 · I/O 0x0300',
    }),
  },
  '98': {
    key: '98',
    era: '95',
    osTitleEn: 'Microsoft Windows 98 Second Edition',
    osTitleFa: 'مایکروسافت ویندوز ۹۸ نسخه دوم (SE)',
    build: '4.10.2222 A',
    releaseYear: '1999',
    arch: '32-bit WDM / FAT32',
    cpu: 'Intel Pentium II @ 350 MHz',
    ram: '64 MB PC100 SDRAM',
    gpu: '3dfx Voodoo2 / S3 Savage4',
    display: '1024×768 True Color CRT',
    audio: 'Sound Blaster Live! Value',
    storage: '8.4 GB Western Digital Caviar',
    network: '56k V.90 WinModem + Ethernet',
    chipset: 'Intel 440BX AGPset',
    bios: 'Award Medallion BIOS v6.0',
    wei: { cpu: 2.5, ram: 2.3, graphics: 2.7, gaming: 2.6, disk: 2.2, scaleMax: 7.9 },
    categories: makeCategories({
      acpi: 'ACPI-Compliant PC (Pentium II 440BX)',
      gpu: '3dfx Voodoo2 SLI + S3 Savage4 (16 MB)',
      gpuVendor: '3dfx Interactive',
      gpuVer: '4.11.01.0302',
      gpuDate: '1999-04-23',
      audio: 'Creative Sound Blaster Live! Value (EMU10K1)',
      audioVendor: 'Creative Labs',
      audioVer: '4.06.0704',
      nic: 'USRobotics 56K V.90 Voice Modem',
      nicVendor: '3Com / USR',
      nicVer: '4.10.2222',
      disk: 'WD Caviar 8.4GB Ultra-ATA/66',
      diskVendor: 'Western Digital',
      diskVer: '4.10.2222',
      input: 'Microsoft Natural PS/2 + IntelliMouse',
      inputVer: '4.10.2222',
      sys: 'Intel 82371EB PIIX4E USB & AGP Host',
      sysVer: '4.10.2222',
      date: '1999-04-23',
      irqGpu: 'IRQ 11 · AGP 2x Slot',
      irqAudio: 'IRQ 5 · PCI Slot 3',
      irqNic: 'IRQ 9 · I/O 0xD800',
    }),
  },
  xp: {
    key: 'xp',
    era: 'xp',
    osTitleEn: 'Microsoft Windows XP Professional SP3',
    osTitleFa: 'مایکروسافت ویندوز XP حرفه‌ای SP3',
    build: '5.1.2600 SP3',
    releaseYear: '2001',
    arch: '32-bit NT 5.1 Kernel',
    cpu: 'Intel Pentium 4 @ 2.40 GHz',
    ram: '512 MB DDR-333',
    gpu: 'NVIDIA GeForce FX 5200',
    display: '1024×768 XGA (32-bit)',
    audio: 'Realtek AC’97 Audio',
    storage: '80 GB Maxtor DiamondMax ATA',
    network: 'Realtek RTL8139 100Mbps LAN',
    chipset: 'Intel 845PE Chipset',
    bios: 'AMI BIOS v1.08',
    wei: { cpu: 3.4, ram: 3.1, graphics: 3.6, gaming: 3.2, disk: 3.3, scaleMax: 7.9 },
    categories: makeCategories({
      acpi: 'ACPI Uniprocessor PC (Pentium 4)',
      gpu: 'NVIDIA GeForce FX 5200 (128 MB AGP)',
      gpuVendor: 'NVIDIA Corp.',
      gpuVer: '6.14.10.9371',
      gpuDate: '2006-10-22',
      audio: 'Realtek AC’97 Audio (WDM)',
      audioVendor: 'Realtek Semiconductor',
      audioVer: '5.10.0.6300',
      nic: 'Realtek RTL8139/810x Fast Ethernet',
      nicVendor: 'Realtek Semiconductor',
      nicVer: '5.680.1204.2007',
      disk: 'Maxtor DiamondMax 80GB 7200RPM',
      diskVendor: 'Maxtor / Seagate',
      diskVer: '5.1.2535.0',
      input: 'HID Keyboard & Optical USB Mouse',
      inputVer: '5.1.2600.5512',
      sys: 'DirectX 9.0c + Intel 82801DB LPC',
      sysVer: '5.1.2600.5512',
      date: '2008-04-14',
      irqGpu: 'IRQ 16 · AGP 8x',
      irqAudio: 'IRQ 17 · PCI Bus 0',
      irqNic: 'IRQ 18 · PCI Bus 2',
    }),
  },
  vista: {
    key: 'vista',
    era: 'vista',
    osTitleEn: 'Windows Vista Ultimate SP2',
    osTitleFa: 'ویندوز ویستا آلتیمیت SP2',
    build: '6.0.6002 SP2',
    releaseYear: '2007',
    arch: '64-bit NT 6.0 (WDDM 1.0)',
    cpu: 'Intel Core 2 Duo E6600 @ 2.4 GHz',
    ram: '2.00 GB DDR2-800',
    gpu: 'NVIDIA GeForce 8800 GT',
    display: '1280×800 Aero Glass WDDM',
    audio: 'Realtek High Definition Audio',
    storage: '320 GB Seagate Barracuda SATA',
    network: 'Intel PRO/1000 PL Gigabit',
    chipset: 'Intel P965 Express',
    bios: 'Phoenix AwardBIOS v6.00PG',
    wei: { cpu: 4.9, ram: 4.6, graphics: 5.4, gaming: 5.3, disk: 4.8, scaleMax: 5.9 },
    categories: makeCategories({
      acpi: 'ACPI x64-based PC (Core 2 Duo)',
      gpu: 'NVIDIA GeForce 8800 GT (512 MB PCIe)',
      gpuVendor: 'NVIDIA Corp.',
      gpuVer: '7.15.11.7824',
      gpuDate: '2008-10-07',
      audio: 'Realtek High Definition Audio (HDA)',
      audioVendor: 'Realtek',
      audioVer: '6.0.1.5789',
      nic: 'Intel PRO/1000 PL Gigabit Network',
      nicVendor: 'Intel Corp.',
      nicVer: '9.12.36.0',
      disk: 'Seagate Barracuda 320GB SATA-II',
      diskVendor: 'Seagate',
      diskVer: '6.0.6002.18005',
      input: 'HID Keyboard & Laser USB Mouse',
      inputVer: '6.0.6002.18005',
      sys: 'Desktop Window Manager (WDDM 1.0)',
      sysVer: '6.0.6002.18005',
      date: '2009-04-11',
      irqGpu: 'IRQ 16 · PCIe x16',
      irqAudio: 'IRQ 22 · HDA Bus',
      irqNic: 'IRQ 18 · PCIe x1',
    }),
  },
  '7': {
    key: '7',
    era: '7',
    osTitleEn: 'Windows 7 Ultimate SP1',
    osTitleFa: 'ویندوز ۷ آلتیمیت SP1',
    build: '6.1.7601 SP1',
    releaseYear: '2009',
    arch: '64-bit NT 6.1 (WDDM 1.1)',
    cpu: 'Intel Core i5-2500K @ 3.30 GHz',
    ram: '8.00 GB DDR3-1600',
    gpu: 'NVIDIA GeForce GTX 560 Ti',
    display: '1366×768 / 1080p Aero HD',
    audio: 'Realtek HD Audio (WASAPI)',
    storage: '128 GB Crucial M4 SSD + 1 TB HDD',
    network: 'Realtek PCIe GBE Family',
    chipset: 'Intel Z68 Express',
    bios: 'AMI UEFI v2.1',
    wei: { cpu: 7.4, ram: 7.5, graphics: 7.2, gaming: 7.2, disk: 7.1, scaleMax: 7.9 },
    categories: makeCategories({
      acpi: 'ACPI x64-based PC (Sandy Bridge)',
      gpu: 'NVIDIA GeForce GTX 560 Ti (1 GB)',
      gpuVendor: 'NVIDIA Corp.',
      gpuVer: '8.17.12.8562',
      gpuDate: '2011-10-15',
      audio: 'Realtek High Definition Audio',
      audioVendor: 'Realtek',
      audioVer: '6.0.1.6482',
      nic: 'Realtek PCIe GBE Family Controller',
      nicVendor: 'Realtek',
      nicVer: '7.49.927.2011',
      disk: 'Crucial M4 128GB SATA-III SSD',
      diskVendor: 'Crucial / Micron',
      diskVer: '6.1.7601.17514',
      input: 'USB Gaming Keyboard & Optical Mouse',
      inputVer: '6.1.7601.17514',
      sys: 'DirectX 11 / Aero Compositor Engine',
      sysVer: '6.1.7601.17514',
      date: '2011-02-21',
      irqGpu: 'IRQ 16 · PCIe 2.0 x16',
      irqAudio: 'IRQ 22 · HDA Controller',
      irqNic: 'IRQ 19 · PCIe x1',
    }),
  },
  '8': {
    key: '8',
    era: '8',
    osTitleEn: 'Windows 8 Pro',
    osTitleFa: 'ویندوز ۸.۰ پرو',
    build: '6.2.9200',
    releaseYear: '2012',
    arch: '64-bit NT 6.2 (Metro)',
    cpu: 'Intel Core i5-3570K @ 3.40 GHz',
    ram: '8.00 GB DDR3-1600',
    gpu: 'AMD Radeon HD 7950 (3 GB)',
    display: '1920×1080 Full HD IPS',
    audio: 'Realtek HD / Windows Sonic',
    storage: '256 GB Samsung 830 SSD',
    network: 'Intel 82579V Gigabit + Wi-Fi N',
    chipset: 'Intel Z77 Express',
    bios: 'UEFI Secure Boot 2.3',
    wei: { cpu: 7.7, ram: 7.8, graphics: 8.1, gaming: 8.1, disk: 7.9, scaleMax: 9.9 },
    categories: makeCategories({
      acpi: 'ACPI x64-based PC (Ivy Bridge)',
      gpu: 'AMD Radeon HD 7950 (DirectX 11.1)',
      gpuVendor: 'AMD Inc.',
      gpuVer: '12.104.0.0',
      gpuDate: '2012-10-26',
      audio: 'Realtek HD Audio (WDM 8)',
      audioVendor: 'Realtek',
      audioVer: '6.0.1.6873',
      nic: 'Intel 82579V Gigabit Ethernet',
      nicVendor: 'Intel Corp.',
      nicVer: '12.6.47.1',
      disk: 'Samsung SSD 830 Series 256GB',
      diskVendor: 'Samsung Electronics',
      diskVer: '6.2.9200.16384',
      input: 'HID Multi-Touch + USB Mouse',
      inputVer: '6.2.9200.16384',
      sys: 'WinRT Metro Runtime & Hyper-V',
      sysVer: '6.2.9200.16384',
      date: '2012-10-26',
      irqGpu: 'MSI · PCIe 3.0 x16',
      irqAudio: 'IRQ 22 · HDA Bus',
      irqNic: 'MSI · PCIe x1',
    }),
  },
  '8.1': {
    key: '8.1',
    era: '8',
    osTitleEn: 'Windows 8.1 Pro',
    osTitleFa: 'ویندوز ۸.۱ پرو',
    build: '6.3.9600',
    releaseYear: '2013',
    arch: '64-bit NT 6.3 (Blue)',
    cpu: 'Intel Core i5-4670K @ 3.40 GHz',
    ram: '8.00 GB DDR3-1866',
    gpu: 'AMD Radeon HD 7950 (DX 11.2)',
    display: '1920×1080 Full HD HiDPI',
    audio: 'Realtek HD / Windows Sonic',
    storage: '256 GB Samsung 840 Pro SSD',
    network: 'Intel I217-V Gigabit + Wi-Fi AC',
    chipset: 'Intel Z87 Express',
    bios: 'UEFI Secure Boot 2.3.1',
    wei: { cpu: 8.1, ram: 8.2, graphics: 8.3, gaming: 8.3, disk: 8.2, scaleMax: 9.9 },
    categories: makeCategories({
      acpi: 'ACPI x64-based PC (Haswell)',
      gpu: 'AMD Radeon HD 7950 (DirectX 11.2)',
      gpuVendor: 'AMD Inc.',
      gpuVer: '13.251.0.0',
      gpuDate: '2013-10-17',
      audio: 'Realtek HD Audio (WDM 8.1)',
      audioVendor: 'Realtek',
      audioVer: '6.0.1.7083',
      nic: 'Intel I217-V Gigabit + 802.11ac',
      nicVendor: 'Intel Corp.',
      nicVer: '12.10.28.0',
      disk: 'Samsung SSD 840 Pro 256GB',
      diskVendor: 'Samsung Electronics',
      diskVer: '6.3.9600.16384',
      input: 'HID Touchpad & Precision Mouse',
      inputVer: '6.3.9600.16384',
      sys: 'WinRT 8.1 · Start & Win+X Host',
      sysVer: '6.3.9600.16384',
      date: '2013-10-17',
      irqGpu: 'MSI · PCIe 3.0 x16',
      irqAudio: 'IRQ 22 · HDA Bus',
      irqNic: 'MSI · PCIe x1',
    }),
  },
  '10': {
    key: '10',
    era: '10',
    osTitleEn: 'Windows 10 Pro (22H2)',
    osTitleFa: 'ویندوز ۱۰ پرو (نسخه 22H2)',
    build: '10.0.19045.4291',
    releaseYear: '2015–22',
    arch: '64-bit NT 10.0 (DX12)',
    cpu: 'Intel Core i7-9700K @ 3.60 GHz',
    ram: '16.0 GB DDR4-3200',
    gpu: 'NVIDIA GeForce RTX 2070',
    display: '1920×1080 IPS 144Hz',
    audio: 'Spatial Audio HD (Dolby)',
    storage: '1 TB NVMe PCIe 3.0 SSD',
    network: 'Intel Wi-Fi 6 AX200 + 2.5G LAN',
    chipset: 'Intel Z390 Express',
    bios: 'UEFI GOP + TPM 2.0',
    wei: { cpu: 9.0, ram: 9.1, graphics: 8.9, gaming: 9.1, disk: 9.2, scaleMax: 9.9 },
    categories: makeCategories({
      acpi: 'ACPI x64-based PC (8-Core Coffee Lake)',
      gpu: 'NVIDIA GeForce RTX 2070 (8 GB GDDR6)',
      gpuVendor: 'NVIDIA Corp.',
      gpuVer: '31.0.15.5186',
      gpuDate: '2024-03-12',
      audio: 'Windows Spatial Audio HD (WASAPI)',
      audioVendor: 'Microsoft / Realtek',
      audioVer: '10.0.19041.3636',
      nic: 'Intel Wi-Fi 6 AX200 160MHz',
      nicVendor: 'Intel Corp.',
      nicVer: '22.250.1.2',
      disk: 'Samsung 970 EVO Plus 1TB NVMe',
      diskVendor: 'Samsung Electronics',
      diskVer: '10.0.19041.3636',
      input: 'USB Mechanical HID + Precision Pointer',
      inputVer: '10.0.19041.4291',
      sys: 'Fluent Acrylic Compositor · Virtual Desktops',
      sysVer: '10.0.19045.4291',
      date: '2024-04-09',
      irqGpu: 'MSI-X · PCIe 3.0 x16',
      irqAudio: 'MSI · HDA Bus',
      irqNic: 'MSI-X · PCIe x1',
    }),
  },
  '11': {
    key: '11',
    era: '11',
    osTitleEn: 'Windows 11 Pro (24H2)',
    osTitleFa: 'ویندوز ۱۱ پرو (نسخه 24H2)',
    build: '10.0.26100.2033',
    releaseYear: '2021–26',
    arch: '64-bit NT 10.0 · TPM 2.0',
    cpu: 'Intel Core Ultra 9 185H + NPU',
    ram: '32.0 GB DDR5-5600',
    gpu: 'NVIDIA GeForce RTX 4080',
    display: '2560×1440 Mica HDR 165Hz',
    audio: 'Spatial Procedural Audio 24-bit',
    storage: '2 TB NVMe PCIe 5.0 SSD',
    network: 'Intel Wi-Fi 7 BE200 + 10G LAN',
    chipset: 'Intel Meteor Lake SoC',
    bios: 'UEFI 2.9 + TPM 2.0 + VBS',
    wei: { cpu: 9.6, ram: 9.7, graphics: 9.5, gaming: 9.8, disk: 9.8, scaleMax: 9.9 },
    categories: makeCategories({
      acpi: 'ACPI x64 AI-Ready PC (Core Ultra + NPU)',
      gpu: 'NVIDIA GeForce RTX 4080 (DirectX 12 Ult.)',
      gpuVendor: 'NVIDIA Corp.',
      gpuVer: '32.0.15.6614',
      gpuDate: '2025-11-12',
      audio: 'Windows Spatial Procedural Audio Engine',
      audioVendor: 'Microsoft',
      audioVer: '10.0.26100.2033',
      nic: 'Intel Wi-Fi 7 BE200 (320 MHz)',
      nicVendor: 'Intel Corp.',
      nicVer: '23.90.0.2',
      disk: 'WD_BLACK SN850X 2TB PCIe NVMe',
      diskVendor: 'Western Digital',
      diskVer: '10.0.26100.2033',
      input: 'Precision HID Touch & Wireless Mouse',
      inputVer: '10.0.26100.2033',
      sys: 'TPM 2.0 Security Processor & Fluent 2 Mica',
      sysVer: '10.0.26100.2033',
      date: '2025-11-12',
      irqGpu: 'MSI-X · PCIe 5.0 x16',
      irqAudio: 'MSI-X · SoundWire',
      irqNic: 'MSI-X · PCIe 4.0',
    }),
  },
};

export function resolveEraHardwareProfile(
  era: EraId,
  win9xEdition: '95' | '98' = '98',
  win8Edition: '8' | '8.1' = '8.1',
): EraHardwareProfile {
  if (era === '95') return win9xEdition === '95' ? PROFILES['95'] : PROFILES['98'];
  if (era === '8') return win8Edition === '8' ? PROFILES['8'] : PROFILES['8.1'];
  return PROFILES[era] ?? PROFILES['11'];
}

export function bumpDriverPatch(version: string): string {
  const parts = version.split('.');
  const last = parts[parts.length - 1];
  const n = Number(last);
  if (Number.isFinite(n)) {
    parts[parts.length - 1] = String(n + 1);
    return parts.join('.');
  }
  return `${version}.1`;
}
