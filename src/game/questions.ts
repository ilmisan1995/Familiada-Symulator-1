import type { FastMoneySet, SurveyAnswer, SurveyQuestion } from './types';

export const DEFAULT_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'q1',
    category: 'Kehidupan Sehari-hari',
    question: 'Sebutkan hal yang biasa dilakukan orang saat bangun tidur di pagi hari!',
    answers: [
      { text: 'CEK HP', points: 28, aliases: ['hp', 'handphone', 'ponsel', 'notifikasi', 'wa', 'whatsapp', 'scroll'] },
      { text: 'MINUM AIR', points: 19, aliases: ['minum', 'air putih', 'kopi', 'teh'] },
      { text: 'KE KAMAR MANDI', points: 15, aliases: ['mandi', 'wc', 'toilet', 'pipis', 'buang air', 'cuci muka', 'sikat gigi'] },
      { text: 'BERDOA', points: 11, aliases: ['doa', 'ibadah', 'sholat', 'solat', 'syukur'] },
      { text: 'MEREGANGKAN', points: 9, aliases: ['menguap', 'ngulet', 'olahraga', 'stretching', 'senam'] },
      { text: 'RAPIN KASUR', points: 7, aliases: ['kasur', 'tempat tidur', 'selimut', 'bantal', 'beres'] },
      { text: 'MATIKAN ALARM', points: 6, aliases: ['alarm', 'snooze', 'jam weker'] },
      { text: 'LIHAT JAM', points: 5, aliases: ['jam', 'cek waktu', 'cek jam'] },
    ],
  },
  {
    id: 'q2',
    category: 'Kuliner Nusantara',
    question: 'Makanan apa yang paling sering dimakan saat tanggal tua atau akhir bulan?',
    answers: [
      { text: 'MIE INSTAN', points: 32, aliases: ['indomie', 'mie', 'mi instan', 'mie goreng', 'mie kuah', 'sarimi'] },
      { text: 'TELUR CEPLOK', points: 18, aliases: ['telur', 'telor', 'telur dadar', 'telor ceplok', 'dadar'] },
      { text: 'TEMPE TAHU', points: 14, aliases: ['tempe', 'tahu', 'tahu tempe', 'oreng tempe'] },
      { text: 'NASI KECAP', points: 10, aliases: ['nasi', 'kecap', 'nasi garam', 'kerupuk'] },
      { text: 'SARDEN', points: 8, aliases: ['ikan kaleng', 'kornet', 'abon'] },
      { text: 'WARTEG', points: 7, aliases: ['nasi bungkus', 'nasi kucing', 'angkringan'] },
      { text: 'ROTI TAWAR', points: 6, aliases: ['roti', 'biskuit', 'sereal'] },
      { text: 'GORENGAN', points: 5, aliases: ['bakwan', 'pisang goreng', 'mendoan', 'cireng'] },
    ],
  },
  {
    id: 'q3',
    category: 'Kantor & Kampus',
    question: 'Alasan paling klasik orang terlambat datang ke sekolah atau kantor?',
    answers: [
      { text: 'MACET', points: 30, aliases: ['jalan macet', 'lalu lintas', 'kendaraan'] },
      { text: 'BANGUN KESIANGAN', points: 22, aliases: ['kesiangan', 'telat bangun', 'alarm', 'ketiduran'] },
      { text: 'BAN BOCOR', points: 12, aliases: ['bocor', 'ban kempes', 'motor rusak', 'mogok', 'kendaraan rusak'] },
      { text: 'HUJAN DERAS', points: 10, aliases: ['hujan', 'banjir', 'cuaca'] },
      { text: 'SAKIT', points: 8, aliases: ['kurang enak badan', 'pusing', 'demam', 'masuk angin'] },
      { text: 'ANTRE TRANSPORT', points: 7, aliases: ['ojol', 'angkot', 'kereta', 'bus', 'transjakarta'] },
      { text: 'LUPA KUNCI', points: 6, aliases: ['kunci', 'dompet', 'hp ketinggalan', 'balik lagi'] },
      { text: 'URUSAN KELUARGA', points: 5, aliases: ['antar anak', 'keluarga', 'orang tua', 'mendadak'] },
    ],
  },
  {
    id: 'q4',
    category: 'Rumah Tangga',
    question: 'Benda apa yang paling sering hilang entah ke mana di dalam rumah?',
    answers: [
      { text: 'REMOTE TV', points: 26, aliases: ['remote', 'remot', 'remot tv'] },
      { text: 'KUNCI', points: 20, aliases: ['kunci rumah', 'kunci motor', 'kunci mobil'] },
      { text: 'KAOS KAKI', points: 14, aliases: ['kaus kaki', 'sebelah kaos kaki'] },
      { text: 'CHARGER HP', points: 12, aliases: ['charger', 'casan', 'kabel', 'kabel data', 'pengecas'] },
      { text: 'PULPEN', points: 9, aliases: ['pena', 'bolpoin', 'spidol', 'pensil'] },
      { text: 'GUNTING', points: 8, aliases: ['sisir', 'korek', 'gunting kuku'] },
      { text: 'KACAMATA', points: 6, aliases: ['kacamata baca', 'lensa'] },
      { text: 'TUPPERWARE', points: 5, aliases: ['wadah', 'kotak makan', 'tutup botol', 'sendok'] },
    ],
  },
  {
    id: 'q5',
    category: 'Hiburan & Wisata',
    question: 'Apa yang paling dicari orang Indonesia saat berkunjung ke mal?',
    answers: [
      { text: 'MAKAN', points: 28, aliases: ['kuliner', 'makanan', 'restoran', 'food court', 'jajan', 'ngopi'] },
      { text: 'BELANJA', points: 21, aliases: ['baju', 'sepatu', 'shopping', 'diskon', 'promo'] },
      { text: 'NONTON BIOSKOP', points: 15, aliases: ['bioskop', 'film', 'nonton', 'xxi', 'cinema'] },
      { text: 'NGADEM AC', points: 10, aliases: ['adem', 'ac', 'dingin', 'nongkrong', 'jalan jalan'] },
      { text: 'MAIN GAME', points: 8, aliases: ['timezone', 'arcade', 'anak', 'mainan'] },
      { text: 'TOILET BERSIH', points: 7, aliases: ['toilet', 'wc', 'kamar mandi'] },
      { text: 'MINUM KOPI', points: 6, aliases: ['kopi', 'kafe', 'boba', 'es krim', 'starbucks'] },
      { text: 'FOTO ESTETIK', points: 5, aliases: ['foto', 'selfie', 'konten', 'cuci mata'] },
    ],
  },
  {
    id: 'q6',
    category: 'Kebiasaan Unik',
    question: 'Hal apa yang bikin seseorang langsung panik saat keluar rumah?',
    answers: [
      { text: 'HP TINGGAL', points: 30, aliases: ['hp', 'handphone', 'ponsel', 'lupa hp'] },
      { text: 'DOMPET TINGGAL', points: 22, aliases: ['dompet', 'uang', 'ktp', 'atm'] },
      { text: 'KOMPOR NYALA', points: 12, aliases: ['kompor', 'gas', 'listrik', 'setrika'] },
      { text: 'KUNCI TINGGAL', points: 10, aliases: ['kunci', 'pintu belum dikunci', 'pintu terbuka'] },
      { text: 'STNK SIM', points: 8, aliases: ['stnk', 'sim', 'tilang', 'helm'] },
      { text: 'PAYUNG', points: 7, aliases: ['jas hujan', 'hujan'] },
      { text: 'BENSIN HABIS', points: 6, aliases: ['bensin', 'bbm', 'aki', 'mogok'] },
      { text: 'JEMURAN HUJAN', points: 5, aliases: ['jemuran', 'baju jemuran', 'pakaian'] },
    ],
  },
  {
    id: 'q7',
    category: 'Kuliner Malam',
    question: 'Makanan kaki lima apa yang paling enak dimakan malam hari?',
    answers: [
      { text: 'NASI GORENG', points: 26, aliases: ['nasgor'] },
      { text: 'MARTABAK', points: 19, aliases: ['terang bulan', 'martabak manis', 'martabak telur'] },
      { text: 'SATE AYAM', points: 15, aliases: ['sate', 'sate madura', 'sate kambing'] },
      { text: 'MIE TEK-TEK', points: 11, aliases: ['mie jawa', 'mie godog', 'mie goreng tek tek', 'bakmi'] },
      { text: 'BAKSO', points: 9, aliases: ['mie ayam', 'cuanki', 'soto'] },
      { text: 'ROTI BAKAR', points: 8, aliases: ['jagung bakar', 'pisang bakar', 'seblak'] },
      { text: 'PECEL LELE', points: 7, aliases: ['ayam goreng', 'lamongan', 'lalapan'] },
      { text: 'BUBUR KACANG', points: 5, aliases: ['ketan susu', 'angringan', 'wedang ronde', 'nasi uduk'] },
    ],
  },
  {
    id: 'q8',
    category: 'Teknologi',
    question: 'Aplikasi apa yang pertama kali dibuka saat koneksi internet baru nyala?',
    answers: [
      { text: 'WHATSAPP', points: 30, aliases: ['wa', 'chat', 'pesan'] },
      { text: 'INSTAGRAM', points: 19, aliases: ['ig', 'insta'] },
      { text: 'TIKTOK', points: 15, aliases: ['tt', 'video pendek'] },
      { text: 'YOUTUBE', points: 10, aliases: ['yt', 'video'] },
      { text: 'GAME ONLINE', points: 8, aliases: ['game', 'ml', 'mobile legends', 'ff', 'pubg'] },
      { text: 'MARKETPLACE', points: 7, aliases: ['shopee', 'tokopedia', 'belanja online', 'olshop'] },
      { text: 'X TWITTER', points: 6, aliases: ['twitter', 'x', 'threads'] },
      { text: 'EMAIL KERJA', points: 5, aliases: ['email', 'gmail', 'slack', 'telegram'] },
    ],
  },
  {
    id: 'q9',
    category: 'Gaya Hidup',
    question: 'Hadiah apa yang paling sering diberikan saat teman ulang tahun?',
    answers: [
      { text: 'KUE ULTAH', points: 24, aliases: ['kue', 'roti', 'cake', 'brownies'] },
      { text: 'BAJU KAOS', points: 18, aliases: ['baju', 'kaos', 'kemeja', 'jaket', 'hoodie'] },
      { text: 'PARFUM', points: 15, aliases: ['minyak wangi', 'cologne'] },
      { text: 'JAM TANGAN', points: 12, aliases: ['jam', 'smartwatch'] },
      { text: 'SEPATU TAS', points: 10, aliases: ['sepatu', 'tas', 'dompet', 'sandal'] },
      { text: 'VOUCHER UANG', points: 9, aliases: ['uang', 'transfer', 'amplop', 'saldo', 'voucher'] },
      { text: 'BUNGA COKLAT', points: 7, aliases: ['bunga', 'coklat', 'cokelat', 'buket'] },
      { text: 'MUG TUMBLER', points: 5, aliases: ['gelas', 'tumbler', 'botol minum', 'skincare'] },
    ],
  },
  {
    id: 'q10',
    category: 'Olahraga & Sehat',
    question: 'Alasan orang gagal konsisten diet padahal sudah niat dari Senin?',
    answers: [
      { text: 'GODAAN MAKAN', points: 28, aliases: ['makanan enak', 'lapar', 'laper', 'gorengan', 'ngemil', 'godaan'] },
      { text: 'DIAJAK TEMAN', points: 20, aliases: ['teman', 'nongkrong', 'traktiran', 'makan bareng', 'bukber'] },
      { text: 'MALAS', points: 14, aliases: ['mager', 'malas olahraga', 'capek'] },
      { text: 'STRES KERJA', points: 10, aliases: ['stres', 'banyak pikiran', 'bosen', 'galau'] },
      { text: 'MAHAL', points: 9, aliases: ['biaya', 'makanan sehat mahal', 'hemat'] },
      { text: 'LUPA NIAT', points: 7, aliases: ['lupa', 'tidak sabar', 'besok aja'] },
      { text: 'DISKON PROMO', points: 7, aliases: ['promo', 'diskon', 'gofood', 'grabfood', 'shopeefood'] },
      { text: 'CHEAT DAY', points: 5, aliases: ['libur', 'akhir pekan', 'weekend', 'keluarga'] },
    ],
  },
  {
    id: 'q11',
    category: 'Wisata Indonesia',
    question: 'Oleh-oleh khas daerah yang paling sering dibawa pulang saat liburan?',
    answers: [
      { text: 'KUE KHAS', points: 25, aliases: ['bakpia', 'bika ambon', 'bolu', 'lapis', 'pempek', 'makanan'] },
      { text: 'KAOS DAERAH', points: 20, aliases: ['baju', 'kaos', 'batik', 'jogger', 'dagadu'] },
      { text: 'GANTUNGAN', points: 15, aliases: ['gantungan kunci', 'magnet', 'suvenir', 'souvenir'] },
      { text: 'KERIPIK', points: 11, aliases: ['kripik', 'snack', 'jajanan', 'dodol', 'pia'] },
      { text: 'KOPI LOKAL', points: 9, aliases: ['kopi', 'teh', 'minuman'] },
      { text: 'BUAH TANGAN', points: 8, aliases: ['buah', 'apel', 'salak', 'durian', 'mangga'] },
      { text: 'SAMBAL KHAS', points: 7, aliases: ['sambal', 'abon', 'bumbu', 'petis', 'terasi'] },
      { text: 'KAIN TENUN', points: 5, aliases: ['kain', 'songket', 'selendang', 'tas rotan', 'ukiran'] },
    ],
  },
  {
    id: 'q12',
    category: 'Kondangan',
    question: 'Hal yang paling dicari tamu saat datang ke acara pernikahan?',
    answers: [
      { text: 'MAKANAN', points: 36, aliases: ['makan', 'prasmanan', 'kambing guling', 'zuppa soup', 'bakso', 'es krim'] },
      { text: 'FOTO BARENG', points: 17, aliases: ['foto', 'photobooth', 'selfie', 'ngobrol'] },
      { text: 'SOUVENIR', points: 12, aliases: ['suvenir', 'hadiah', 'bingkisan'] },
      { text: 'KETEMU TEMAN', points: 10, aliases: ['teman', 'reuni', 'silaturahmi', 'sodara'] },
      { text: 'PENGANTIN', points: 8, aliases: ['salaman', 'ucapan selamat', 'pelaminan'] },
      { text: 'JODOH', points: 7, aliases: ['gebetan', 'pacar', 'kenalan'] },
      { text: 'ES KRIM', points: 6, aliases: ['dessert', 'pudding', 'buah', 'minuman'] },
      { text: 'HIBURAN MUSIK', points: 4, aliases: ['musik', 'band', 'lagu', 'nyanyi', 'dangdut', 'ac dingin'] },
    ],
  },
  {
    id: 'q13',
    category: 'Klasik Studio',
    question: 'Sebutkan alasan utama orang suka begadang sampai tengah malam!',
    answers: [
      { text: 'MAIN HP', points: 25, aliases: ['scroll', 'sosmed', 'tiktok', 'instagram', 'hp'] },
      { text: 'MAIN GAME', points: 19, aliases: ['game', 'mabar', 'push rank', 'ps'] },
      { text: 'KERJA LEMBUR', points: 15, aliases: ['kerja', 'tugas', 'deadline', 'skripsi', 'belajar'] },
      { text: 'NONTON FILM', points: 12, aliases: ['film', 'drakor', 'netflix', 'bola', 'series', 'youtube'] },
      { text: 'INSOMNIA', points: 10, aliases: ['susah tidur', 'overthinking', 'mikir', 'minum kopi'] },
      { text: 'NONGKRONG', points: 8, aliases: ['ngopi', 'ngobrol', 'teman', 'makan'] },
      { text: 'SUASANA SEPI', points: 6, aliases: ['tenang', 'nyaman', 'me time', 'sunyi'] },
      { text: 'TIDUR SIANG', points: 5, aliases: ['kebanyakan tidur siang', 'kopi', 'energi'] },
    ],
  },
  {
    id: 'q14',
    category: 'Belanja & Uang',
    question: 'Apa yang langsung dibeli begitu gajian baru masuk ke rekening?',
    answers: [
      { text: 'BAYAR TAGIHAN', points: 28, aliases: ['tagihan', 'hutang', 'utang', 'cicilan', 'listrik', 'kos', 'wifi'] },
      { text: 'MAKAN ENAK', points: 20, aliases: ['makan', 'self reward', 'jajan', 'traktir', 'restoran'] },
      { text: 'BELANJA BULAN', points: 15, aliases: ['sembako', 'kebutuhan', 'groceries', 'supermarket', 'beras'] },
      { text: 'TABUNGAN', points: 11, aliases: ['nabung', 'investasi', 'emas', 'transfer orang tua'] },
      { text: 'BELI BAJU', points: 8, aliases: ['checkout', 'shopee', 'sepatu', 'skincare', 'baju'] },
      { text: 'ISI BENSIN', points: 7, aliases: ['bensin', 'bbm', 'kuota', 'pulsa'] },
      { text: 'KIRIM ORTU', points: 6, aliases: ['orang tua', 'keluarga', 'sedekah', 'zakat', 'adik'] },
      { text: 'NONTON HIBURAN', points: 5, aliases: ['liburan', 'bioskop', 'konser', 'langganan', 'netflix'] },
    ],
  },
];

