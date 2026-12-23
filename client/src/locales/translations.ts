import en from './en.json';
import hi from './hi.json';

type TranslationPack = typeof en;

const makePack = (overrides: Partial<{
  brandTagline: string;
  home: string;
  schemes: string;
  scholarships: string;
  jobs: string;
  eligibilityChecker: string;
  login: string;
  register: string;
  headline: string;
  subtitle: string;
  primaryCta: string;
  secondaryCta: string;
  browseCategory: string;
}>): TranslationPack => ({
  ...en,
  brand: {
    ...en.brand,
    tagline: overrides.brandTagline ?? en.brand.tagline,
  },
  nav: {
    ...en.nav,
    home: overrides.home ?? en.nav.home,
    schemes: overrides.schemes ?? en.nav.schemes,
    scholarships: overrides.scholarships ?? en.nav.scholarships,
    jobs: overrides.jobs ?? en.nav.jobs,
    eligibilityChecker: overrides.eligibilityChecker ?? en.nav.eligibilityChecker,
    login: overrides.login ?? en.nav.login,
    register: overrides.register ?? en.nav.register,
  },
  hero: {
    ...en.hero,
    headline: overrides.headline ?? en.hero.headline,
    subtitle: overrides.subtitle ?? en.hero.subtitle,
    primaryCta: overrides.primaryCta ?? en.hero.primaryCta,
    secondaryCta: overrides.secondaryCta ?? en.hero.secondaryCta,
  },
  sections: {
    ...en.sections,
    browseCategory: overrides.browseCategory ?? en.sections.browseCategory,
  },
});

