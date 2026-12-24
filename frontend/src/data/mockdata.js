export const INITIAL_ROOMS = [
  {
    id: 'RM-101',
    number: '101',
    name: 'Presidential Ocean Villa',
    type: 'Villa',
    floor: 1,
    bedType: 'King Bed + Daybed',
    maxOccupancy: 4,
    tariff: 18500,
    size: '120 sq m',
    status: 'Available',
    guestName: '',
    amenities: ['Wi-Fi', 'AC', 'Private Pool', 'Breakfast'],
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1000&q=80',
    ],
    description:
      'Expansive beachfront sanctuary with a heated plunge pool, teak sun deck, and uninterrupted coastal views.',
  },
  {
    id: 'RM-102',
    number: '102',
    name: 'Royal Lagoon Suite',
    type: 'Suite',
    floor: 1,
    bedType: 'King Bed',
    maxOccupancy: 2,
    tariff: 12400,
    size: '78 sq m',
    status: 'Occupied',
    guestName: 'Aarav Mehta',
    amenities: ['Wi-Fi', 'AC', 'Pool', 'Breakfast'],
    images: [
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1000&q=80',
    ],
    description:
      'Direct lagoon access from your private marble terrace, paired with a soaking tub and curated mini-bar.',
  },
  {
    id: 'RM-201',
    number: '201',
    name: 'Botanical Canopy Room',
    type: 'Deluxe',
    floor: 2,
    bedType: 'Queen Bed',
    maxOccupancy: 2,
    tariff: 7800,
    size: '52 sq m',
    status: 'Available',
    guestName: '',
    amenities: ['Wi-Fi', 'AC', 'Breakfast'],
    images: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1000&q=80',
    ],
    description:
      'Perched among heritage palms with floor-to-ceiling louvers, handwoven linen, and a quiet reading alcove.',
  },
  {
    id: 'RM-202',
    number: '202',
    name: 'Courtyard Twin Deluxe',
    type: 'Deluxe',
    floor: 2,
    bedType: 'Twin Beds',
    maxOccupancy: 3,
    tariff: 6900,
    size: '48 sq m',
    status: 'Cleaning',
    guestName: '',
    amenities: ['Wi-Fi', 'AC', 'Pool'],
    images: [
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1000&q=80',
    ],
    description:
      'Bright dual-bed retreat overlooking the lotus courtyard, ideal for friends or small families.',
  },
  {
    id: 'RM-301',
    number: '301',
    name: 'Horizon Penthouse',
    type: 'Suite',
    floor: 3,
    bedType: 'King Bed + Sofa',
    maxOccupancy: 4,
    tariff: 15900,
    size: '104 sq m',
    status: 'Available',
    guestName: '',
    amenities: ['Wi-Fi', 'AC', 'Pool', 'Breakfast'],
    images: [
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
    ],
    description:
      'Top-floor panoramic suite featuring a wrap-around sunset veranda, private dining nook, and rain shower.',
  },
  {
    id: 'RM-302',
    number: '302',
    name: 'Heritage Garden Suite',
    type: 'Suite',
    floor: 3,
    bedType: 'King Bed',
    maxOccupancy: 2,
    tariff: 11200,
    size: '68 sq m',
    status: 'Maintenance',
    guestName: '',
    amenities: ['Wi-Fi', 'AC', 'Breakfast'],
    images: [
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
    ],
    description:
      'Classic sandstone suite framed by jasmine gardens and antique brass accents.',
  },
];

export const AMENITIES_SHOWCASE = [
  { icon: '∞', title: 'Infinity Pool', desc: 'Temperature-controlled cliffside pool overlooking the bay.' },
  { icon: '✦', title: 'Ayurveda Spa', desc: 'Holistic therapies, steam hammams, and botanical rituals.' },
  { icon: '◈', title: 'Fine Dining', desc: 'Coastal tasting menus crafted from seasonal farm harvests.' },
  { icon: '⌘', title: 'High-Speed Wi-Fi', desc: 'Seamless fiber connectivity across suites and gardens.' },
  { icon: '◎', title: 'Private Beach', desc: 'Reserved cabanas, sunset bonfires, and kayak access.' },
  { icon: '◇', title: '24/7 Concierge', desc: 'Chauffeur transfers, yacht charters, and curated tours.' },
];


export const MEAL_PLANS = [
  {
    code: 'EP',
    name: 'Room Only (EP)',
    addonPerNight: 0,
    perks: ['Luxury suite stay', 'Welcome drink', 'Wi-Fi & Pool access'],
  },
  {
    code: 'CP',
    name: 'Bed & Breakfast (CP)',
    addonPerNight: 1200,
    perks: ['Artisan buffet breakfast', 'In-room espresso service', 'Late checkout (1 PM)'],
  },
  {
    code: 'MAP',
    name: 'Half Board (MAP)',
    addonPerNight: 2800,
    perks: ['Daily breakfast', '3-course chef dinner', 'Evening high tea'],
  },
  {
    code: 'AP',
    name: 'All-Inclusive (AP)',
    addonPerNight: 4500,
    perks: ['All meals & beverages', '₹1,500 Spa credit', 'Airport transfer'],
  },
];

