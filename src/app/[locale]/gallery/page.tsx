import Image from "next/image";
import { Images } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { isLocale, text } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const isEn = locale === "en";
  const { gallery } = await getPublicContent();
  const formatDate = (date: string) => new Intl.DateTimeFormat(isEn ? "en-US" : "ne-NP", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

  return <main id="main">
    <PageHero eyebrow={isEn ? "Temple life" : "मन्दिर जीवन"} title={isEn ? "Gallery" : "तस्बिर सङ्ग्रह"} body={isEn ? "Moments of worship, celebration, learning, and community." : "पूजा, उत्सव, शिक्षा र समुदायका स्मरणीय क्षणहरू।"} />
    <section className="section"><div className="shell">
      {gallery.length ? <div className="gallery-collections">{gallery.map((collection) => {
        const cover = collection.photos[0];
        return <details className="gallery-collection" key={collection.id}>
          <summary className="gallery-collection-summary">
            <div className="gallery-cover-media">
              <Image className="gallery-cover-backdrop" src={cover.image_url} alt="" aria-hidden="true" fill sizes="(max-width: 700px) 100vw, 45vw" />
              <Image className="gallery-cover-photo" src={cover.image_url} alt={text(cover.alt_text, locale)} fill sizes="(max-width: 700px) 100vw, 45vw" />
            </div>
            <div className="gallery-collection-copy">
              {collection.celebration_date && <time dateTime={collection.celebration_date}>{formatDate(collection.celebration_date)}</time>}
              <h2 className="serif">{text(collection.title, locale)}</h2>
              {text(collection.caption, locale) && <p>{text(collection.caption, locale)}</p>}
              <span className="gallery-open-label">{isEn ? `View ${collection.photos.length} ${collection.photos.length === 1 ? "photo" : "photos"}` : `${collection.photos.length} तस्बिर हेर्नुहोस्`} <b aria-hidden="true">＋</b></span>
            </div>
          </summary>
          <div className="gallery-photo-grid">
            {collection.photos.map((photo) => <figure className="gallery-photo" key={photo.id}>
              <div className="gallery-photo-frame"><Image src={photo.image_url} alt={text(photo.alt_text, locale)} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" /></div>
              <figcaption>{text(photo.alt_text, locale)}</figcaption>
            </figure>)}
          </div>
        </details>;
      })}</div> : <div className="public-empty"><Images aria-hidden="true" /><h2 className="serif">{isEn ? "Photos are coming soon" : "तस्बिरहरू चाँडै आउँदैछन्"}</h2><p>{isEn ? "Recent celebrations and community moments will be shared here." : "हालैका उत्सव र सामुदायिक क्षणहरू यहाँ साझा गरिनेछन्।"}</p></div>}
    </div></section>
  </main>;
}
