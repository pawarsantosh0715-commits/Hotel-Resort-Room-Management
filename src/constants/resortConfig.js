export const MEAL_PLANS = [
  { code: 'EP', name: 'Room Only (EP)', desc: 'Accommodation only', addonPerNight: 0 },
  { code: 'CP', name: 'Bed & Breakfast (CP)', desc: 'Daily artisan breakfast included', addonPerNight: 850 },
  { code: 'MAP', name: 'Half Board (MAP)', desc: 'Breakfast + curated dinner', addonPerNight: 1850 },
  { code: 'AP', name: 'Full Board (AP)', desc: 'All meals & resort dining', addonPerNight: 2800 },
];

export const AMENITIES_SHOWCASE = [
  {
    id: 'infinity-pool',
    icon: '🌊',
    title: 'Private Cliffside Infinity Pool',
    subtitle: 'Heated Saltwater Horizon Pool',
    desc: 'Heated saltwater pool overlooking the Arabian Sea horizon.',
    fullDesc:
      'Suspended along the edge of our limestone cliff, the heated saltwater infinity pool offers uninterrupted ocean views, private shaded cabanas, underwater loungers, and dedicated poolside refreshment service from sunrise to starlight.',
    image:
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80',
    timings: '6:30 AM – 10:00 PM',
    location: 'Main Cliffside Terrace, Level 1',
    highlights: [
      'Heated Saltwater Pool',
      'Private Cabanas',
      'Poolside Mocktail Bar',
      'Towel & Sunscreen Service',
    ],
  },
  {
    id: 'holistic-spa',
    icon: '🧖',
    title: 'Aurelia Holistic Spa',
    subtitle: 'Wellness & Ayurvedic Sanctuary',
    desc: 'Ayurvedic therapies, hydrotherapy suites, and sunset sound baths.',
    fullDesc:
      'Inspired by ancient coastal healing rituals, our tranquil spa features ocean-breeze treatment pavilions, warm herbal oil therapies, hydrotherapy plunge pools, steam rooms, and daily guided sunset sound baths.',
    image:
      'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=80',
    timings: '8:00 AM – 9:00 PM',
    location: 'Botanical Courtyard Wing',
    highlights: [
      'Ayurvedic Therapies',
      'Hydrotherapy Suites',
      'Couple Spa Pavilions',
      'Sunset Sound Baths',
    ],
  },
  {
    id: 'fine-dining',
    icon: '🍽️',
    title: 'Coastal Fine Dining',
    subtitle: 'Oceanfront Culinary Experience',
    desc: 'Chef-curated seafood, wood-fired specialties, and sommelier cellar.',
    fullDesc:
      'Savor fresh line-caught coastal delicacies, artisanal wood-fired plates, and organic estate produce under lantern-lit skies. Our resident sommelier pairs every tasting menu with rare international and local vintages.',
    image:
      'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80',
    timings: '7:00 AM – 11:30 PM',
    location: 'Oceanfront Pavilion',
    highlights: [
      'Chef Tasting Menu',
      'Wood-Fired Grill',
      'Private Beach Dining',
      'Sommelier Wine Cellar',
    ],
  },
  {
    id: 'butler-concierge',
    icon: '🛎️',
    title: '24/7 Butler & Concierge',
    subtitle: 'Bespoke Personal Hospitality',
    desc: 'Seamless airport transfers, private yacht charters, and in-villa dining.',
    fullDesc:
      'From the moment you arrive, your dedicated butler curates every detail of your stay—arranging luxury chauffeur transfers, private sunset yacht excursions, in-villa floating breakfasts, and personalized itinerary planning.',
    image:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    timings: 'Available 24 Hours',
    location: 'Grand Lobby & In-Villa Desk',
    highlights: [
      'Airport Transfers',
      'Private Yacht Charters',
      'In-Villa Dining',
      'Custom Excursions',
    ],
  },
];

