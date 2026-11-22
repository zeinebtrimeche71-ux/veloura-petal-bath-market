import soap from "@/assets/soap.jpg";
import salts from "@/assets/salts.jpg";
import face from "@/assets/face.jpg";
import body from "@/assets/body.jpg";
import set from "@/assets/set.jpg";
import hero from "@/assets/hero.jpg";

import { seedProductTranslations } from "@/i18n/product-translations";
import type { CategoryTranslations } from "@/i18n/types";

import {
  DEFAULT_SETTINGS,
  type CategoryInfo,
  type Product,
  type ProductStatus,
  type ProductTag,
  type StoreSettings,
} from "./catalog-types";

/**
 * Catalogue seed.
 *
 * This file is the single place where the shop's starting content lives. The
 * server copies it into its store on first boot; after that the admin dashboard
 * owns the data. The storefront reads from the server catalogue, never from
 * these arrays directly — they are only here so a fresh install has content.
 */

type CategorySeed = {
  id: string;
  name: string;
  blurb: string;
  image: string;
  parentId?: string | null;
  displayOrder: number;
  i18n?: CategoryTranslations;
};

function categoryInfo(seed: CategorySeed, index: number): CategoryInfo {
  const createdAt = new Date(Date.UTC(2026, 0, 12 + index, 9)).toISOString();
  return {
    id: seed.id,
    slug: seed.id,
    name: seed.name,
    blurb: seed.blurb,
    image: seed.image,
    imagePath: seed.image,
    i18n: { en: { name: seed.name, blurb: seed.blurb }, ...(seed.i18n ?? {}) },
    parentId: seed.parentId ?? null,
    active: true,
    featured: true,
    displayOrder: seed.displayOrder,
    seoTitle: `${seed.name} | VELOURA`,
    seoDescription: seed.blurb,
    createdAt,
    updatedAt: createdAt,
  };
}

