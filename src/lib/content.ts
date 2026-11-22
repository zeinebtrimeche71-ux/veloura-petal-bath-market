export const reviews = [
  { name: "Amira B.", city: "Tunis", rating: 5, text: "The Rose Clay soap changed my skin. Soft, calm and it smells divine.", product: "Rose Clay Soap" },
  { name: "Yasmine K.", city: "Sousse", rating: 5, text: "My Sunday bath ritual is now complete with the lavender salts.", product: "Rose & Lavender Bath Salts" },
  { name: "Leila M.", city: "Sfax", rating: 5, text: "Gifted the Self-Care set to my sister — she adored the packaging.", product: "The Self-Care Ritual Set" },
  { name: "Nour H.", city: "Bizerte", rating: 4, text: "The serum gives such a glow. Delivery was quick and free!", product: "Radiant Rose Serum" },
  { name: "Sarra T.", city: "Nabeul", rating: 5, text: "Finally natural products made here in Tunisia. Proud to use them.", product: "Jasmine & Olive Soap" },
  { name: "Ines R.", city: "Monastir", rating: 5, text: "The body butter melts in, no greasy feeling. I'm on my second jar.", product: "Shea & Argan Body Butter" },
];
export const posts = [
  { slug: "evening-bath-ritual", title: "A 20-minute evening bath ritual", date: "Nov 12, 2026", excerpt: "How to turn a simple bath into a moment of calm with mineral salts and rose.", tag: "Rituals" },
  { slug: "olive-oil-skin", title: "Why Tunisian olive oil loves your skin", date: "Oct 28, 2026", excerpt: "The science and tradition behind our favourite ingredient.", tag: "Ingredients" },
  { slug: "winter-glow", title: "Keeping your glow through winter", date: "Oct 3, 2026", excerpt: "Hydration tips and the products we reach for when it gets cold.", tag: "Skincare" },
];
export const faqs = [
  ["Is delivery really free?", "Yes. Delivery is free on every order, everywhere in Tunisia, with no minimum."],
  ["How does the add-on discount work?", "Add the Petal Mini Soap to your cart and you get 15% off all eligible products (natural soaps, bath salts and body butter). Eligible items are marked in the cart and the discount is shown before checkout."],
  ["Which payment methods do you accept?", "Cash on delivery, or online card payment. Online payment will be activated soon."],
  ["Are your products suitable for sensitive skin?", "Our formulas are gentle and natural, but we always recommend a patch test first."],
  ["How long does delivery take?", "Usually 2 to 4 working days depending on your city."],
  ["Can I return a product?", "Unopened products can be returned within 14 days. Contact us and we'll help."],
] as const;
