import type { Locale } from "./types";

export type LocalizedReview = {
  name: string;
  city: string;
  rating: number;
  text: string;
  product: string;
};

export type LocalizedPost = {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  tag: string;
};

export type LocalizedFaq = { question: string; answer: string };

export type LocalizedContent = {
  reviews: LocalizedReview[];
  posts: LocalizedPost[];
  faqs: LocalizedFaq[];
};

const en: LocalizedContent = {
  reviews: [
    { name: "Amira B.", city: "Tunis", rating: 5, text: "The Rose Clay soap changed my skin. Soft, calm and it smells divine.", product: "Rose Clay Soap" },
    { name: "Yasmine K.", city: "Sousse", rating: 5, text: "My Sunday bath ritual is now complete with the lavender salts.", product: "Rose & Lavender Bath Salts" },
    { name: "Leila M.", city: "Sfax", rating: 5, text: "Gifted the Self-Care set to my sister — she adored the packaging.", product: "The Self-Care Ritual Set" },
    { name: "Nour H.", city: "Bizerte", rating: 4, text: "The serum gives such a glow. Delivery was quick and free!", product: "Radiant Rose Serum" },
    { name: "Sarra T.", city: "Nabeul", rating: 5, text: "Finally natural products made here in Tunisia. Proud to use them.", product: "Jasmine & Olive Soap" },
    { name: "Ines R.", city: "Monastir", rating: 5, text: "The body butter melts in, no greasy feeling. I'm on my second jar.", product: "Shea & Argan Body Butter" },
  ],
  posts: [
    { slug: "evening-bath-ritual", title: "A 20-minute evening bath ritual", date: "Nov 12, 2026", excerpt: "How to turn a simple bath into a moment of calm with mineral salts and rose.", tag: "Rituals" },
    { slug: "olive-oil-skin", title: "Why Tunisian olive oil loves your skin", date: "Oct 28, 2026", excerpt: "The science and tradition behind our favourite ingredient.", tag: "Ingredients" },
    { slug: "winter-glow", title: "Keeping your glow through winter", date: "Oct 3, 2026", excerpt: "Hydration tips and the products we reach for when it gets cold.", tag: "Skincare" },
  ],
  faqs: [
    { question: "Is delivery really free?", answer: "Yes. Delivery is free on every order, everywhere in Tunisia, with no minimum." },
    { question: "How does the add-on discount work?", answer: "Add the Petal Mini Soap to your cart and you get 15% off all eligible products (natural soaps, bath salts and body butter). Eligible items are marked in the cart and the discount is shown before checkout." },
    { question: "Which payment methods do you accept?", answer: "Cash on delivery only. Please keep the exact amount ready for the courier." },
    { question: "Are your products suitable for sensitive skin?", answer: "Our formulas are gentle and natural, but we always recommend a patch test first." },
    { question: "How long does delivery take?", answer: "Usually 2 to 4 working days depending on your city." },
    { question: "Can I return a product?", answer: "Unopened products can be returned within 14 days. Contact us and we'll help." },
  ],
};

const ar: LocalizedContent = {
  reviews: [
    { name: "أميرة ب.", city: "تونس", rating: 5, text: "صابون الطين الوردي غيّر بشرتي. ناعمة وهادئة ورائحته رائعة.", product: "صابون الطين الوردي" },
    { name: "ياسمين ك.", city: "سوسة", rating: 5, text: "طقس الاستحمام يوم الأحد أصبح كاملاً مع أملاح اللافندر.", product: "أملاح الاستحمام بالورد واللافندر" },
    { name: "ليلى م.", city: "صفاقس", rating: 5, text: "أهديت مجموعة العناية الذاتية لأختي، وأعجبتها العبوة جداً.", product: "مجموعة طقس العناية الذاتية" },
    { name: "نور ح.", city: "بنزرت", rating: 4, text: "السيروم يمنح البشرة إشراقة جميلة. التوصيل كان سريعاً ومجانياً!", product: "سيروم الورد المشع" },
    { name: "سارة ط.", city: "نابل", rating: 5, text: "أخيراً منتجات طبيعية مصنوعة هنا في تونس. فخورة باستخدامها.", product: "صابون الياسمين وزيت الزيتون" },
    { name: "إيناس ر.", city: "المنستير", rating: 5, text: "زبدة الجسم تذوب في البشرة بدون أي شحوم. هذه عبوتي الثانية.", product: "زبدة الجسم بالزبدة والأركان" },
  ],
  posts: [
    { slug: "evening-bath-ritual", title: "طقس استحمام مسائي في 20 دقيقة", date: "12 نوفمبر 2026", excerpt: "كيف تحوّل حماماً بسيطاً إلى لحظة هدوء بالأملاح المعدنية والورد.", tag: "طقوس" },
    { slug: "olive-oil-skin", title: "لماذا يحبّ زيت الزيتون التونسي بشرتك", date: "28 أكتوبر 2026", excerpt: "العلم والتقاليد وراء مكوّننا المفضّل.", tag: "مكوّنات" },
    { slug: "winter-glow", title: "الحفاظ على إشراقتك في الشتاء", date: "3 أكتوبر 2026", excerpt: "نصائح ترطيب والمنتجات التي نلجأ إليها مع البرد.", tag: "عناية بالبشرة" },
  ],
  faqs: [
    { question: "هل التوصيل مجاني فعلاً؟", answer: "نعم. التوصيل مجاني في كل الطلبات وإلى كل أنحاء تونس، بدون حد أدنى." },
    { question: "كيف يعمل خصم المنتج الإضافي؟", answer: "أضف صابون بتلة الصغير إلى سلتك وستحصل على خصم 15% على كل المنتجات المؤهلة (الصابون الطبيعي وأملاح الاستحمام وزبدة الجسم). المنتجات المؤهلة معلّمة في السلة ويظهر الخصم قبل إتمام الطلب." },
    { question: "ما وسائل الدفع المتاحة؟", answer: "الدفع عند الاستلام فقط. يرجى تجهيز المبلغ التام للمندوب." },
    { question: "هل منتجاتك مناسبة للبشرة الحساسة؟", answer: "تركيباتنا لطيفة وطبيعية، لكن ننصح دائماً باختبار بسيط على جزء صغير من البشرة أولاً." },
    { question: "كم يستغرق التوصيل؟", answer: "عادةً من يومين إلى أربعة أيام عمل حسب مدينتك." },
    { question: "هل يمكنني إرجاع منتج؟", answer: "يمكن إرجاع المنتجات غير المفتوحة خلال 14 يوماً. تواصل معنا وسنساعدك." },
  ],
};