const CATEGORY_SEEDS: CategorySeed[] = [
  {
    id: "natural-soaps",
    name: "Natural Soaps",
    blurb: "Cold-processed, handmade bars",
    image: soap,
    displayOrder: 0,
    i18n: {
      ar: { name: "الصابون الطبيعي", blurb: "قطع صابون مصنوعة يدوياً بطريقة التبريد" },
      fr: { name: "Savons naturels", blurb: "Savons façonnés à froid" },
    },
  },
  {
    id: "bath-salts",
    name: "Bath Salts",
    blurb: "Mineral soaks to unwind",
    image: salts,
    displayOrder: 1,
    i18n: {
      ar: { name: "أملاح الاستحمام", blurb: "حمامات معدنية للاسترخاء" },
      fr: { name: "Sels de bain", blurb: "Bains minéraux pour se détendre" },
    },
  },
  {
    id: "face-care",
    name: "Face Care",
    blurb: "Serums & gentle rituals",
    image: face,
    displayOrder: 2,
    i18n: {
      ar: { name: "العناية بالوجه", blurb: "سيرومات وطقوس لطيفة" },
      fr: { name: "Soins du visage", blurb: "Sérums et rituels doux" },
    },
  },
  {
    id: "body-care",
    name: "Body Care",
    blurb: "Butters, oils & scrubs",
    image: body,
    displayOrder: 3,
    i18n: {
      ar: { name: "العناية بالجسم", blurb: "زيوت وزبدات ومقشرات" },
      fr: { name: "Soins du corps", blurb: "Beurres, huiles et gommages" },
    },
  },
  {
    id: "special-sets",
    name: "Special Sets",
    blurb: "Gift-ready collections",
    image: set,
    displayOrder: 4,
    i18n: {
      ar: { name: "المجموعات الخاصة", blurb: "مجموعات جاهزة للإهداء" },
      fr: { name: "Coffrets spéciaux", blurb: "Collections prêtes à offrir" },
    },
  },
  {
    id: "lavender-soaps",
    name: "Lavender",
    blurb: "Soothing lavender handmade bar",
    image: soap,
    parentId: "natural-soaps",
    displayOrder: 0,
    i18n: {
      ar: { name: "اللافندر", blurb: "قطع صابون يدوي مهدئة باللافندر" },
      fr: { name: "Lavande", blurb: "Savon artisanal apaisant à la lavande" },
    },
  },
  {
    id: "rose-soaps",
    name: "Rose",
    blurb: "Rose petal handmade bar",
    image: soap,
    parentId: "natural-soaps",
    displayOrder: 1,
    i18n: {
      ar: { name: "الورد", blurb: "قطع صابون يدوي ببتلات الورد" },
      fr: { name: "Rose", blurb: "Savon artisanal aux pétales de rose" },
    },
  },
  {
    id: "honey-soaps",
    name: "Honey",
    blurb: "Nourishing honey handmade bar",
    image: soap,
    parentId: "natural-soaps",
    displayOrder: 2,
    i18n: {
      ar: { name: "العسل", blurb: "قطع صابون يدوي مغذية بالعسل" },
      fr: { name: "Miel", blurb: "Savon artisanal nourrissant au miel" },
    },
  },
  {
    id: "fruits-berries-soaps",
    name: "Fruits & Berries",
    blurb: "Fruity handmade bar",
    image: soap,
    parentId: "natural-soaps",
    displayOrder: 3,
    i18n: {
      ar: { name: "الفواكه والتوت", blurb: "قطع صابون يدوي بنكهة الفواكه" },
      fr: { name: "Fruits et baies", blurb: "Savon artisanal aux fruits" },
    },
  },
  {
    id: "ocean-salts",
    name: "Ocean",
    blurb: "Ocean mineral soak",
    image: salts,
    parentId: "bath-salts",
    displayOrder: 0,
    i18n: {
      ar: { name: "المحيط", blurb: "حمام معدني مستوحى من المحيط" },
      fr: { name: "Océan", blurb: "Bain minéral océan" },
    },
  },
  {
    id: "jasmine-salts",
    name: "Jasmine",
    blurb: "Jasmine mineral soak",
    image: salts,
    parentId: "bath-salts",
    displayOrder: 1,
    i18n: {
      ar: { name: "الياسمين", blurb: "حمام معدني بالياسمين" },
      fr: { name: "Jasmin", blurb: "Bain minéral au jasmin" },
    },
  },
  {
    id: "fruits-berries-salts",
    name: "Fruits & Berries",
    blurb: "Fruity mineral soak",
    image: salts,
    parentId: "bath-salts",
    displayOrder: 2,
    i18n: {
      ar: { name: "الفواكه والتوت", blurb: "حمام معدني بنكهة الفواكه" },
      fr: { name: "Fruits et baies", blurb: "Bain minéral aux fruits" },
    },
  },
  {
    id: "lavender-salts",
    name: "Lavender",
    blurb: "Lavender mineral soak",
    image: salts,
    parentId: "bath-salts",
    displayOrder: 3,
    i18n: {
      ar: { name: "اللافندر", blurb: "حمام معدني باللافندر" },
      fr: { name: "Lavande", blurb: "Bain minéral à la lavande" },
    },
  },
  {
    id: "anti-imperfection-serum",
    name: "Anti-imperfection Serum",
    blurb: "Clarifying face serum",
    image: face,
    parentId: "face-care",
    displayOrder: 0,
    i18n: {
      ar: { name: "سيروم مكافحة العيوب", blurb: "سيروم وجه منقي" },
      fr: { name: "Sérum anti-imperfections", blurb: "Sérum visage clarifiant" },
    },
  },
  {
    id: "vitamin-c-serum",
    name: "Vitamin C Serum",
    blurb: "Brightening vitamin C serum",
    image: face,
    parentId: "face-care",
    displayOrder: 1,
    i18n: {
      ar: { name: "سيروم فيتامين سي", blurb: "سيروم فيتامين سي للإشراقة" },
      fr: { name: "Sérum vitamine C", blurb: "Sérum éclat à la vitamine C" },
    },
  },
  {
    id: "hydrating-cream",
    name: "Hydrating Cream",
    blurb: "Daily face moisturiser",
    image: face,
    parentId: "face-care",
    displayOrder: 2,
    i18n: {
      ar: { name: "كريم مرطب", blurb: "مرطب وجه يومي" },
      fr: { name: "Crème hydratante", blurb: "Hydratant visage quotidien" },
    },
  },
  {
    id: "rose-body-milk",
    name: "Rose Body Milk",
    blurb: "Soft rose body milk",
    image: body,
    parentId: "body-care",
    displayOrder: 0,
    i18n: {
      ar: { name: "حليب الجسم بالورد", blurb: "حليب جسم ناعم بالورد" },
      fr: { name: "Lait corporel à la rose", blurb: "Lait corporel doux à la rose" },
    },
  },
  {
    id: "coconut-body-oil",
    name: "Coconut Body Oil",
    blurb: "Nourishing coconut oil",
    image: body,
    parentId: "body-care",
    displayOrder: 1,
    i18n: {
      ar: { name: "زيت الجسم بجوز الهند", blurb: "زيت جوز هند مغذي" },
      fr: { name: "Huile corporelle à la noix de coco", blurb: "Huile nourrissante à la noix de coco" },
    },
  },
  {
    id: "body-scrub",
    name: "Body Scrub",
    blurb: "Smoothing body scrub",
    image: body,
    parentId: "body-care",
    displayOrder: 2,
    i18n: {
      ar: { name: "مقشر الجسم", blurb: "مقشر جسم ملطف" },
      fr: { name: "Gommage corporel", blurb: "Gommage corporel lissant" },
    },
  },
  {
    id: "tea-tree",
    name: "Tea Tree",
    blurb: "Tea tree body care",
    image: body,
    parentId: "body-care",
    displayOrder: 3,
    i18n: {
      ar: { name: "شجرة الشاي", blurb: "عناية جسم بشجرة الشاي" },
      fr: { name: "Arbre à thé", blurb: "Soin corporel à l'arbre à thé" },
    },
  },
];

