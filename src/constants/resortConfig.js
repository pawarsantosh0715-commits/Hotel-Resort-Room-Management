export const MEAL_PLANS = [
  { code: 'EP', name: 'Room Only (EP)', desc: 'Accommodation only', addonPerNight: 0 },
  { code: 'CP', name: 'Bed & Breakfast (CP)', desc: 'Daily artisan breakfast included', addonPerNight: 850 },
  { code: 'MAP', name: 'Half Board (MAP)', desc: 'Breakfast + curated dinner', addonPerNight: 1850 },
  { code: 'AP', name: 'Full Board (AP)', desc: 'All meals & resort dining', addonPerNight: 2800 },
];

export const AMENITIES_SHOWCASE = [
  { icon: '🌊', title: 'Private Cliffside Infinity Pool', desc: 'Heated saltwater pool overlooking the Arabian Sea horizon.' },
  { icon: '🧖', title: 'Aurelia Holistic Spa', desc: 'Ayurvedic therapies, hydrotherapy suites, and sunset sound baths.' },
  { icon: '🍽️', title: 'Coastal Fine Dining', desc: 'Chef-curated seafood, wood-fired specialties, and sommelier cellar.' },
  { icon: '🛎️', title: '24/7 Butler & Concierge', desc: 'Seamless airport transfers, private yacht charters, and in-villa dining.' },
];

export const SIGNATURE_SANCTUARIES = [
  {
    id: 'cliff-villa',
    shortTitle: 'Cliff Villa',
    title: 'Presidential Cliff Villa',
    image: './assets/rooms/room-401.jpg',
    description: 'Private heated infinity pool, two king bedrooms, and dedicated butler service perched above the sea.',
  },
  {
    id: 'beach-suite',
    shortTitle: 'Beach Suite',
    title: 'Beachfront Suite',
    image: './assets/rooms/room-301.jpg',
    description: 'Direct shoreline access, separate living pavilion, and deep soaking tub.',
  },
  {
    id: 'exec-suite',
    shortTitle: 'Executive Suite',
    title: 'Executive Lounge Suite',
    image: './assets/rooms/room-305.jpg',
    description: 'Panoramic resort terrace, private executive lounge privileges, and dedicated studio workspace.',
  },
  {
    id: 'ocean-deluxe',
    shortTitle: 'Ocean Deluxe',
    title: 'Deluxe Ocean View',
    image: './assets/rooms/room-201.jpg',
    description: 'Expansive sunset balcony, rain shower, and handcrafted coastal interiors.',
  },
];

export const GALLERY_ITEMS = [
  { id: 'gal-1', title: 'Presidential Cliff Pool', size: 'tall', url: './assets/rooms/room-401.jpg', category: 'Villa', subtitle: 'Private heated infinity pool overlooking the coast', description: 'Perched on the resort cliffside with unobstructed ocean views and private sunset dining deck.' },
  { id: 'gal-2', title: 'Beachfront Living Pavilion', size: 'wide', url: './assets/rooms/room-301.jpg', category: 'Suite', subtitle: 'Steps away from the private shoreline', description: 'Direct beach access with curated coastal furnishings and private cabana service.' },
  { id: 'gal-3', title: 'Executive Terrace Suite', size: '', url: './assets/rooms/room-305.jpg', category: 'Suite', subtitle: 'Panoramic views & lounge privileges', description: 'Designed for extended stays with a private terrace and executive lounge access.' },
  { id: 'gal-4', title: 'Ocean View King Suite', size: '', url: './assets/rooms/room-204.jpg', category: 'Deluxe', subtitle: 'Sun-drenched coastal elegance', description: 'Spacious king accommodation featuring a soaking tub and espresso bar.' },
  { id: 'gal-5', title: 'Garden Courtyard Sanctuary', size: 'wide', url: './assets/rooms/room-104.jpg', category: 'Standard', subtitle: 'Surrounded by tropical palms', description: 'Tranquil ground-level retreat with sunrise balcony and courtyard access.' },
  { id: 'gal-6', title: 'Sunset Horizon Wing', size: '', url: './assets/rooms/room-203.jpg', category: 'Deluxe', subtitle: 'Golden hour ocean panorama', description: 'West-facing private terrace crafted for unforgettable coastal sunsets.' },
];