export const DEFAULT_FAST_MONEY_SETS: FastMoneySet[] = [
  {
    id: 'fm1',
    title: 'Set 1 — Klasik Nusantara',
    questions: [
      {
        id: 'fm1_1',
        question: 'Sebutkan minuman panas favorit saat hujan turun!',
        answers: [
          { text: 'KOPI', points: 34, aliases: ['kopi hitam', 'kopi susu', 'tubruk'] },
          { text: 'TEH HANGAT', points: 28, aliases: ['teh', 'teh manis', 'teh tawar'] },
          { text: 'WEDANG JAHE', points: 16, aliases: ['jahe', 'bandrek', 'bajigur', 'sekoteng'] },
          { text: 'COKLAT PANAS', points: 12, aliases: ['cokelat', 'milo', 'susu coklat'] },
          { text: 'SUSU HANGAT', points: 10, aliases: ['susu', 'stmc', 'jahe susu'] },
        ],
      },
      {
        id: 'fm1_2',
        question: 'Sebutkan nama kota di Indonesia yang terkenal wisata kulinernya!',
        answers: [
          { text: 'BANDUNG', points: 30, aliases: ['bdg'] },
          { text: 'YOGYAKARTA', points: 28, aliases: ['jogja', 'yogya', 'djogja'] },
          { text: 'SEMARANG', points: 14 },
          { text: 'SOLO', points: 12, aliases: ['surakarta'] },
          { text: 'SURABAYA', points: 10, aliases: ['sby'] },
          { text: 'PADANG', points: 6, aliases: ['makassar', 'medan', 'palembang'] },
        ],
      },
      {
        id: 'fm1_3',
        question: 'Berapa jam ideal waktu tidur orang dewasa setiap malam?',
        answers: [
          { text: '8 JAM', points: 42, aliases: ['8', 'delapan', 'delapan jam'] },
          { text: '7 JAM', points: 28, aliases: ['7', 'tujuh', 'tujuh jam'] },
          { text: '6 JAM', points: 18, aliases: ['6', 'enam', 'enam jam'] },
          { text: '9 JAM', points: 8, aliases: ['9', 'sembilan'] },
          { text: '5 JAM', points: 4, aliases: ['5', 'lima'] },
        ],
      },
      {
        id: 'fm1_4',
        question: 'Sebutkan buah yang kulitnya berwarna kuning saat matang!',
        answers: [
          { text: 'PISANG', points: 48 },
          { text: 'MANGGA', points: 20 },
          { text: 'NANAS', points: 14 },
          { text: 'LEMON', points: 10, aliases: ['jeruk', 'belimbing'] },
          { text: 'PEPAYA', points: 8, aliases: ['melon', 'durian'] },
        ],
      },
      {
        id: 'fm1_5',
        question: 'Sebutkan warna yang paling sering dipakai untuk mobil di jalanan!',
        answers: [
          { text: 'HITAM', points: 36, aliases: ['black'] },
          { text: 'PUTIH', points: 32, aliases: ['white'] },
          { text: 'SILVER', points: 16, aliases: ['perak', 'abu', 'abu abu'] },
          { text: 'MERAH', points: 10, aliases: ['red'] },
          { text: 'BIRU', points: 6, aliases: ['blue'] },
        ],
      },
    ],
  },
  {
    id: 'fm2',
    title: 'Set 2 — Harian & Santai',
    questions: [
      {
        id: 'fm2_1',
        question: 'Sebutkan lauk pendamping yang hampir selalu ada bersama nasi goreng!',
        answers: [
          { text: 'TELUR', points: 40, aliases: ['telor', 'ceplok', 'dadar'] },
          { text: 'KERUPUK', points: 26, aliases: ['krupuk', 'emping'] },
          { text: 'AYAM SUWIR', points: 16, aliases: ['ayam', 'sosis', 'bakso'] },
          { text: 'TIMUN', points: 10, aliases: ['acar', 'tomat'] },
          { text: 'BAWANG GOR', points: 8, aliases: ['bawang goreng', 'sambal'] },
        ],
      },
      {
        id: 'fm2_2',
        question: 'Sebutkan hewan yang sering dipelihara di rumah!',
        answers: [
          { text: 'KUCING', points: 46, aliases: ['cat'] },
          { text: 'ANJING', points: 24, aliases: ['dog'] },
          { text: 'IKAN', points: 14, aliases: ['cupang', 'koi', 'akuarium'] },
          { text: 'BURUNG', points: 10, aliases: ['lovebird', 'kenari'] },
          { text: 'HAMSTER', points: 6, aliases: ['kelinci', 'kura kura'] },
        ],
      },
      {
        id: 'fm2_3',
        question: 'Sebutkan bagian tubuh yang paling sering pegal setelah kerja!',
        answers: [
          { text: 'PUNGGUNG', points: 34, aliases: ['pinggang', 'belakang'] },
          { text: 'LEHER', points: 26, aliases: ['tengkuk'] },
          { text: 'BAHU', points: 18, aliases: ['pundak'] },
          { text: 'KAKI', points: 14, aliases: ['betis', 'telapak'] },
          { text: 'MATA', points: 8, aliases: ['kepala', 'tangan'] },
        ],
      },
      {
        id: 'fm2_4',
        question: 'Sebutkan benda yang wajib dibawa saat pergi ke pantai!',
        answers: [
          { text: 'KACAMATA', points: 32, aliases: ['kacamata hitam', 'sunglasses'] },
          { text: 'SUNSCREEN', points: 26, aliases: ['sunblock', 'tabir surya'] },
          { text: 'SANDAL', points: 18, aliases: ['sendal', 'jepit'] },
          { text: 'TOPI', points: 14, aliases: ['baju ganti', 'handuk'] },
          { text: 'KAMERA HP', points: 10, aliases: ['hp', 'kamera', 'tikar'] },
        ],
      },
      {
        id: 'fm2_5',
        question: 'Sebutkan nama hari yang paling ditunggu pekerja kantoran!',
        answers: [
          { text: 'SABTU', points: 38, aliases: ['weekend'] },
          { text: 'JUMAT', points: 32, aliases: ['tgif'] },
          { text: 'MINGGU', points: 22, aliases: ['ahad'] },
          { text: 'SENIN', points: 5 },
          { text: 'KAMIS', points: 3 },
        ],
      },
    ],
  },
];