export const categories: CategoryInfo[] = CATEGORY_SEEDS.map(categoryInfo);

const SEED_DATE = "2026-01-12T09:00:00.000Z";

type ProductSeed = Omit<Product, "id" | "compareAtPrice" | "lowStockThreshold" | "status" | "visible" | "featured" | "createdAt" | "updatedAt"> & {
  compareAtPrice?: number | null;
  lowStockThreshold?: number;
  status?: ProductStatus;
  visible?: boolean;
  featured?: boolean;
  createdAt?: string;
};

function seedProduct(input: ProductSeed): Product {
  const {
    compareAtPrice = null,
    lowStockThreshold = 12,
    status = "active",
    visible = true,
    featured = input.tags.includes("bestseller"),
    createdAt = SEED_DATE,
    ...rest
  } = input;
  return {
    ...rest,
    id: `prd_${input.slug}`,
    compareAtPrice,
    lowStockThreshold,
    status,
    visible,
    featured,
    i18n: seedProductTranslations[input.slug] ?? {},
    createdAt,
    updatedAt: createdAt,
  };
}

export const products: Product[] = [
  seedProduct({
    slug: "rose-clay-soap",
    name: "Rose Clay Soap",
    category: "natural-soaps",
    price: 18,
    image: soap,
    short: "Pink clay & Damask rose petals",
    description:
      "A gentle handmade bar with French pink clay, olive oil and Damask rose petals. Cleanses softly while respecting your skin's natural balance.",
    ingredients: ["Olive oil", "Pink clay", "Rose petals", "Shea butter"],
    benefits: ["Softens", "Gentle cleanse", "Even tone"],
    size: "110 g",
    rating: 4.9,
    reviews: 128,
    tags: ["bestseller"],
    promoEligible: true,
    stock: 42,
  }),
  seedProduct({
    slug: "jasmine-olive-soap",
    name: "Jasmine & Olive Soap",
    category: "natural-soaps",
    price: 16,
    image: hero,
    short: "Tunisian olive oil & jasmine",
    description:
      "Rich in Tunisian olive oil and scented with jasmine, a nod to the gardens of Sidi Bou Said.",
    ingredients: ["Olive oil", "Jasmine", "Coconut oil"],
    benefits: ["Nourishes", "Calms"],
    size: "110 g",
    rating: 4.8,
    reviews: 74,
    tags: ["new"],
    promoEligible: true,
    stock: 30,
    createdAt: "2026-02-02T09:00:00.000Z",
  }),
  seedProduct({
    slug: "pink-bath-salts",
    name: "Rose & Lavender Bath Salts",
    category: "bath-salts",
    price: 32,
    image: salts,
    short: "Mineral soak for deep relaxation",
    description:
      "Pink Himalayan and Dead Sea salts with lavender buds to relax tired muscles and calm the mind.",
    ingredients: ["Himalayan salt", "Dead Sea salt", "Lavender", "Rose oil"],
    benefits: ["Relaxes", "Detoxifies", "Softens"],
    size: "500 g",
    rating: 4.9,
    reviews: 96,
    tags: ["bestseller"],
    promoEligible: true,
    stock: 25,
  }),
  seedProduct({
    slug: "radiant-rose-serum",
    name: "Radiant Rose Serum",
    category: "face-care",
    price: 69,
    image: face,
    short: "Prickly pear & rose glow serum",
    description:
      "A lightweight face serum with prickly pear seed oil and rose water for luminous, hydrated skin.",
    ingredients: ["Prickly pear oil", "Rose water", "Vitamin E"],
    benefits: ["Glow", "Hydration", "Anti-ageing"],
    size: "30 ml",
    rating: 4.8,
    reviews: 61,
    tags: ["bestseller", "new"],
    promoEligible: false,
    stock: 18,
    lowStockThreshold: 20,
  }),
  seedProduct({
    slug: "shea-argan-butter",
    name: "Shea & Argan Body Butter",
    category: "body-care",
    price: 45,
    image: body,
    short: "Whipped, ultra-rich body butter",
    description:
      "Whipped shea butter and argan oil melt into skin for lasting softness, without a greasy finish.",
    ingredients: ["Shea butter", "Argan oil", "Orange blossom"],
    benefits: ["Deep nourishment", "Elasticity"],
    size: "200 ml",
    rating: 4.7,
    reviews: 53,
    tags: ["new"],
    promoEligible: true,
    stock: 22,
    createdAt: "2026-02-18T09:00:00.000Z",
  }),
  seedProduct({
    slug: "self-care-set",
    name: "The Self-Care Ritual Set",
    category: "special-sets",
    price: 119,
    compareAtPrice: 140,
    image: set,
    short: "3 soaps, bath salts & serum",
    description:
      "Our favourite ritual in one gift box: three handmade soaps, rose bath salts and a mini serum, wrapped with love.",
    ingredients: ["Olive oil", "Rose", "Lavender", "Prickly pear oil"],
    benefits: ["Perfect gift", "Complete ritual"],
    size: "Gift box",
    rating: 5,
    reviews: 40,
    tags: ["bestseller"],
    promoEligible: false,
    stock: 10,
    lowStockThreshold: 12,
  }),
  seedProduct({
    slug: "petal-mini-soap",
    name: "Petal Mini Soap",
    category: "natural-soaps",
    price: 9,
    image: soap,
    short: "Travel-size rose bar",
    description: "A tiny rose soap, perfect for travel or gifting.",
    ingredients: ["Olive oil", "Rose petals"],
    benefits: ["Travel friendly"],
    size: "40 g",
    rating: 4.9,
    reviews: 22,
    tags: [],
    promoEligible: false,
    stock: 100,
    visible: false,
    featured: false,
    lowStockThreshold: 25,
  }),
];

/** The add-on promoted in the cart. Kept for backwards compatibility. */
export const addOn: Product =
  products.find((p) => p.slug === DEFAULT_SETTINGS.addOnSlug) ?? products[0]!;

export const allProducts = products;
export const findProduct = (slug: string) => products.find((p) => p.slug === slug);
export const seedCategories = categories;
export const seedProducts = products;
export const seedSettings: StoreSettings = DEFAULT_SETTINGS;

export const productTagOptions: { value: ProductTag; label: string }[] = [
  { value: "bestseller", label: "Bestseller" },
  { value: "new", label: "New arrival" },
];

/** Format a price in Tunisian dinars: 18 → "18,000 TND". */
export const formatTND = (n: number) =>
  `${Number.isFinite(n) ? n.toFixed(3).replace(".", ",") : "0,000"} TND`;

/** Compact price used inside dense admin tables. */
export const formatTNDShort = (n: number) =>
  `${Number.isFinite(n) ? n.toFixed(0) : "0"} TND`;

export { hero as heroImage };
export type { Category, CategoryInfo, Product, ProductStatus, ProductTag, StoreSettings } from "./catalog-types";
