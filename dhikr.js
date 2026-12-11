// Default Dhikr library. Starter set only. Every entry carries `review: 'pending'`:
// Arabic text and references MUST be checked by a qualified reviewer before public launch
// (see docs/CONTENT_SOURCES.md). Authenticity grades are intentionally NOT stated here.
// No entry here is a Quran verse (Quran text only ever comes from the verified Quran provider).

export const DHIKR = [
  {
    id: 'subhanallah', ar: 'سُبْحَانَ اللَّهِ', translit: 'Subhanallah', bnPron: 'সুবহানাল্লাহ',
    en: 'Glory be to Allah.', bn: 'আল্লাহ মহাপবিত্র।',
    ref: 'Sahih Muslim 595 (33 times after prayer)', defaultTarget: 33, review: 'pending',
  },
  {
    id: 'alhamdulillah', ar: 'الْحَمْدُ لِلَّهِ', translit: 'Alhamdulillah', bnPron: 'আলহামদুলিল্লাহ',
    en: 'All praise is for Allah.', bn: 'সমস্ত প্রশংসা আল্লাহর জন্য।',
    ref: 'Sahih Muslim 595 (33 times after prayer)', defaultTarget: 33, review: 'pending',
  },
  {
    id: 'allahu-akbar', ar: 'اللَّهُ أَكْبَرُ', translit: 'Allahu Akbar', bnPron: 'আল্লাহু আকবার',
    en: 'Allah is the Greatest.', bn: 'আল্লাহ সবচেয়ে বড়।',
    ref: 'Sahih Muslim 595 (34 times after prayer)', defaultTarget: 34, review: 'pending',
  },
  {
    id: 'la-ilaha-illallah', ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', translit: 'La ilaha illallah', bnPron: 'লা ইলাহা ইল্লাল্লাহ',
    en: 'There is no god but Allah.', bn: 'আল্লাহ ছাড়া কোনো ইলাহ (উপাস্য) নেই।',
    ref: 'Jami at-Tirmidhi 3383', defaultTarget: 100, review: 'pending',
  },
  {
    id: 'astaghfirullah', ar: 'أَسْتَغْفِرُ اللَّهَ', translit: 'Astaghfirullah', bnPron: 'আস্তাগফিরুল্লাহ',
    en: 'I seek forgiveness from Allah.', bn: 'আমি আল্লাহর কাছে ক্ষমা চাই।',
    ref: 'Sahih Muslim 591 (three times after prayer); Sahih Muslim 2702', defaultTarget: 100, review: 'pending',
  },
  {
    id: 'subhanallahi-wa-bihamdihi', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', translit: 'Subhanallahi wa bihamdihi', bnPron: 'সুবহানাল্লাহি ওয়া বিহামদিহি',
    en: 'Glory and praise be to Allah.', bn: 'আল্লাহ পবিত্র এবং তাঁর প্রশংসা।',
    ref: 'Sahih al-Bukhari 6405; Sahih Muslim 2691 (100 times a day)', defaultTarget: 100, review: 'pending',
  },
  {
    id: 'subhanallahil-azim', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ', translit: 'Subhanallahi wa bihamdihi, Subhanallahil-Azim', bnPron: 'সুবহানাল্লাহি ওয়া বিহামদিহি, সুবহানাল্লাহিল আজিম',
    en: 'Glory and praise be to Allah; glory be to Allah, the Almighty.', bn: 'আল্লাহ পবিত্র ও তাঁর প্রশংসা; মহান আল্লাহ পবিত্র।',
    ref: 'Sahih al-Bukhari 6406; Sahih Muslim 2694', defaultTarget: 33, review: 'pending',
  },
  {
    id: 'la-hawla', ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', translit: 'La hawla wa la quwwata illa billah', bnPron: 'লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহ',
    en: 'There is no power and no strength except with Allah.', bn: 'আল্লাহর সাহায্য ছাড়া কোনো উপায় ও শক্তি নেই।',
    ref: 'Sahih al-Bukhari 6384; Sahih Muslim 2704', defaultTarget: 100, review: 'pending',
  },
  {
    id: 'salawat', ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', translit: 'Allahumma salli ala Muhammad', bnPron: 'আল্লাহুম্মা সাল্লি আলা মুহাম্মাদ',
    en: 'O Allah, send blessings upon Muhammad.', bn: 'হে আল্লাহ, মুহাম্মাদের ওপর রহমত বর্ষণ করুন।',
    ref: 'Sahih Muslim 408 (virtue of sending salawat)', defaultTarget: 100, review: 'pending',
    note: 'Short form for counting. The fuller Salawat Ibrahimiyyah is recited in prayer.',
  },
];

/** Built-in collections: ordered lists of {dhikrId, target}. */
export const COLLECTIONS = [
  { id: 'after-salah', name: { en: 'After prayer (33 / 33 / 34)', bn: 'নামাজের পর (৩৩ / ৩৩ / ৩৪)', ar: 'بعد الصلاة (٣٣ / ٣٣ / ٣٤)' },
    items: [{ dhikrId: 'subhanallah', target: 33 }, { dhikrId: 'alhamdulillah', target: 33 }, { dhikrId: 'allahu-akbar', target: 34 }], ref: 'Sahih Muslim 595' },
  { id: 'daily-hundred', name: { en: 'Daily hundred', bn: 'দৈনিক একশ', ar: 'المئة اليومية' },
    items: [{ dhikrId: 'subhanallahi-wa-bihamdihi', target: 100 }, { dhikrId: 'astaghfirullah', target: 100 }, { dhikrId: 'salawat', target: 100 }], ref: null },
  { id: 'light-words', name: { en: 'Light on the tongue', bn: 'জবানে হালকা', ar: 'خفيفتان على اللسان' },
    items: [{ dhikrId: 'subhanallahil-azim', target: 33 }], ref: 'Sahih al-Bukhari 6406' },
];

export const dhikrById = (id) => DHIKR.find((d) => d.id === id);
