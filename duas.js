// Dua & Azkar starter library. NOT exhaustive. Every entry is `review: 'pending'`:
// a qualified reviewer must verify Arabic, translation and reference before public launch.
// `authenticity` is null on purpose: this app never invents hadith gradings. Show a
// grade only when an admin has recorded it with a source (see admin workflow in docs).
// No Quran verses are stored here; Quran text comes only from the verified Quran provider.
// The Travel category is intentionally empty until verified entries are supplied.

export const DUA_CATEGORIES = ['morning', 'evening', 'afterSalah', 'sleeping', 'eating', 'travel', 'daily', 'protection', 'general'];

export const DUAS = [
  {
    id: 'sayyid-istighfar', categories: ['morning', 'evening', 'general'],
    ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    translit: "Allahumma anta Rabbi la ilaha illa ant, khalaqtani wa ana 'abduk, wa ana 'ala 'ahdika wa wa'dika mastata't. A'udhu bika min sharri ma sana't. Abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li, fa innahu la yaghfirudh-dhunuba illa ant.",
    bnPron: 'আল্লাহুম্মা আনতা রব্বি লা ইলাহা ইল্লা আনতা, খালাক্বতানি ওয়া আনা আব্দুকা, ওয়া আনা আলা আহদিকা ওয়া ওয়া\'দিকা মাসতাতা\'তু। আঊযু বিকা মিন শাররি মা সানা\'তু। আবূউ লাকা বিনি\'মাতিকা আলাইয়্যা, ওয়া আবূউ বিযাম্বি ফাগফির লী, ফাইন্নাহু লা ইয়াগফিরুয যুনূবা ইল্লা আনতা।',
    en: 'O Allah, You are my Lord; there is no god but You. You created me and I am Your servant, and I keep Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for none forgives sins except You.',
    bn: 'হে আল্লাহ, আপনি আমার রব; আপনি ছাড়া কোনো ইলাহ নেই। আপনি আমাকে সৃষ্টি করেছেন, আমি আপনার বান্দা, এবং যথাসাধ্য আপনার অঙ্গীকার ও প্রতিশ্রুতির ওপর আছি। আমি যা করেছি তার অনিষ্ট থেকে আপনার আশ্রয় চাই। আমার ওপর আপনার নিয়ামত স্বীকার করছি এবং আমার গুনাহও স্বীকার করছি; তাই আমাকে ক্ষমা করুন, কারণ আপনি ছাড়া কেউ গুনাহ ক্ষমা করে না।',
    ref: 'Sahih al-Bukhari 6306', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'protection-bismillah', categories: ['morning', 'evening', 'protection'],
    ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    translit: "Bismillahilladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa huwas-Sami'ul-'Alim.",
    bnPron: 'বিসমিল্লাহিল্লাযি লা ইয়াদুররু মা\'আসমিহি শাইউন ফিল আরদি ওয়া লা ফিস সামা\'ই ওয়া হুওয়াস সামী\'উল আলীম।',
    en: 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.',
    bn: 'আল্লাহর নামে, যাঁর নামের সঙ্গে আসমান ও জমিনের কোনো কিছুই ক্ষতি করতে পারে না; তিনি সর্বশ্রোতা, সর্বজ্ঞ।',
    ref: 'Sunan Abi Dawud 5088; Jami at-Tirmidhi 3388', repetition: 'Three times in the morning and evening (as reported in the sources above)', authenticity: null, review: 'pending',
  },
  {
    id: 'after-salah-salam', categories: ['afterSalah'],
    ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    translit: "Allahumma antas-Salam wa minkas-salam, tabarakta ya dhal-jalali wal-ikram.",
    bnPron: 'আল্লাহুম্মা আনতাস সালাম, ওয়া মিনকাস সালাম, তাবারাকতা ইয়া যাল জালালি ওয়াল ইকরাম।',
    en: 'O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of majesty and honor.',
    bn: 'হে আল্লাহ, আপনি শান্তিময় এবং আপনার কাছ থেকেই শান্তি আসে। হে মহিমা ও সম্মানের অধিকারী, আপনি বরকতময়।',
    ref: 'Sahih Muslim 591', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'after-salah-tasbih', categories: ['afterSalah', 'general'],
    ar: 'سُبْحَانَ اللَّهِ • الْحَمْدُ لِلَّهِ • اللَّهُ أَكْبَرُ',
    translit: 'Subhanallah (33), Alhamdulillah (33), Allahu Akbar (34)',
    bnPron: 'সুবহানাল্লাহ (৩৩), আলহামদুলিল্লাহ (৩৩), আল্লাহু আকবার (৩৪)',
    en: 'Glory be to Allah (33), all praise is for Allah (33), Allah is the Greatest (34).',
    bn: 'আল্লাহ মহাপবিত্র (৩৩), সমস্ত প্রশংসা আল্লাহর (৩৩), আল্লাহ সবচেয়ে বড় (৩৪)।',
    ref: 'Sahih Muslim 595', repetition: '33 / 33 / 34 after each prayer (as reported in the source above)', authenticity: null, review: 'pending', tasbihCollection: 'after-salah',
  },
  {
    id: 'sleep-name', categories: ['sleeping'],
    ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    translit: "Bismika Allahumma amutu wa ahya.",
    bnPron: 'বিসমিকাল্লাহুম্মা আমূতু ওয়া আহইয়া।',
    en: 'In Your name, O Allah, I die and I live.',
    bn: 'হে আল্লাহ, আপনার নামেই আমি মরি (ঘুমাই) এবং বাঁচি (জাগি)।',
    ref: 'Sahih al-Bukhari 6324', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'wake-up', categories: ['sleeping', 'daily'],
    ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    translit: "Alhamdu lillahilladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
    bnPron: 'আলহামদুলিল্লাহিল্লাযি আহইয়ানা বা\'দা মা আমাতানা ওয়া ইলাইহিন নুশূর।',
    en: 'All praise is for Allah who gave us life after causing us to die, and to Him is the resurrection.',
    bn: 'সমস্ত প্রশংসা আল্লাহর, যিনি আমাদের মৃত্যুর (ঘুমের) পর জীবিত করেছেন, এবং তাঁর কাছেই পুনরুত্থান।',
    ref: 'Sahih al-Bukhari 6312', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'eat-before', categories: ['eating'],
    ar: 'بِسْمِ اللَّهِ',
    translit: 'Bismillah.',
    bnPron: 'বিসমিল্লাহ।',
    en: 'In the name of Allah.',
    bn: 'আল্লাহর নামে (শুরু করছি)।',
    ref: 'Sunan Abi Dawud 3767; Jami at-Tirmidhi 1858', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'eat-after', categories: ['eating'],
    ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    translit: "Alhamdu lillahilladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
    bnPron: 'আলহামদুলিল্লাহিল্লাযি আত\'আমানি হাযা ওয়া রাযাক্বানীহি মিন গাইরি হাওলিন মিন্নী ওয়া লা কুওওয়াহ।',
    en: 'All praise is for Allah who fed me this and provided it for me, without any power or strength from me.',
    bn: 'সমস্ত প্রশংসা আল্লাহর, যিনি আমাকে এটি খাইয়েছেন এবং আমার কোনো শক্তি ও সামর্থ্য ছাড়াই রিজিক দিয়েছেন।',
    ref: 'Sunan Abi Dawud 4023; Jami at-Tirmidhi 3458', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'leave-home', categories: ['daily', 'protection'],
    ar: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    translit: "Bismillah, tawakkaltu 'alallah, wa la hawla wa la quwwata illa billah.",
    bnPron: 'বিসমিল্লাহি, তাওয়াক্কালতু আলাল্লাহ, ওয়া লা হাওলা ওয়া লা কুওওয়াতা ইল্লা বিল্লাহ।',
    en: 'In the name of Allah, I place my trust in Allah; there is no power and no strength except with Allah.',
    bn: 'আল্লাহর নামে; আমি আল্লাহর ওপর ভরসা করলাম; আল্লাহর সাহায্য ছাড়া কোনো উপায় ও শক্তি নেই।',
    ref: 'Sunan Abi Dawud 5095; Jami at-Tirmidhi 3426', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'seek-refuge-creation', categories: ['protection', 'daily'],
    ar: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translit: "A'udhu bikalimatillahit-tammati min sharri ma khalaq.",
    bnPron: 'আঊযু বিকালিমাতিল্লাহিত তাম্মাতি মিন শাররি মা খালাক্ব।',
    en: "I seek refuge in Allah's perfect words from the evil of what He has created.",
    bn: 'আমি আল্লাহর পরিপূর্ণ বাণীসমূহের মাধ্যমে তাঁর সৃষ্টির অনিষ্ট থেকে আশ্রয় চাই।',
    ref: 'Sahih Muslim 2708', repetition: null, authenticity: null, review: 'pending',
  },
  {
    id: 'steadfast-heart', categories: ['general'],
    ar: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    translit: "Ya Muqallibal-qulub, thabbit qalbi 'ala dinik.",
    bnPron: 'ইয়া মুক্বাল্লিবাল কুলূব, সাব্বিত ক্বালবী আলা দীনিক।',
    en: 'O Turner of hearts, make my heart firm upon Your religion.',
    bn: 'হে অন্তরসমূহের পরিবর্তনকারী, আমার অন্তরকে আপনার দ্বীনের ওপর দৃঢ় রাখুন।',
    ref: 'Jami at-Tirmidhi 2140', repetition: null, authenticity: null, review: 'pending',
  },
];

export const duasByCategory = (cat) => DUAS.filter((d) => d.categories.includes(cat));
export const duaById = (id) => DUAS.find((d) => d.id === id);