export const INITIAL_RESERVATIONS = [
  {
    id: 'RES-9041',
    guestName: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    phone: '+91 98250 11223',
    roomId: 'RM-102',
    roomNumber: '102',
    roomName: 'Royal Lagoon Suite',
    checkIn: '2026-12-22',
    checkOut: '2026-12-25',
    nights: 3,
    guests: 2,
    mealPlan: 'CP',
    roomRate: 12400,
    mealRate: 1200,
    extras: 2400,
    status: 'Checked-In',
  },
  {
    id: 'RES-9042',
    guestName: 'Priya Nair',
    email: 'priya.nair@example.com',
    phone: '+91 98791 44556',
    roomId: 'RM-101',
    roomNumber: '101',
    roomName: 'Presidential Ocean Villa',
    checkIn: '2026-12-26',
    checkOut: '2026-12-29',
    nights: 3,
    guests: 3,
    mealPlan: 'MAP',
    roomRate: 18500,
    mealRate: 2800,
    extras: 1500,
    status: 'Confirmed',
  },
  {
    id: 'RES-9043',
    guestName: 'Rohan Desai',
    email: 'rohan.desai@example.com',
    phone: '+91 99090 77889',
    roomId: 'RM-201',
    roomNumber: '201',
    roomName: 'Botanical Canopy Room',
    checkIn: '2026-12-18',
    checkOut: '2026-12-20',
    nights: 2,
    guests: 2,
    mealPlan: 'EP',
    roomRate: 7800,
    mealRate: 0,
    extras: 800,
    status: 'Checked-Out',
  },
];
export const SIGNATURE_SANCTUARIES = [
  {
    id: 'ocean-villa',
    title: 'Oceanfront Villa Sanctuary',
    shortTitle: 'Oceanfront\nVilla',
    description:
      'A secluded coastal sanctuary with a heated plunge pool, teak sun deck, and uninterrupted views of the bay.',
    image:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: 'lagoon-suite',
    title: 'Royal Lagoon Retreat',
    shortTitle: 'Lagoon\nRetreat',
    description:
      'Direct lagoon access from your private marble terrace, paired with a deep soaking tub and sunset lounge.',
    image:
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: 'botanical-court',
    title: 'Botanical Courtyard',
    shortTitle: 'Botanical\nCourtyard',
    description:
      'Perched among heritage palms with floor-to-ceiling louvers, handwoven linen, and a quiet reading alcove.',
    image:
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: 'horizon-deck',
    title: 'Horizon Cliffside Deck',
    shortTitle: 'Horizon\nDeck',
    description:
      'Elevated panoramic vistas framed by golden-hour infinity pools, private dining nooks, and warm sea breezes.',
    image:
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=85',
  },
];

export const GALLERY_ITEMS = [
  {
    id: 1,
    title: 'Main Infinity Pool at Dusk',
    category: 'Pool & Wellness',
    size: 'tall',
    url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80',
    location: 'Cliffside West Wing',
    hours: '6:00 AM – 10:00 PM',
    description:
      'A temperature-controlled horizon pool overlooking the bay, softly lit at dusk with poolside cabanas and herbal refreshment service.',
    highlights: [
      'Heated saltwater infinity edge',
      'Private sunset loungers & towel service',
      'Evening poolside mocktail bar',
    ],
  },
  {
    id: 2,
    title: 'Architectural Courtyard',
    category: 'Resort Grounds',
    size: 'wide',
    url: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1000&q=80',
    location: 'Central Heritage Plaza',
    hours: 'Open 24 Hours',
    description:
      'Whitewashed arches, reflecting pools, and palm-lined promenades designed to frame the coastal breeze and golden-hour light.',
    highlights: [
      'Reflecting pool & courtyard seating',
      'Direct access to suites and lobby lounge',
      'Evening acoustic performances on weekends',
    ],
  },
  {
    id: 3,
    title: 'Candlelit Terrace Dining',
    category: 'Fine Dining',
    size: '',
    url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
    location: 'Ocean Terrace, Level 2',
    hours: '7:00 PM – 11:30 PM',
    description:
      'An intimate open-air dining room serving seasonal coastal tasting menus paired with artisan breads and curated beverages.',
    highlights: [
      '5-course chef’s tasting menu',
      'Custom vegetarian & Jain menus available',
      'Private candlelight table setups on request',
    ],
  },
  {
    id: 4,
    title: 'Signature Spa Pavilion',
    category: 'Ayurveda & Spa',
    size: '',
    url: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=800&q=80',
    location: 'Botanical Garden Sanctuary',
    hours: '9:00 AM – 8:00 PM',
    description:
      'Quiet garden treatment suites offering traditional Ayurvedic oil therapies, warm stone massages, and botanical steam rituals.',
    highlights: [
      'Single & couple therapy pavilions',
      'Organic herbal oils & floral foot baths',
      'Complimentary steam and relaxation lounge',
    ],
  },
  {
    id: 5,
    title: 'Oceanfront Villa Deck',
    category: 'Private Living',
    size: 'wide',
    url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1000&q=80',
    location: 'South Beachfront Strip',
    hours: 'Exclusive to Villa Guests',
    description:
      'Expansive teak sun decks surrounded by tropical greenery and direct pool access—built for slow mornings and private afternoon lounging.',
    highlights: [
      'Private shaded gazebos & sunbeds',
      'In-villa breakfast & high tea service',
      'Panoramic mountain & garden backdrop',
    ],
  },
];