const fr: LocalizedContent = {
  reviews: [
    { name: "Amira B.", city: "Tunis", rating: 5, text: "Le savon à l'argile rose a changé ma peau. Douce, apaisée et délicieusement parfumée.", product: "Savon à l'argile rose" },
    { name: "Yasmine K.", city: "Sousse", rating: 5, text: "Mon rituel du dimanche est complet grâce aux sels à la lavande.", product: "Sels de bain rose et lavande" },
    { name: "Leila M.", city: "Sfax", rating: 5, text: "J'ai offert le coffret Self-Care à ma sœur — elle a adoré l'emballage.", product: "Coffret rituel Self-Care" },
    { name: "Nour H.", city: "Bizerte", rating: 4, text: "Le sérum donne un vrai éclat. Livraison rapide et gratuite !", product: "Sérum éclat rose" },
    { name: "Sarra T.", city: "Nabeul", rating: 5, text: "Enfin des produits naturels fabriqués ici en Tunisie. Fière de les utiliser.", product: "Savon jasmin et olive" },
    { name: "Ines R.", city: "Monastir", rating: 5, text: "Le beurre corporel fond dans la peau, sans effet gras. J'en suis à mon deuxième pot.", product: "Beurre corps karité et argan" },
  ],
  posts: [
    { slug: "evening-bath-ritual", title: "Un rituel de bain du soir en 20 minutes", date: "12 nov. 2026", excerpt: "Comment transformer un simple bain en moment de calme avec sels minéraux et rose.", tag: "Rituels" },
    { slug: "olive-oil-skin", title: "Pourquoi l'huile d'olive tunisienne aime votre peau", date: "28 oct. 2026", excerpt: "La science et la tradition derrière notre ingrédient préféré.", tag: "Ingrédients" },
    { slug: "winter-glow", title: "Garder son éclat tout l'hiver", date: "3 oct. 2026", excerpt: "Conseils d'hydratation et produits à privilégier quand le froid arrive.", tag: "Soins" },
  ],
  faqs: [
    { question: "La livraison est vraiment gratuite ?", answer: "Oui. La livraison est gratuite pour chaque commande, partout en Tunisie, sans minimum." },
    { question: "Comment fonctionne la remise produit bonus ?", answer: "Ajoutez le mini-savon Pétal à votre panier et bénéficiez de 15 % de réduction sur tous les produits éligibles (savons naturels, sels de bain et beurre corporel). Les produits éligibles sont signalés dans le panier et la remise apparaît avant la commande." },
    { question: "Quels moyens de paiement acceptez-vous ?", answer: "Uniquement le paiement à la livraison. Préparez le montant exact pour le transporteur." },
    { question: "Vos produits conviennent-ils aux peaux sensibles ?", answer: "Nos formules sont douces et naturelles, mais nous conseillons toujours un test préalable." },
    { question: "Combien de temps prend la livraison ?", answer: "Généralement 2 à 4 jours ouvrés selon votre ville." },
    { question: "Puis-je retourner un produit ?", answer: "Les produits non ouverts peuvent être retournés sous 14 jours. Contactez-nous et nous vous aiderons." },
  ],
};

const CONTENT: Record<Locale, LocalizedContent> = { en, ar, fr };

export function getLocalizedContent(locale: Locale): LocalizedContent {
  return CONTENT[locale] ?? CONTENT.en;
}