export const SIGNATURE_SANCTUARIES = [
  {
    id: 'cliff-villa',
    shortTitle: 'Cliff Villa',
    title: 'Presidential Cliff Villa',
    image: './assets/rooms/room-401.jpg',
    description:
      'Private heated infinity pool, two king bedrooms, and dedicated butler service perched above the sea.',
  },
  {
    id: 'beach-suite',
    shortTitle: 'Beach Suite',
    title: 'Beachfront Suite',
    image: './assets/rooms/room-301.jpg',
    description:
      'Direct shoreline access, separate living pavilion, and deep soaking tub.',
  },
  {
    id: 'exec-suite',
    shortTitle: 'Executive Suite',
    title: 'Executive Lounge Suite',
    image: './assets/rooms/room-305.jpg',
    description:
      'Panoramic resort terrace, private executive lounge privileges, and dedicated studio workspace.',
  },
  {
    id: 'ocean-deluxe',
    shortTitle: 'Ocean Deluxe',
    title: 'Deluxe Ocean View',
    image: './assets/rooms/room-201.jpg',
    description:
      'Expansive sunset balcony, rain shower, and handcrafted coastal interiors.',
  },
];

export const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    title: 'Presidential Cliff Pool',
    size: 'tall',
    url: './assets/rooms/room-401.jpg',
    category: 'Villa',
    subtitle: 'Private heated infinity pool overlooking the coast',
    description:
      'Perched on the resort cliffside with unobstructed ocean views and private sunset dining deck.',
    location: 'Upper Cliffside Wing, Level 4',
    timings: 'Check-in: 2:00 PM | Check-out: 11:00 AM',
  },
  {
    id: 'gal-2',
    title: 'Beachfront Living Pavilion',
    size: 'wide',
    url: './assets/rooms/room-301.jpg',
    category: 'Suite',
    subtitle: 'Steps away from the private shoreline',
    description:
      'Direct beach access with curated coastal furnishings and private cabana service.',
    location: 'Private Shoreline Wing, Level 3',
    timings: 'Check-in: 2:00 PM | Check-out: 11:00 AM',
  },
  {
    id: 'gal-3',
    title: 'Executive Terrace Suite',
    size: '',
    url: './assets/rooms/room-305.jpg',
    category: 'Suite',
    subtitle: 'Panoramic views & lounge privileges',
    description:
      'Designed for extended stays with a private terrace and executive lounge access.',
    location: 'Executive Tower, Level 3',
    timings: 'Check-in: 2:00 PM | Check-out: 11:00 AM',
  },
  {
    id: 'gal-4',
    title: 'Ocean View King Suite',
    size: '',
    url: './assets/rooms/room-204.jpg',
    category: 'Deluxe',
    subtitle: 'Sun-drenched coastal elegance',
    description:
      'Spacious king accommodation featuring a soaking tub and espresso bar.',
    location: 'Oceanfront Wing, Level 2',
    timings: 'Check-in: 2:00 PM | Check-out: 11:00 AM',
  },
  {
    id: 'gal-5',
    title: 'Garden Courtyard Sanctuary',
    size: 'wide',
    url: './assets/rooms/room-104.jpg',
    category: 'Standard',
    subtitle: 'Surrounded by tropical palms',
    description:
      'Tranquil ground-level retreat with sunrise balcony and courtyard access.',
    location: 'Ground Floor, Botanical Courtyard Wing',
    timings: 'Check-in: 2:00 PM | Check-out: 11:00 AM',
  },
  {
    id: 'gal-6',
    title: 'Sunset Horizon Wing',
    size: '',
    url: './assets/rooms/room-203.jpg',
    category: 'Deluxe',
    subtitle: 'Golden hour ocean panorama',
    description:
      'West-facing private terrace crafted for unforgettable coastal sunsets.',
    location: 'West Horizon Wing, Level 2',
    timings: 'Check-in: 2:00 PM | Check-out: 11:00 AM',
  },
];