/**
 * @file team.ts
 * @description Single Source of Truth untuk tim profesional Bina Project (GEO: Person schema).
 */

export interface TeamMember {
  readonly id: string;
  readonly name: string;
  readonly jobTitle: string;
  readonly jobTitleEn: string;
  readonly role: string;
  readonly division: string;
  readonly lanyardColor: string;
  readonly lanyardHighlight: string;
  readonly defaultTilt: number;
  readonly description: string;
  readonly summary: string;
  readonly summaryEn: string;
  readonly expertise: readonly string[];
  readonly expertiseEn: readonly string[];
  readonly image: string;
  readonly email?: string;
  readonly linkedIn?: string;
  readonly whatsappPromptId: string;
  readonly whatsappPromptEn: string;
}

export const TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: 'gesang-sudrajad',
    name: 'Gesang Sudrajad, S.ST., M.M.',
    jobTitle: 'Founder & Owner',
    jobTitleEn: 'Founder & Owner',
    role: 'Founder & Owner',
    division: 'LEADERSHIP',
    lanyardColor: '#2B548C',
    lanyardHighlight: '#4A7BC0',
    defaultTilt: -2.1,
    description:
      'Berlatar belakang pendidikan Teknik Sipil, Gesang Sudrajad merintis Bina Project dengan tekad menghadirkan hunian dan ruang komersial yang tidak hanya kokoh secara struktur, tetapi juga estetis dan fungsional. Selama lebih dari 10 tahun, ia telah memimpin langsung berbagai proyek pembangunan hunian tapak (landed house), gedung bertingkat rendah (low rise building), area komersial, hingga pengerjaan interior tingkat tinggi — memastikan setiap detail, dari pondasi hingga sentuhan akhir, dikerjakan sesuai standar yang ia pegang teguh sejak hari pertama Bina Project berdiri.',
    summary:
      'Berlatar belakang Teknik Sipil dengan pengalaman 10+ tahun memimpin langsung pembangunan hunian, gedung bertingkat rendah, area komersial, dan interior dari fondasi hingga sentuhan akhir.',
    summaryEn:
      'Civil Engineering graduate with 10+ years leading residential builds, low-rise structures, commercial spaces, and bespoke interiors from foundation to final handover.',
    expertise: [
      'Visi Strategis & Business Development',
      'Manajemen Mutu Konstruksi Terpadu',
      'Kemitraan Strategis & Hubungan Klien',
      'Pengawasan Standar Pelaksanaan Proyek',
      'Tata Kelola & Kepatuhan Legalitas Bangunan',
    ],
    expertiseEn: [
      'Strategic Vision & Business Development',
      'Integrated Construction Quality Management',
      'Project Execution Standards Supervision',
    ],
    image: '/assets/img/team/gesang-sudrajad.webp',
    email: 'binaproject.info@gmail.com',
    whatsappPromptId:
      'Halo Bina Project, saya ingin berkonsultasi mengenai rencana proyek bersama Founder (Gesang Sudrajad).',
    whatsappPromptEn:
      'Hello Bina Project, I would like to consult on a building project with the Founder (Gesang Sudrajad).',
  },
  {
    id: 'marhaendra-muslim',
    name: 'Ir. Marhaendra Muslim Bachtiyar, S.T.',
    jobTitle: 'Project Management Specialist',
    jobTitleEn: 'Project Management Specialist',
    role: 'Project Management Specialist',
    division: 'ENGINEERING',
    lanyardColor: '#3A6BA8',
    lanyardHighlight: '#6799D6',
    defaultTilt: 1.5,
    description:
      'Mengantongi Sertifikasi Profesi Insinyur dan berlatar belakang Teknik Sipil, Ir. Marhaendra Muslim Bachtiyar telah berkecimpung di dunia konstruksi sejak tahun 2008. Rekam jejaknya membentang dari pembangunan rumah tinggal dan gedung bertingkat, hingga proyek infrastruktur jalan dan jembatan serta bangunan keairan. Keahlian teknis dan pengalaman lintas sektor inilah yang menjadi jaminan bahwa setiap rancangan dan metode kerja di Bina Project telah melalui kajian rekayasa yang matang dan sesuai standar keselamatan yang berlaku.',
    summary:
      'Insinyur Teknik Sipil bersertifikasi profesi yang aktif sejak 2008 menangani hunian, gedung bertingkat, infrastruktur jalan, jembatan, serta kajian rekayasa dan keselamatan K3.',
    summaryEn:
      'Certified Professional Civil Engineer active since 2008 across residential homes, multi-story buildings, roads, bridges, and structural safety engineering.',
    expertise: [
      'Sertifikasi Profesi Insinyur & Rekayasa Struktur',
      'Manajemen Konstruksi & Proyek Infrastruktur',
      'Standarisasi K3 & Keselamatan Kerja Bangunan',
      'Rekayasa Nilai & Pengawasan Mutu Proyek',
      'Kajian Teknis Bangunan Sipil & Keairan',
    ],
    expertiseEn: [
      'Certified Structural Engineering',
      'Construction & Infrastructure Management',
      'HSE & Building Safety Compliance',
    ],
    image: '/assets/img/team/marhaendra-muslim.webp',
    email: 'binaproject.info@gmail.com',
    whatsappPromptId:
      'Halo Bina Project, saya ingin konsultasi teknis konstruksi & manajemen proyek bersama tim Ir. Marhaendra.',
    whatsappPromptEn:
      'Hello Bina Project, I would like a technical & project management consultation with Ir. Marhaendra’s team.',
  },
  {
    id: 'kuncoro-widiyan',
    name: 'Kuncoro Widiyan Nugroho, S.Ak.',
    jobTitle: 'Financial Specialist',
    jobTitleEn: 'Financial Specialist',
    role: 'Financial Specialist',
    division: 'FINANCE',
    lanyardColor: '#5183BF',
    lanyardHighlight: '#84ACDF',
    defaultTilt: -1.3,
    description:
      'Kuncoro Widiyan Nugroho menempuh pendidikan Akuntansi dan mengasah jam terbangnya sebagai akuntan di beberapa dinas pemerintahan serta perusahaan sebelum bergabung dengan Bina Project. Pengalaman lintas sektor ini membentuk ketelitiannya dalam mengelola keuangan proyek — mulai dari penyusunan anggaran, pengawasan arus kas, hingga memastikan efisiensi RAB agar investasi klien berjalan sesuai rencana tanpa kejutan biaya di kemudian hari.',
    summary:
      'Lulusan Akuntansi berpengalaman di instansi pemerintahan dan korporasi yang mengawal penyusunan RAB, pengawasan arus kas, dan efisiensi anggaran agar investasi klien tetap terkendali.',
    summaryEn:
      'Former government and corporate accountant overseeing transparent BOQ/RAB budgeting, cash-flow tracking, and cost efficiency without unexpected overruns.',
    expertise: [
      'Financial Planning & Cost Analysis',
      'Pengendalian & Efisiensi Anggaran Proyek (RAB)',
      'Audit Finansial & Akuntansi Konstruksi',
      'Manajemen Arus Kas & Pengadaan Finansial',
      'Transparansi Pelaporan Keuangan Klien',
    ],
    expertiseEn: [
      'Financial Planning & Cost Analysis',
      'BOQ / RAB Budget Control & Efficiency',
      'Transparent Client Financial Reporting',
    ],
    image: '/assets/img/team/kuncoro-widiyan.webp',
    email: 'binaproject.info@gmail.com',
    whatsappPromptId:
      'Halo Bina Project, saya ingin konsultasi penyusunan RAB dan estimasi anggaran proyek.',
    whatsappPromptEn:
      'Hello Bina Project, I would like to consult on BOQ/RAB planning and project budget estimation.',
  },
  {
    id: 'firdhan-choirul',
    name: 'Firdhan Choirul Anwar, S.Ikom.',
    jobTitle: 'Digital Marketing Specialist',
    jobTitleEn: 'Digital Marketing Specialist',
    role: 'Digital Marketing Specialist',
    division: 'GROWTH',
    lanyardColor: '#4A5D78',
    lanyardHighlight: '#798EA9',
    defaultTilt: 2.0,
    description:
      'Kecintaan pada dunia seni dan digital yang tumbuh sejak kecil membawa Firdhan Choirul Anwar, lulusan Ilmu Komunikasi, menekuni digital marketing secara serius. Lebih dari 5 tahun ia malang melintang di industri ini, mengasah kepekaan terhadap tren dan perilaku audiens digital. Di Bina Project, ia menerjemahkan pengalaman tersebut menjadi strategi pemasaran yang menghubungkan kualitas kerja perusahaan dengan calon klien yang tepat.',
    summary:
      'Lulusan Ilmu Komunikasi dengan pengalaman 5+ tahun di pemasaran digital yang menghubungkan kualitas karya konstruksi dan interior Bina Project dengan kebutuhan klien.',
    summaryEn:
      'Communications graduate with 5+ years in digital marketing, connecting Bina Project’s construction and interior craftsmanship with prospective clients.',
    expertise: [
      'Digital Marketing & Strategic Branding',
      'Komunikasi Publik & Manajemen Relasi Klien',
      'Riset Tren & Perilaku Audiens Digital',
      'Pengembangan Kemitraan & Market Expansion',
      'Client Journey & Experience Enhancement',
    ],
    expertiseEn: [
      'Digital Marketing & Strategic Branding',
      'Public Communication & Client Relations',
      'Digital Audience & Trend Research',
    ],
    image: '/assets/img/team/firdhan-choirul.webp',
    email: 'binaproject.info@gmail.com',
    whatsappPromptId:
      'Halo Bina Project, saya ingin diskusi kolaborasi kemitraan atau informasi layanan Bina Project.',
    whatsappPromptEn:
      'Hello Bina Project, I would like to discuss partnership opportunities or service inquiries.',
  },
] as const;
