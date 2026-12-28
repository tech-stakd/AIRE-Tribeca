export interface BusinessProfile {
  name: string;
  shortName: string;
  tagline: string;
  buildingHistory: string;
  addressLine: string;
  cityStateZip: string;
  fullAddress: string;
  phone: string;
  phoneHours: string;
  email: string;
  whatsappUrl: string;
  googleMapsUrl: string;
  officialWebsiteUrl: string;
  hours: {
    label: string;
    days: number[]; // 0 = Sun, 1 = Mon, ... 6 = Sat
    openHour: number; // 24h integer
    closeHour: number; // 24h integer
    display: string;
  }[];
  etiquette: string[];
}

export interface ThermalChamber {
  id: string;
  latinName: string;
  title: string;
  temperature: string;
  summary: string;
  sensoryNote: string;
  image: string;
}

export interface TreatmentItem {
  id: string;
  slug: string;
  name: string;
  category: 'Thermal Baths' | 'Massages' | 'Signature Rituals';
  durationMinutes: number;
  priceUsd: number;
  priceNote: string;
  isPricePublished: boolean;
  couplePriceUsd?: number;
  shortDescription: string;
  fullDescription: string;
  inclusions: string[];
  preparationNotes: string[];
  image: string;
  imageCaption: string;
  featured: boolean;
  active: boolean;
  tags: string[]; // used purely by the wellness finder recommender
}

export interface TherapistItem {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  active: boolean;
  isPlaceholder?: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Architecture' | 'Thermal Pools' | 'Rituals' | 'Suites';
  imageUrl: string;
  caption: string;
  isVerifiedPhoto: boolean;
  order: number;
}

export interface ReviewItem {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  visitDate: string;
  source: string;
  published: boolean;
}

export interface FaqItem {
  id: string;
  category: 'Booking' | 'Thermal Baths' | 'Preparation' | 'Policies';
  question: string;
  answer: string;
  order: number;
}

export const GENERATED_IMAGES = {
  sanctuary: '/src/assets/images/thermal_bath_sanctuary_1796753281958.jpg',
  tepidarium: '/src/assets/images/skylit_tepidarium_marble_1796753283848.jpg',
  massage: '/src/assets/images/relaxing_massage_suite_1796753279733.jpg',
  wineBath: '/src/assets/images/wine_ritual_bath_1796753281563.jpg',
  flotarium: '/src/assets/images/salt_flotarium_water_1796753281128.jpg',
  travertineTex: '/src/assets/images/stone_texture_travertine_1796753281508.jpg',
} as const;

export const VERIFIED_BUSINESS: BusinessProfile = {
  name: 'AIRE Ancient Baths New York · Tribeca',
  shortName: 'AIRE Tribeca',
  tagline: 'Candlelit ancient thermal baths inside a restored 1883 textile factory.',
  buildingHistory:
    'Housed within a restored 1883 Tribeca textile factory on Franklin Street, the sanctuary preserves original exposed brickwork, cast-iron columns, and a skylit Tepidarium dedicated to traditional Roman, Greek, and Ottoman thermal bathing.',
  addressLine: '88 Franklin Street',
  cityStateZip: 'New York, NY 10013',
  fullAddress: '88 Franklin Street, New York, NY 10013',
  phone: '+1 917-563-4542',
  phoneHours: 'Telephone support available Monday to Sunday, 8:00 AM – 10:00 PM',
  email: 'nytribeca@beaire.com',
  whatsappUrl: 'https://wa.me/19175634542?text=Hello%20AIRE%20Ancient%20Baths%20Tribeca%2C%20I%20would%20like%20to%20enquire%20about%20a%20reservation.',
  googleMapsUrl: 'https://maps.app.goo.gl/GzqwmhbbkBwpaEEs6?g_st=ac',
  officialWebsiteUrl: 'https://beaire.com',
  hours: [
    {
      label: 'Monday – Thursday',
      days: [1, 2, 3, 4],
      openHour: 10,
      closeHour: 22,
      display: '10:00 AM – 10:00 PM',
    },
    {
      label: 'Friday – Sunday',
      days: [5, 6, 0],
      openHour: 8,
      closeHour: 23,
      display: '8:00 AM – 11:00 PM',
    },
  ],
  etiquette: [
    'Absolute quiet and hushed voices are encouraged throughout the baths.',
    'Cell phones, cameras, and recording devices are strictly prohibited inside the bath chambers.',
    'Swimwear is required for all thermal bath sessions.',
    'Towels, bathrobes, non-slip footwear, lockers, and vanity amenities are provided upon arrival.',
    'Advance reservations are strongly recommended due to strictly limited guest capacity.',
  ],
};