export const LOCALE_RESOURCES: Record<string, { translation: TranslationPack }> = {
  en: { translation: en },
  hi: { translation: hi },
  bn: {
    translation: makePack({
      home: 'হোম',
      schemes: 'প্রকল্প',
      scholarships: 'বৃত্তি',
      jobs: 'সরকারি চাকরি',
      eligibilityChecker: 'যোগ্যতা যাচাই',
      login: 'লগইন',
      register: 'নিবন্ধন',
      headline: 'আপনার জন্য তৈরি सरकारी সুযোগ খুঁজুন',
      subtitle: 'আপনার যোগ্যতা, শিক্ষা এবং প্রয়োজন অনুযায়ী সরকারি প্রকল্প, বৃত্তি ও চাকরি খুঁজুন।',
      primaryCta: 'আমার সুযোগ খুঁজুন',
      secondaryCta: 'সব প্রকল্প দেখুন',
      browseCategory: 'বিভাগ অনুযায়ী খুঁজুন',
    }),
  },
  mr: {
    translation: makePack({
      home: 'मुख्यपृष्ठ',
      schemes: 'योजना',
      scholarships: 'शिष्यवृत्ती',
      jobs: 'सरकारी नोकऱ्या',
      eligibilityChecker: 'पात्रता तपासा',
      login: 'लॉगिन',
      register: 'नोंदणी',
      headline: 'तुमच्यासाठी बनवलेल्या सरकारी संधी शोधा',
      subtitle: 'तुमची पात्रता, शिक्षण आणि गरजेनुसार सरकारी योजना, शिष्यवृत्ती आणि नोकऱ्या शोधा.',
      primaryCta: 'माझ्या संधी शोधा',
      secondaryCta: 'सर्व योजना पहा',
      browseCategory: 'श्रेणीनुसार शोधा',
    }),
  },
  te: {
    translation: makePack({
      home: 'హోమ్',
      schemes: 'పథకాలు',
      scholarships: 'స్కాలర్‌షిప్‌లు',
      jobs: 'ప్రభుత్వ ఉద్యోగాలు',
      eligibilityChecker: 'అర్హత తనిఖీ',
      login: 'లాగిన్',
      register: 'నమోదు',
      headline: 'మీ కోసం రూపొందించిన ప్రభుత్వ అవకాశాలను కనుగొనండి',
      subtitle: 'మీ అర్హత, విద్య మరియు అవసరాలకు తగిన ప్రభుత్వ పథకాలు, స్కాలర్‌షిప్‌లు మరియు ఉద్యోగాలను పొందండి.',
      primaryCta: 'నా అవకాశాలను కనుగొనండి',
      secondaryCta: 'అన్ని పథకాలు చూడండి',
      browseCategory: 'వర్గం వారీగా చూడండి',
    }),
  },
  ta: {
    translation: makePack({
      home: 'முகப்பு',
      schemes: 'திட்டங்கள்',
      scholarships: 'உதவித்தொகை',
      jobs: 'அரசு வேலைகள்',
      eligibilityChecker: 'தகுதி சரிபார்ப்பு',
      login: 'உள்நுழைக',
      register: 'பதிவு செய்க',
      headline: 'உங்களுக்காக உருவாக்கப்பட்ட அரசு வாய்ப்புகளைக் கண்டறியுங்கள்',
      subtitle: 'உங்கள் தகுதி, கல்வி மற்றும் தேவைகளுக்கு ஏற்ப அரசு திட்டங்கள், உதவித்தொகை மற்றும் வேலைகளைப் பெறுங்கள்.',
      primaryCta: 'என் வாய்ப்புகளைக் கண்டறி',
      secondaryCta: 'அனைத்து திட்டங்கள்',
      browseCategory: 'வகை வாரியாகத் தேடுங்கள்',
    }),
  },
  gu: {
    translation: makePack({
      home: 'હોમ',
      schemes: 'યોજનાઓ',
      scholarships: 'શિષ્યવૃત્તિ',
      jobs: 'સરકારી નોકરીઓ',
      eligibilityChecker: 'પાત્રતા તપાસો',
      login: 'લૉગિન',
      register: 'નોંધણી',
      headline: 'તમારા માટે બનેલી સરકારી તકો શોધો',
      subtitle: 'તમારી પાત્રતા, શિક્ષણ અને જરૂરિયાતો મુજબ સરકારી યોજનાઓ, શિષ્યવૃત્તિ અને નોકરીઓ મેળવો.',
      primaryCta: 'મારી તકો શોધો',
      secondaryCta: 'બધી યોજનાઓ જુઓ',
      browseCategory: 'શ્રેણી મુજબ શોધો',
    }),
  },
  ur: {
    translation: makePack({
      home: 'ہوم',
      schemes: 'اسکیمیں',
      scholarships: 'اسکالرشپ',
      jobs: 'سرکاری نوکریاں',
      eligibilityChecker: 'اہلیت چیک کریں',
      login: 'لاگ ان',
      register: 'رجسٹر',
      headline: 'اپنے لیے موزوں سرکاری مواقع تلاش کریں',
      subtitle: 'اپنی اہلیت، تعلیم اور ضروریات کے مطابق سرکاری اسکیمیں، اسکالرشپس اور ملازمتیں پائیں۔',
      primaryCta: 'میرے مواقع تلاش کریں',
      secondaryCta: 'تمام اسکیمیں دیکھیں',
      browseCategory: 'زمرے کے لحاظ سے دیکھیں',
    }),
  },
  kn: {
    translation: makePack({
      home: 'ಮುಖಪುಟ',
      schemes: 'ಯೋಜನೆಗಳು',
      scholarships: 'ವಿದ್ಯಾರ್ಥಿವೇತನ',
      jobs: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳು',
      eligibilityChecker: 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
      login: 'ಲಾಗಿನ್',
      register: 'ನೋಂದಣಿ',
      headline: 'ನಿಮಗಾಗಿ ರೂಪಿಸಲಾದ ಸರ್ಕಾರಿ ಅವಕಾಶಗಳನ್ನು ಹುಡುಕಿ',
      subtitle: 'ನಿಮ್ಮ ಅರ್ಹತೆ, ಶಿಕ್ಷಣ ಮತ್ತು ಅಗತ್ಯಗಳಿಗೆ ತಕ್ಕ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು, ವಿದ್ಯಾರ್ಥಿವೇತನ ಮತ್ತು ಉದ್ಯೋಗಗಳನ್ನು ಪಡೆಯಿರಿ.',
      primaryCta: 'ನನ್ನ ಅವಕಾಶಗಳನ್ನು ಹುಡುಕಿ',
      secondaryCta: 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು',
      browseCategory: 'ವರ್ಗದ ಪ್ರಕಾರ ಹುಡುಕಿ',
    }),
  },
  or: {
    translation: makePack({
      home: 'ହୋମ୍',
      schemes: 'ଯୋଜନା',
      scholarships: 'ଛାତ୍ରବୃତ୍ତି',
      jobs: 'ସରକାରୀ ଚାକିରି',
      eligibilityChecker: 'ଯୋଗ୍ୟତା ଯାଞ୍ଚ',
      login: 'ଲଗଇନ୍',
      register: 'ପଞ୍ଜୀକରଣ',
      headline: 'ଆପଣଙ୍କ ପାଇଁ ସରକାରୀ ସୁଯୋଗ ଖୋଜନ୍ତୁ',
      primaryCta: 'ମୋ ସୁଯୋଗ ଖୋଜନ୍ତୁ',
      secondaryCta: 'ସବୁ ଯୋଜନା ଦେଖନ୍ତୁ',
      browseCategory: 'ବର୍ଗ ଅନୁସାରେ ଖୋଜନ୍ତୁ',
    }),
  },
  ml: {
    translation: makePack({
      home: 'ഹോം',
      schemes: 'പദ്ധതികൾ',
      scholarships: 'സ്കോളർഷിപ്പുകൾ',
      jobs: 'സർക്കാർ ജോലികൾ',
      eligibilityChecker: 'യോഗ്യത പരിശോധന',
      login: 'ലോഗിൻ',
      register: 'രജിസ്റ്റർ',
      headline: 'നിങ്ങൾക്കായി തയ്യാറാക്കിയ സർക്കാർ അവസരങ്ങൾ കണ്ടെത്തൂ',
      primaryCta: 'എന്റെ അവസരങ്ങൾ കണ്ടെത്തുക',
      secondaryCta: 'എല്ലാ പദ്ധതികളും കാണുക',
      browseCategory: 'വിഭാഗം തിരിച്ച് തിരയുക',
    }),
  },
  pa: {
    translation: makePack({
      home: 'ਮੁੱਖ ਪੰਨਾ',
      schemes: 'ਯੋਜਨਾਵਾਂ',
      scholarships: 'ਵਜ਼ੀਫ਼ੇ',
      jobs: 'ਸਰਕਾਰੀ ਨੌਕਰੀਆਂ',
      eligibilityChecker: 'ਯੋਗਤਾ ਜਾਂਚ',
      login: 'ਲੌਗਇਨ',
      register: 'ਰਜਿਸਟਰ',
      headline: 'ਆਪਣੇ ਲਈ ਬਣੇ ਸਰਕਾਰੀ ਮੌਕੇ ਲੱਭੋ',
      subtitle: 'ਆਪਣੀ ਯੋਗਤਾ, ਸਿੱਖਿਆ ਅਤੇ ਲੋੜਾਂ ਅਨੁਸਾਰ ਸਰਕਾਰੀ ਯੋਜਨਾਵਾਂ, ਵਜ਼ੀਫ਼ੇ ਅਤੇ ਨੌਕਰੀਆਂ ਲੱਭੋ।',
      primaryCta: 'ਮੇਰੇ ਮੌਕੇ ਲੱਭੋ',
      secondaryCta: 'ਸਾਰੀਆਂ ਯੋਜਨਾਵਾਂ ਵੇਖੋ',
      browseCategory: 'ਸ਼੍ਰੇਣੀ ਅਨੁਸਾਰ ਖੋਜੋ',
    }),
  },
  as: {
    translation: makePack({
      home: 'গৃহপৃষ্ঠা',
      schemes: 'আঁচনিসমূহ',
      scholarships: 'বৃত্তি',
      jobs: 'চৰকাৰী চাকৰি',
      eligibilityChecker: 'যোগ্যতা পৰীক্ষা',
      login: 'লগইন',
      register: 'পঞ্জীয়ন',
      headline: 'আপোনাৰ বাবে উপযোগী চৰকাৰী সুযোগ বিচাৰক',
      primaryCta: 'মোৰ সুযোগ বিচাৰক',
      secondaryCta: 'সকলো আঁচনি চাওক',
    }),
  },
  mai: {
    translation: makePack({
      home: 'होम',
      schemes: 'योजना',
      scholarships: 'छात्रवृत्ति',
      jobs: 'सरकारी नौकरी',
      eligibilityChecker: 'पात्रता जांच',
      headline: 'अहाँ लेल बनल सरकारी अवसर खोजू',
      primaryCta: 'हमर अवसर खोजू',
      secondaryCta: 'सभ योजना देखू',
    }),
  },
  sat: {
    translation: makePack({
      home: 'ᱚᱲᱟᱜ',
      schemes: 'ᱡᱚᱡᱚᱱᱟ',
      scholarships: 'ᱥᱠᱚᱞᱟᱨᱥᱤᱯ',
      jobs: 'ᱥᱚᱨᱠᱟᱨᱤ ᱪᱟᱹᱠᱨᱤ',
      eligibilityChecker: 'যোগ্যᱛᱟ ᱛᱚᱞᱟᱥ',
    }),
  },
  ks: {
    translation: makePack({
      home: 'گھر',
      schemes: 'اسکیمہٕ',
      scholarships: 'اسکالرشپ',
      jobs: 'سرکٲری نوکری',
      eligibilityChecker: 'اہلیت چیک',
    }),
  },
  ne: {
    translation: makePack({
      home: 'गृहपृष्ठ',
      schemes: 'योजनाहरू',
      scholarships: 'छात्रवृत्ति',
      jobs: 'सरकारी जागिर',
      eligibilityChecker: 'योग्यता जाँच',
      login: 'लगइन',
      register: 'दर्ता',
      headline: 'तपाईंको लागि बनेका सरकारी अवसरहरू खोज्नुहोस्',
      primaryCta: 'मेरा अवसरहरू खोज्नुहोस्',
      secondaryCta: 'सबै योजनाहरू हेर्नुहोस्',
    }),
  },
  kok: {
    translation: makePack({
      home: 'मुखेल पान',
      schemes: 'येवजण्यो',
      scholarships: 'शिष्यवृत्ती',
      jobs: 'सरकारी नोकऱ्यो',
      eligibilityChecker: 'पात्रता तपासणी',
    }),
  },
  sd: {
    translation: makePack({
      home: 'گھر',
      schemes: 'اسڪيمون',
      scholarships: 'اسڪالرشپ',
      jobs: 'سرڪاري نوڪريون',
      eligibilityChecker: 'اهليت چيڪ',
    }),
  },
  doi: {
    translation: makePack({
      home: 'घर',
      schemes: 'जोजनां',
      scholarships: 'वजीफे',
      jobs: 'सरकारी नौकरियां',
      eligibilityChecker: 'योग्यता जांच',
    }),
  },
  mni: {
    translation: makePack({
      home: 'ꯃꯌꯨꯝ',
      schemes: 'ꯊꯧꯔꯥꯡꯁꯤꯡ',
      scholarships: 'ꯁ꯭ꯀꯣꯂꯔꯁꯤꯞ',
      jobs: 'ꯂꯩꯉꯥꯛꯀꯤ ꯊꯕꯛ',
      eligibilityChecker: 'ꯌꯥꯕꯥ ꯌꯦꯡꯕꯥ',
    }),
  },
  brx: {
    translation: makePack({
      home: 'नखर',
      schemes: 'थांखिफोर',
      scholarships: 'स्कलारसिप',
      jobs: 'सरकारि साख्रि',
      eligibilityChecker: 'योग्यता नायबिजिरनाय',
    }),
  },
  sa: {
    translation: makePack({
      home: 'मुख्यपृष्ठम्',
      schemes: 'योजनाः',
      scholarships: 'छात्रवृत्तयः',
      jobs: 'सर्वकारीयवृत्तयः',
      eligibilityChecker: 'पात्रतापरीक्षा',
      login: 'प्रवेशः',
      register: 'पञ्जीकरणम्',
      headline: 'भवते निर्मितानि सर्वकारीयावसराणि अन्विष्यन्तु',
      primaryCta: 'मम अवसराणि अन्विष्यतु',
      secondaryCta: 'सर्वाः योजनाः पश्यतु',
    }),
  },
  bho: {
    translation: makePack({
      home: 'होम',
      schemes: 'योजना',
      scholarships: 'छात्रवृत्ति',
      jobs: 'सरकारी नौकरी',
      eligibilityChecker: 'पात्रता जाँच',
      login: 'लॉगिन',
      register: 'रजिस्टर',
      headline: 'रउआ खातिर बनल सरकारी मौका खोजीं',
      subtitle: 'अपना योग्यता, पढ़ाई आ जरूरत के हिसाब से सरकारी योजना, छात्रवृत्ति आ नौकरी पाईं।',
      primaryCta: 'हमर मौका खोजीं',
      secondaryCta: 'सभ योजना देखीं',
      browseCategory: 'श्रेणी के हिसाब से खोजीं',
    }),
  },
  raj: {
    translation: makePack({
      home: 'होम',
      schemes: 'योजनावां',
      scholarships: 'छात्रवृत्ति',
      jobs: 'सरकारी नौकरी',
      eligibilityChecker: 'पात्रता जांच',
      headline: 'थांके लिए बणी सरकारी मौकां ने ढूंढो',
      primaryCta: 'म्हारा मौका ढूंढो',
      secondaryCta: 'सगळी योजनावां देखो',
    }),
  },
};
