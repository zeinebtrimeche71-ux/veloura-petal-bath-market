import type { ProductTranslations } from "./types";

/** Admin-managed seed translations for the starting catalogue. */
export const seedProductTranslations: Record<string, ProductTranslations> = {
  "rose-clay-soap": {
    ar: {
      name: "صابون الطين الوردي",
      short: "طين وردي وبتلات ورد دمشقي",
      description: "قطعة صابون مصنوعة يدوياً بطين وردي فرنسي وزيت زيتون وبتلات ورد دمشقي. تنظّف البشرة بلطف مع احترام توازنها الطبيعي.",
      ingredients: ["زيت الزيتون", "الطين الوردي", "بتلات الورد", "زبدة الشيا"],
      benefits: ["تنعيم", "تنظيف لطيف", "توحيد اللون"],
      size: "110 غ",
    },
    fr: {
      name: "Savon à l'argile rose",
      short: "Argile rose et pétales de rose de Damas",
      description: "Un savon artisanal à l'argile rose française, à l'huile d'olive et aux pétales de rose de Damas. Nettoie en douceur tout en respectant l'équilibre naturel de la peau.",
      ingredients: ["Huile d'olive", "Argile rose", "Pétales de rose", "Beurre de karité"],
      benefits: ["Adoucit", "Nettoyage doux", "Teint uniforme"],
      size: "110 g",
    },
  },
  "jasmine-olive-soap": {
    ar: {
      name: "صابون الياسمين وزيت الزيتون",
      short: "زيت زيتون تونسي وياسمين",
      description: "غني بزيت الزيتون التونسي ومعطّر بالياسمين، تحية لحدائق سيدي بوسعيد.",
      ingredients: ["زيت الزيتون", "الياسمين", "زيت جوز الهند"],
      benefits: ["يغذّي", "يهدّئ"],
      size: "110 غ",
    },
    fr: {
      name: "Savon jasmin et olive",
      short: "Huile d'olive tunisienne et jasmin",
      description: "Riche en huile d'olive tunisienne et parfumé au jasmin, un clin d'œil aux jardins de Sidi Bou Saïd.",
      ingredients: ["Huile d'olive", "Jasmin", "Huile de coco"],
      benefits: ["Nourrit", "Apaise"],
      size: "110 g",
    },
  },
  "pink-bath-salts": {
    ar: {
      name: "أملاح الاستحمام بالورد واللافندر",
      short: "حمام معدني للاسترخاء العميق",
      description: "أملاح الهيمالايا الوردية وأملاح البحر الميت مع أزهار اللافندر لإرخاء العضلات المتعبة وتهدئة الذهن.",
      ingredients: ["ملح الهيمالايا", "ملح البحر الميت", "لافندر", "زيت الورد"],
      benefits: ["يرخّي", "ينقّي", "ينعّم"],
      size: "500 غ",
    },
    fr: {
      name: "Sels de bain rose et lavande",
      short: "Bain minéral pour une relaxation profonde",
      description: "Sels de l'Himalaya et de la mer Morte aux bourgeons de lavande pour détendre les muscles fatigués et calmer l'esprit.",
      ingredients: ["Sel de l'Himalaya", "Sel de la mer Morte", "Lavande", "Huile de rose"],
      benefits: ["Détend", "Détoxifie", "Adoucit"],
      size: "500 g",
    },
  },
  "radiant-rose-serum": {
    ar: {
      name: "سيروم الورد المشع",
      short: "سيروم إشراقة بزيت الصبار والورد",
      description: "سيروم خفيف للوجه بزيت بذور الصبار وماء الورد لبشرة مشرقة ومرطّبة.",
      ingredients: ["زيت بذور الصبار", "ماء الورد", "فيتامين هـ"],
      benefits: ["إشراقة", "ترطيب", "مضاد للشيخوخة"],
      size: "30 مل",
    },
    fr: {
      name: "Sérum éclat rose",
      short: "Sérum éclat figue de Barbarie et rose",
      description: "Un sérum visage léger à l'huile de graine de figue de Barbarie et à l'eau de rose pour une peau lumineuse et hydratée.",
      ingredients: ["Huile de figue de Barbarie", "Eau de rose", "Vitamine E"],
      benefits: ["Éclat", "Hydratation", "Anti-âge"],
      size: "30 ml",
    },
  },
  "shea-argan-butter": {
    ar: {
      name: "زبدة الجسم بالشيا والأركان",
      short: "زبدة جسم غنية ومخفوقة",
      description: "زبدة الشيا المخفوقة وزيت الأركان تذوب في البشرة لترطيب يدوم بدون ملمس دهني.",
      ingredients: ["زبدة الشيا", "زيت الأركان", "زهر البرتقال"],
      benefits: ["تغذية عميقة", "مرونة"],
      size: "200 مل",
    },
    fr: {
      name: "Beurre corps karité et argan",
      short: "Beurre corporel fouetté et ultra-riche",
      description: "Le beurre de karité fouetté et l'huile d'argan fondent dans la peau pour une douceur durable, sans fini gras.",
      ingredients: ["Beurre de karité", "Huile d'argan", "Fleur d'oranger"],
      benefits: ["Nutrition profonde", "Élasticité"],
      size: "200 ml",
    },
  },
  "self-care-set": {
    ar: {
      name: "مجموعة طقس العناية الذاتية",
      short: "3 صابونات وأملاح استحمام وسيروم",
      description: "طقسنا المفضّل في عبوة هدايا: ثلاثة صابونات مصنوعة يدوياً وأملاح استحمام بالورد وسيروم صغير، مغلّفة بحبّ.",
      ingredients: ["زيت الزيتون", "الورد", "اللافندر", "زيت الصبار"],
      benefits: ["هدية مثالية", "طقس متكامل"],
      size: "علبة هدايا",
    },
    fr: {
      name: "Coffret rituel Self-Care",
      short: "3 savons, sels de bain et sérum",
      description: "Notre rituel préféré dans une jolie boîte : trois savons artisanaux, des sels de bain à la rose et un mini sérum, emballés avec amour.",
      ingredients: ["Huile d'olive", "Rose", "Lavande", "Huile de figue de Barbarie"],
      benefits: ["Cadeau parfait", "Rituel complet"],
      size: "Coffret cadeau",
    },
  },
  "petal-mini-soap": {
    ar: {
      name: "صابون البتلة الصغير",
      short: "صابون ورد بحجم السفر",
      description: "صابون ورد صغير، مثالي للسفر أو للإهداء.",
      ingredients: ["زيت الزيتون", "بتلات الورد"],
      benefits: ["مناسب للسفر"],
      size: "40 غ",
    },
    fr: {
      name: "Mini-savon pétale",
      short: "Petit savon rose de voyage",
      description: "Un tout petit savon à la rose, parfait pour voyager ou à offrir.",
      ingredients: ["Huile d'olive", "Pétales de rose"],
      benefits: ["Format voyage"],
      size: "40 g",
    },
  },
};