export const THERMAL_CHAMBERS: ThermalChamber[] = [
  {
    id: 'caldarium',
    latinName: 'Caldarium',
    title: 'Hot Bath',
    temperature: '102°F · 39°C',
    summary:
      'Deep mineral warmth designed to release muscular tension and encourage slow, restorative circulation under brick-vaulted arches.',
    sensoryNote: 'Candlelit stone ledges and rising warm vapor.',
    image: GENERATED_IMAGES.sanctuary,
  },
  {
    id: 'tepidarium',
    latinName: 'Tepidarium',
    title: 'Warm Bath & Heated Marble',
    temperature: '97°F · 36°C',
    summary:
      'A gentle body-temperature sanctuary framed by Tribeca’s historic skylight and monolithic heated marble resting beds.',
    sensoryNote: 'Filtered daylight above calm reflective water and warm stone.',
    image: GENERATED_IMAGES.tepidarium,
  },
  {
    id: 'frigidarium',
    latinName: 'Frigidarium',
    title: 'Cold & Ice Baths',
    temperature: '50°F – 57°F · 10°C – 14°C',
    summary:
      'Crisp contrast immersion pools paired with the Caldarium to awaken the senses and invigorate peripheral blood flow.',
    sensoryNote: 'Still dark slate basin offering sharp thermal contrast.',
    image: GENERATED_IMAGES.sanctuary,
  },
  {
    id: 'flotarium',
    latinName: 'Flotarium',
    title: 'Saltwater Float Bath',
    temperature: '97°F · High-Salinity',
    summary:
      'A high-density saltwater chamber enabling effortless suspension and quiet physical weightlessness.',
    sensoryNote: 'Concentric water ripples under soft indirect bronze light.',
    image: GENERATED_IMAGES.flotarium,
  },
  {
    id: 'balneum',
    latinName: 'Balneum',
    title: 'Bath of a Thousand Jets',
    temperature: '98°F · Hydro-Massage',
    summary:
      'Pressurized underwater hydro-massage jets crafted for targeted kinetic relief across the back and shoulders.',
    sensoryNote: 'Rhythmic acoustic water currents inside vaulted masonry.',
    image: GENERATED_IMAGES.sanctuary,
  },
  {
    id: 'vaporium',
    latinName: 'Vaporium',
    title: 'Aromatic Steam Room & Salt Exfoliation',
    temperature: 'High Humidity',
    summary:
      'Enveloping aromatic steam chamber accompanied by a dedicated salt exfoliation area to refresh skin and breathing.',
    sensoryNote: 'Dense botanical mist and natural mineral salt.',
    image: GENERATED_IMAGES.tepidarium,
  },
];

