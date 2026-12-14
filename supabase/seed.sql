insert into public.schedules (weekday, title, starts_at, display_order) values
  (0, '{"en":"Evening Aarti","ne":"सन्ध्या आरती"}', '07:00', 1),
  (1, '{"en":"Community Pooja & Aarti","ne":"सामुदायिक पूजा र आरती"}', '10:30', 2),
  (2, '{"en":"Bhajan & Aarti","ne":"भजन र आरती"}', '11:00', 3);

insert into public.events (slug, title, summary, details, starts_at, location, status, published_at) values
  ('navaratri-community-evening', '{"en":"Navaratri Community Evening","ne":"नवरात्रि सामुदायिक साँझ"}', '{"en":"Sample event · 6:00 PM","ne":"नमुना कार्यक्रम · साँझ ६:००"}', '{"en":"Sample event awaiting temple approval.","ne":"मन्दिरको स्वीकृति पर्खिरहेको नमुना कार्यक्रम।"}', '2027-10-12 18:00:00-04', '{"en":"Temple","ne":"मन्दिर"}', 'published', now()),
  ('family-seva-saturday', '{"en":"Family Seva Saturday","ne":"पारिवारिक सेवा शनिबार"}', '{"en":"Sample event · 9:30 AM","ne":"नमुना कार्यक्रम · बिहान ९:३०"}', '{"en":"Sample event awaiting temple approval.","ne":"मन्दिरको स्वीकृति पर्खिरहेको नमुना कार्यक्रम।"}', '2027-11-20 09:30:00-05', '{"en":"Temple","ne":"मन्दिर"}', 'published', now()),
  ('deepavali-celebration', '{"en":"Deepavali Celebration","ne":"दीपावली उत्सव"}', '{"en":"Sample event · 5:30 PM","ne":"नमुना कार्यक्रम · साँझ ५:३०"}', '{"en":"Sample event awaiting temple approval.","ne":"मन्दिरको स्वीकृति पर्खिरहेको नमुना कार्यक्रम।"}', '2027-12-01 17:30:00-05', '{"en":"Temple","ne":"मन्दिर"}', 'published', now());

insert into public.services (slug, title, summary, display_order) values
  ('temple-pooja', '{"en":"Pooja at the Temple","ne":"मन्दिरमा पूजा"}', '{"en":"Request a priest-led ceremony at the Mandir for your family or a special occasion.","ne":"परिवार वा विशेष अवसरका लागि मन्दिरमा पुजारीद्वारा गरिने पूजा अनुरोध गर्नुहोस्।"}', 1),
  ('home-ceremony', '{"en":"Home Ceremony","ne":"घरमा धार्मिक विधि"}', '{"en":"Ask about Griha Pravesh, Satyanarayan Pooja, and other home services.","ne":"गृह प्रवेश, सत्यनारायण पूजा र अन्य गृह सेवाबारे सोध्नुहोस्।"}', 2),
  ('life-event', '{"en":"Life Event Blessings","ne":"जीवन संस्कार आशीर्वाद"}', '{"en":"Coordinate blessings for weddings, birthdays, anniversaries, and memorials.","ne":"विवाह, जन्मदिन, वार्षिकोत्सव र स्मृतिका लागि आशीर्वाद समन्वय गर्नुहोस्।"}', 3);

insert into public.donation_tiers (title, amount_cents, frequency, display_order) values
  ('{"en":"Community supporter","ne":"सामुदायिक सहयोगी"}', 2500, 'once', 1),
  ('{"en":"Mandir sustainer","ne":"मन्दिर सहयोगकर्ता"}', 5100, 'once', 2),
  ('{"en":"Monthly seva","ne":"मासिक सेवा"}', 2100, 'monthly', 3);
