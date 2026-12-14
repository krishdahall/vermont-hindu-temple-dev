export const locales = ["en", "ne"] as const;
export type Locale = (typeof locales)[number];
export type Localized = Record<Locale, string>;

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function text(value: Localized, locale: Locale) {
  return value[locale] || value.en;
}

export const ui = {
  templeName: { en: "Vermont Hindu Temple", ne: "भर्मन्ट हिन्दू मन्दिर" },
  location: { en: "Greater Burlington Area, Vermont", ne: "बर्लिङ्टन र आसपासको क्षेत्र, भर्मन्ट" },
  nav: {
    home: { en: "Home", ne: "गृहपृष्ठ" }, schedule: { en: "Schedule", ne: "तालिका" },
    events: { en: "Events", ne: "कार्यक्रमहरू" }, services: { en: "Pooja Services", ne: "पूजा सेवाहरू" },
    visit: { en: "Plan a Visit", ne: "भ्रमण योजना" }, donate: { en: "Donate", ne: "दान गर्नुहोस्" },
  },
  waitingSchedule: { en: "Weekly worship times will appear here once confirmed.", ne: "साप्ताहिक पूजाको समय निश्चित भएपछि यहाँ प्रकाशित गरिनेछ।" },
  waitingEvents: { en: "Upcoming events will appear here once dates are confirmed.", ne: "मिति निश्चित भएपछि आगामी कार्यक्रमहरू यहाँ प्रकाशित गरिनेछन्।" },
  heroEyebrow: { en: "A spiritual home in the Green Mountain State", ne: "ग्रीन माउन्टेन राज्यमा आध्यात्मिक घर" },
  heroTitle: { en: "Welcome, everyone.", ne: "सबैलाई स्वागत छ।" },
  heroBody: { en: "Join our temple community in the Greater Burlington Area for prayer, celebration, learning, and seva.", ne: "प्रार्थना, उत्सव, सिकाइ र सेवाका लागि बर्लिङ्टन र आसपासको मन्दिर समुदायसँग जोडिनुहोस्।" },
  today: { en: "At the Mandir", ne: "मन्दिरमा" },
  weekly: { en: "Weekly worship schedule", ne: "साप्ताहिक पूजा तालिका" },
  weeklyBody: { en: "Check here for regular worship times and changes on special dates.", ne: "नियमित पूजाको समय र विशेष मितिका परिवर्तनहरू यहाँ हेर्नुहोस्।" },
  offerings: { en: "Ways to connect", ne: "जोडिने तरिकाहरू" },
  offeringsBody: { en: "Request a pooja, join a festival, or stay connected with the temple community.", ne: "पूजा अनुरोध गर्नुहोस्, पर्वमा सहभागी हुनुहोस् वा मन्दिर समुदायसँग जोडिनुहोस्।" },
  events: { en: "Upcoming community events", ne: "आगामी सामुदायिक कार्यक्रमहरू" },
  support: { en: "Online donations are coming soon", ne: "अनलाइन दान सुविधा चाँडै आउँदैछ" },
  supportBody: { en: "We are preparing a secure giving experience. Until then, explore temple services or request a pooja.", ne: "हामी सुरक्षित दान सुविधा तयार गर्दैछौँ। त्यसबेलासम्म मन्दिरका सेवाहरू हेर्नुहोस् वा पूजा अनुरोध गर्नुहोस्।" },
} as const;