export const DEFAULT_TREATMENTS: TreatmentItem[] = [
  {
    id: 'ancient-thermal-bath',
    slug: 'ancient-thermal-bath',
    name: 'The Ancient Thermal Bath',
    category: 'Thermal Baths',
    durationMinutes: 90,
    priceUsd: 125,
    priceNote: 'Indicative base rate (varies by weekday/weekend in Admin)',
    isPricePublished: false,
    shortDescription:
      'A 90-minute self-guided candlelit journey through the Caldarium, Tepidarium, Frigidarium, Flotarium, Balneum, and Vaporium.',
    fullDescription:
      'Move at your own pace through six contrasting thermal chambers inspired by Roman, Greek, and Ottoman traditions. Rest on heated marble stones with herbal tea or water between immersions inside our restored 1883 Tribeca loft.',
    inclusions: [
      '90-minute candlelit thermal bath circuit access',
      'Access to Caldarium, Tepidarium, Frigidarium, Flotarium, Balneum, and Vaporium',
      'Heated marble resting stones and salt exfoliation area',
      'Robe, towels, non-slip footwear, and locker amenities',
    ],
    preparationNotes: [
      'Please arrive 15 minutes prior to your reserved time.',
      'Swimwear is required; cameras and mobile phones are not permitted inside the baths.',
    ],
    image: GENERATED_IMAGES.sanctuary,
    imageCaption: 'Architectural atmosphere study of the candlelit 1883 brick thermal bath chamber.',
    featured: true,
    active: true,
    tags: ['thermal', 'water', 'solo', 'couple', 'quiet', 'contrast'],
  },
  {
    id: 'thermal-bath-45-massage',
    slug: 'thermal-bath-45-relaxing-massage',
    name: 'Ancient Thermal Bath & 45\' Relaxing Massage',
    category: 'Massages',
    durationMinutes: 135,
    priceUsd: 245,
    priceNote: 'Indicative package rate (editable in Admin)',
    isPricePublished: false,
    shortDescription:
      'Complete thermal bath circuit paired with a 45-minute full-body relaxing massage in a tranquil candlelit suite.',
    fullDescription:
      'Begin with unhurried immersion across the thermal pools to soften muscular tension, followed by a restorative 45-minute relaxing massage using warm botanical oils in our minimalist treatment suites.',
    inclusions: [
      '90-minute Ancient Thermal Bath circuit',
      '45-minute full-body relaxing massage',
      'Robe, towels, non-slip footwear, and locker amenities',
      'Herbal tea and water service on heated marble benches',
    ],
    preparationNotes: [
      'Swimwear is required during the thermal bath circuit.',
      'Inform reception of any sensitivity or pressure preferences upon arrival.',
    ],
    image: GENERATED_IMAGES.massage,
    imageCaption: 'Architectural atmosphere study of a minimalist warm-linen massage suite.',
    featured: true,
    active: true,
    tags: ['massage', 'relaxation', 'medium', 'solo', 'couple', 'tension'],
  },
  {
    id: 'thermal-bath-60-massage',
    slug: 'thermal-bath-60-relaxing-massage',
    name: 'Ancient Thermal Bath & 60\' Relaxing Massage',
    category: 'Massages',
    durationMinutes: 150,
    priceUsd: 295,
    priceNote: 'Indicative package rate (editable in Admin)',
    isPricePublished: false,
    shortDescription:
      'Extended 60-minute full-body relaxing massage integrated with the complete candlelit thermal bath circuit.',
    fullDescription:
      'Designed for deeper unhurried restoration, this signature pairing unites the full Greco-Roman thermal bath circuit with an hour-long calming bodywork session tailored to release accumulated stress.',
    inclusions: [
      '90-minute Ancient Thermal Bath circuit',
      '60-minute full-body relaxing massage',
      'Robe, towels, non-slip footwear, and vanity amenities',
      'Heated marble relaxation lounge access',
    ],
    preparationNotes: [
      'Arrive 15 minutes before your appointment for unhurried check-in.',
      'Phones and cameras remain stored in personal lockers.',
    ],
    image: GENERATED_IMAGES.tepidarium,
    imageCaption: 'Architectural atmosphere study of the skylit Tepidarium and travertine resting ledges.',
    featured: true,
    active: true,
    tags: ['massage', 'deep-rest', 'extended', 'solo', 'couple', 'tension'],
  },
  {
    id: 'signature-wine-experience',
    slug: 'signature-wine-experience',
    name: 'The Signature Wine Experience',
    category: 'Signature Rituals',
    durationMinutes: 180,
    priceUsd: 700,
    couplePriceUsd: 1320,
    priceNote: 'Verified published rate ($700 single / $1,320 couple)',
    isPricePublished: true,
    shortDescription:
      'A 180-minute flagship ritual featuring a private 45-minute Ribera del Duero red wine bath, cranial massage, exfoliation, 60-minute grapeseed oil massage, and tasting.',
    fullDescription:
      'AIRE’s iconic multi-sensory ritual immerses you in the antioxidant properties of Spanish Ribera del Duero red grapes. Enjoy a 45-minute private wine bath with a cranial massage and honey hair mask, a 15-minute body exfoliation, a 60-minute grapeseed oil massage with cryo-stick facial massage, full thermal bath access, and a curated tasting.',
    inclusions: [
      '45-minute private Ribera del Duero red wine bath with cranial massage & honey hair mask',
      '15-minute invigorating body exfoliation',
      '60-minute full-body grapeseed oil massage with cryo-stick facial massage',
      'Full Ancient Thermal Bath circuit access & curated tasting',
    ],
    preparationNotes: [
      'Total experience duration is 180 minutes (3 hours).',
      'Available as an individual ritual ($700) or shared experience for two ($1,320).',
    ],
    image: GENERATED_IMAGES.wineBath,
    imageCaption: 'Architectural atmosphere study of the carved stone red wine soaking alcove.',
    featured: true,
    active: true,
    tags: ['ritual', 'wine', 'luxury', 'occasion', 'couple', 'extended'],
  },
  {
    id: 'essential-serenity',
    slug: 'essential-serenity',
    name: 'Essential Serenity',
    category: 'Massages',
    durationMinutes: 135,
    priceUsd: 260,
    priceNote: 'Indicative package rate (editable in Admin)',
    isPricePublished: false,
    shortDescription:
      'Thermal bath immersion combined with an aromatherapy relaxing massage incorporating calming aromatic inhalations.',
    fullDescription:
      'Harmonize mind and body through the contrast of warm and cool thermal waters paired with an aromatherapy-infused massage experience centered on slow, rhythmic strokes and botanical inhalation.',
    inclusions: [
      'Ancient Thermal Bath circuit access',
      'Aromatherapy relaxing massage with botanical inhalations',
      'Robe, towels, footwear, and locker amenities',
    ],
    preparationNotes: [
      'Let our team know if you prefer lighter aromatic intensity.',
    ],
    image: GENERATED_IMAGES.flotarium,
    imageCaption: 'Architectural atmosphere study of the vaulted saltwater Flotarium chamber.',
    featured: false,
    active: true,
    tags: ['aromatherapy', 'calm', 'massage', 'solo', 'medium'],
  },
  {
    id: 'love-myself-ritual',
    slug: 'love-myself-experience',
    name: 'Love Myself Experience',
    category: 'Signature Rituals',
    durationMinutes: 150,
    priceUsd: 315,
    priceNote: 'Indicative package rate (editable in Admin)',
    isPricePublished: false,
    shortDescription:
      'A restorative personal ritual combining the thermal baths, soothing or energizing oil massage, warm basalt stones, and fresh fruit juice.',
    fullDescription:
      'Crafted as a dedicated moment of unhurried self-care, pairing the full candlelit thermal bath circuit with warm basalt stone bodywork using your choice of soothing or energizing botanical oils, finished with chilled fruit juice.',
    inclusions: [
      'Ancient Thermal Bath circuit access',
      'Full-body massage with soothing or energizing botanical oils',
      'Warm basalt stone therapy',
      'Fresh fruit juice & full bathhouse amenities',
    ],
    preparationNotes: [
      'Choose between soothing or energizing botanical oils at check-in.',
    ],
    image: GENERATED_IMAGES.massage,
    imageCaption: 'Architectural atmosphere study of a quiet treatment suite with natural botanicals.',
    featured: false,
    active: true,
    tags: ['ritual', 'stones', 'solo', 'warmth', 'extended'],
  },
];

