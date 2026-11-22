import { useI18n } from "@/i18n/I18nProvider";

export function PageHero({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  const { t } = useI18n();
  return (
    <section className="bg-blush-gradient">
      <div className="container-v py-16 md:py-24 text-center animate-rise">
        <p className="eyebrow">{t(eyebrow)}</p>
        <h1 className="text-5xl md:text-6xl mt-3">{t(title)}</h1>
        {text && <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">{t(text)}</p>}
      </div>
    </section>
  );
}
export function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  const { t } = useI18n();
  return (<div className="text-center mb-10"><p className="eyebrow">✿ {t(eyebrow)}</p><h2 className="text-4xl md:text-5xl mt-2">{t(title)}</h2></div>);
}