const CUSTOM_QUESTIONS_KEY = 'familiada_custom_questions_v1';

export function loadCustomQuestions(): SurveyQuestion[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: SurveyQuestion[]): void {
  try {
    localStorage.setItem(CUSTOM_QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // ignore storage quota errors
  }
}

const QUESTION_OVERRIDES_KEY = 'familiada_question_overrides_v1';

export function loadQuestionOverrides(): Record<string, SurveyQuestion> {
  try {
    const raw = localStorage.getItem(QUESTION_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveQuestionOverrides(overrides: Record<string, SurveyQuestion>): void {
  try {
    localStorage.setItem(QUESTION_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage quota errors
  }
}

// Normalize Indonesian user input for forgiving fuzzy matching
export function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchSurveyAnswer(
  input: string,
  answers: SurveyAnswer[],
  excludeIndices: number[] = [],
): number {
  const norm = normalizeText(input);
  if (!norm || norm.length < 2) return -1;

  // 1. Exact match on text or alias
  for (let i = 0; i < answers.length; i++) {
    if (excludeIndices.includes(i)) continue;
    const ans = answers[i];
    const target = normalizeText(ans.text);
    if (norm === target) return i;
    if (ans.aliases?.some((al) => normalizeText(al) === norm)) return i;
  }

  // 2. Substring / word overlap match
  for (let i = 0; i < answers.length; i++) {
    if (excludeIndices.includes(i)) continue;
    const ans = answers[i];
    const target = normalizeText(ans.text);
    if (target.includes(norm) && norm.length >= 3) return i;
    if (norm.includes(target) && target.length >= 3) return i;

    if (
      ans.aliases?.some((al) => {
        const na = normalizeText(al);
        return (
          (na.length >= 3 && (norm.includes(na) || na.includes(norm))) ||
          (na.length === 2 && norm.split(' ').includes(na))
        );
      })
    ) {
      return i;
    }
  }

  return -1;
}

export function fitLedText(text: string, maxLen: number): string {
  const clean = text.toUpperCase().replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen).trimEnd();
}

// Randomly select between 3 and 8 answers (inclusive) for each round
export function pickRandomAnswerCount(maxAvailable = 8): number {
  const upper = Math.max(1, Math.min(8, maxAvailable));
  const lower = Math.min(3, upper);
  return lower + Math.floor(Math.random() * (upper - lower + 1));
}

// Slice top N answers and rescale points proportionally so total sums cleanly to 100
export function buildRoundAnswers(
  answers: SurveyAnswer[],
  targetCount: number,
): SurveyAnswer[] {
  const sorted = [...answers].sort((a, b) => b.points - a.points);
  const count = Math.max(1, Math.min(8, targetCount, sorted.length));
  const picked = sorted.slice(0, count);
  const totalRaw = picked.reduce((sum, a) => sum + Math.max(1, a.points), 0);
  if (totalRaw <= 0) return picked;

  const scaled = picked.map((a) => ({
    ...a,
    points: Math.max(1, Math.round((Math.max(1, a.points) / totalRaw) * 100)),
  }));

  // Adjust rounding difference on the #1 answer so exact sum = 100
  const scaledSum = scaled.reduce((sum, a) => sum + a.points, 0);
  const diff = 100 - scaledSum;
  if (diff !== 0) {
    scaled[0].points = Math.max(1, scaled[0].points + diff);
  }

  return scaled.sort((a, b) => b.points - a.points);
}