export const DEFAULT_THERAPISTS: TherapistItem[] = [
  {
    id: 'aire-assigned',
    name: 'Assigned by AIRE Tribeca',
    specialty: 'Matched by sanctuary concierge to your selected treatment',
    bio: 'AIRE Ancient Baths assigns certified massage specialists upon arrival. Individual therapist rosters can be added or managed by spa administrators in the Admin Panel.',
    active: true,
    isPlaceholder: true,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Candlelit Brick Vault & Main Thermal Pool',
    category: 'Architecture',
    imageUrl: GENERATED_IMAGES.sanctuary,
    caption: 'Architectural atmosphere study inspired by the restored 1883 Tribeca textile factory. Verified venue photography can be uploaded via Admin.',
    isVerifiedPhoto: false,
    order: 1,
  },
  {
    id: 'gal-2',
    title: 'Skylit Tepidarium & Heated Marble Beds',
    category: 'Thermal Pools',
    imageUrl: GENERATED_IMAGES.tepidarium,
    caption: 'Architectural atmosphere study of the warm Tepidarium bath and monolithic travertine resting benches.',
    isVerifiedPhoto: false,
    order: 2,
  },
  {
    id: 'gal-3',
    title: 'Vaulted Saltwater Flotarium',
    category: 'Thermal Pools',
    imageUrl: GENERATED_IMAGES.flotarium,
    caption: 'Architectural atmosphere study of the high-salinity float bath illuminated by indirect bronze light.',
    isVerifiedPhoto: false,
    order: 3,
  },
  {
    id: 'gal-4',
    title: 'Private Red Wine Bath Alcove',
    category: 'Rituals',
    imageUrl: GENERATED_IMAGES.wineBath,
    caption: 'Architectural atmosphere study inspired by The Signature Wine Experience soaking ritual.',
    isVerifiedPhoto: false,
    order: 4,
  },
  {
    id: 'gal-5',
    title: 'Warm Linen Massage Sanctuary',
    category: 'Suites',
    imageUrl: GENERATED_IMAGES.massage,
    caption: 'Architectural atmosphere study of a hushed candlelit bodywork room.',
    isVerifiedPhoto: false,
    order: 5,
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Preparation',
    question: 'What do I need to bring for my thermal bath session?',
    answer:
      'Only swimwear is required. AIRE Ancient Baths New York · Tribeca provides bathrobes, towels, non-slip footwear, personal lockers, and full vanity amenities including hair dryers and body care products.',
    order: 1,
  },
  {
    id: 'faq-2',
    category: 'Thermal Baths',
    question: 'Are mobile phones or cameras allowed inside the bath area?',
    answer:
      'No. To protect guest privacy and preserve a completely disconnected, quiet sanctuary, cell phones, smartwatches with cameras, and all photographic equipment are strictly prohibited inside the baths.',
    order: 2,
  },
  {
    id: 'faq-3',
    category: 'Booking',
    question: 'How early should I arrive before my reservation?',
    answer:
      'We recommend arriving 15 minutes prior to your scheduled session so you can check in calmly, change in the locker room, and begin your thermal circuit without rushing.',
    order: 3,
  },
  {
    id: 'faq-4',
    category: 'Thermal Baths',
    question: 'Which baths are included in the Ancient Thermal Bath circuit?',
    answer:
      'Every thermal circuit includes self-guided access to the Caldarium (102°F hot bath), Tepidarium (97°F skylit warm bath), Frigidarium (50°F–57°F cold and ice baths), Flotarium (saltwater float bath), Balneum (Bath of a Thousand Jets), Vaporium (steam room), salt exfoliation area, and heated marble stones.',
    order: 4,
  },
  {
    id: 'faq-5',
    category: 'Policies',
    question: 'Can I reschedule or cancel my appointment?',
    answer:
      'Yes. Signed-in guests can reschedule to another available time slot or cancel directly from their Customer Dashboard. Please review our booking notice period in Terms & Conditions or call +1 917-563-4542 for same-day assistance.',
    order: 5,
  },
  {
    id: 'faq-6',
    category: 'Booking',
    question: 'What are the opening hours at 88 Franklin Street?',
    answer:
      'AIRE Ancient Baths Tribeca is open Monday to Thursday from 10:00 AM to 10:00 PM, and Friday to Sunday from 8:00 AM to 11:00 PM. Telephone support is available daily from 8:00 AM to 10:00 PM.',
    order: 6,
  },
];
