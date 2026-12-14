# Vermont Hindu Temple · भर्मन्ट हिन्दू मन्दिर

**A bilingual community website and staff portal built for the Greater Burlington area of Vermont.**

[Visit the live website](https://vthindutemple.vercel.app/en)

[Public experience](#public-experience) · [Staff portal](#staff--permissions) · [Local setup](#local-setup) · [Security](SECURITY.md)

![Illustrated Vermont mountains at sunset with a temple and a lit diya](public/temple-vermont-hero.png)

I built this project as a volunteer so families can find temple information in English or Nepali and temple staff can keep both versions current without editing code.

## Public experience

Visitors can check worship times and special dates, browse celebrations, read announcements, and request a pooja. Switching languages keeps visitors on the same page. Online donations are marked **coming soon**.

## Engineering highlights

- **Bilingual publishing.** Staff can draft Nepali translations with Gemini, revise individual fields, and save both languages together. Private pooja requests stay out of the translation workflow.
- **Editorial review.** A volunteer can propose a change to a published event while the original stays live. A publisher reviews the proposal before applying it.
- **Access control.** Section permissions govern navigation, server actions, database policies, and media uploads. An activity log records who changed what and when.
- **Community insights.** A staff dashboard tracks visits and selected interactions, including language changes, gallery opens, and service request links. Tracking is limited to the configured production origin.

**Designed and developed by [Krish Dahal](https://github.com/krishdahall)**

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase Auth, Postgres and Storage. The admin portal uses database rules, server validation and an activity log to protect editorial changes. Optional services include Gemini translation and Resend notifications. Donation payments are still coming soon.

## Project notes

The temple serves the Greater Burlington area of Vermont. Public details are published through the staff portal after approval. The hero artwork is an original AI generated illustration and does not depict the temple building.

For setup, environment variables, security checks and deployment, see [Development guide](DEVELOPMENT.md) and [Security](SECURITY.md).
