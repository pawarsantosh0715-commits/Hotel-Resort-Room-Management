const DEFAULT_API_BASE =
  window.location.port === '8080'
    ? '/Hotel-Resort-Room-Management/backend/public/api'
    : 'http://localhost:8080/Hotel-Resort-Room-Management/backend/public/api';

export const API_BASE = process.env.REACT_APP_API_URL || DEFAULT_API_BASE;

const STATUS_MAP = {
  available: 'Available',
  occupied: 'Occupied',
  cleaning: 'Cleaning',
  maintenance: 'Maintenance',
};

const REVERSE_STATUS_MAP = {
  Available: 'available',
  Occupied: 'occupied',
  Cleaning: 'cleaning',
  Maintenance: 'maintenance',
};

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=80',
];

function inferRoomType(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('villa')) return 'Villa';
  if (lower.includes('suite') || lower.includes('penthouse')) return 'Suite';
  return 'Deluxe';
}

function parseAmenities(rawAmenities) {
  if (Array.isArray(rawAmenities)) return rawAmenities;
  if (typeof rawAmenities === 'string' && rawAmenities.trim() !== '') {
    try {
      const parsed = JSON.parse(rawAmenities);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return rawAmenities.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return ['Wi-Fi', 'AC'];
}

export function mapBackendRoom(row) {
  const roomNumber = String(row.room_number || '');
  const typeLabel = inferRoomType(row.room_type_name);
  const statusKey = String(row.status || '').toLowerCase();

  return {
    id: `RM-${roomNumber}`,
    backendId: Number(row.id),
    number: roomNumber,
    name: row.room_type_name || `Room ${roomNumber}`,
    type: typeLabel,
    floor: Number(row.floor || 1),
    bedType: typeLabel === 'Villa' ? 'King Bed + Daybed' : typeLabel === 'Suite' ? 'King Bed' : 'Queen Bed',
    maxOccupancy: Number(row.max_occupancy || 2),
    tariff: Number(row.base_rate || 0),
    size: typeLabel === 'Villa' ? '120 sq m' : typeLabel === 'Suite' ? '78 sq m' : '50 sq m',
    status: STATUS_MAP[statusKey] || 'Available',
    guestName: statusKey === 'occupied' ? (row.guest_name || '') : '',
    amenities: parseAmenities(row.amenities),
    images: FALLBACK_IMAGES,
    description:
      row.room_type_description ||
      row.notes ||
      'Curated resort accommodation with modern coastal elegance.',
  };
}

export function mapBackendReservation(row) {
  const checkIn = row.check_in_date || '';
  const checkOut = row.check_out_date || '';
  let nights = 1;
  if (checkIn && checkOut) {
    const diff = Math.round((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
    nights = Math.max(1, diff);
  }

  const baseRate = Number(row.base_rate || 0);
  const extrasCharges = Number(row.extras_charges || 0);
  const mealRate = nights > 0 ? Math.round(extrasCharges / nights) : 0;

  return {
    id: row.booking_reference || `RES-${row.id}`,
    backendId: Number(row.id),
    guestName: `${row.guest_first_name || ''} ${row.guest_last_name || ''}`.trim() || 'Guest',
    email: row.guest_email || '',
    phone: row.guest_phone || '',
    roomId: `RM-${row.room_number}`,
    roomNumber: String(row.room_number || ''),
    roomName: row.room_type_name || `Room ${row.room_number}`,
    checkIn,
    checkOut,
    nights,
    guests: Number(row.num_guests || 1),
    mealPlan: row.meal_plan || 'CP',
    roomRate: baseRate,
    mealRate,
    extras: 0,
    billNumber: row.bill_number || '',
    paymentStatus: row.payment_status || 'unpaid',
    issuedAt: row.issued_at ? String(row.issued_at).slice(0, 10) : checkIn,
    status: String(row.status || 'confirmed').replace('_', ' '),
  };
}

export async function fetchReceptionData() {
  const res = await fetch(`${API_BASE}/reception.php`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Reception API failed (${res.status})`);
  }
  return res.json();
}

export async function fetchReservationsData() {
  const res = await fetch(`${API_BASE}/reservations.php`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Reservations API failed (${res.status})`);
  }
  return res.json();
}

export async function updateBackendRoomStatus(backendRoomId, statusLabel) {
  const status = REVERSE_STATUS_MAP[statusLabel] || 'available';
  if (!backendRoomId) return null;

  const res = await fetch(`${API_BASE}/reception.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      action: 'set_room_status',
      room_id: backendRoomId,
      status,
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update room status (${res.status})`);
  }
  return res.json();
}

export async function loginUser({ email, password, role }) {
  const res = await fetch(`${API_BASE}/auth.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ action: 'login', email, password, role }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Login failed');
  }
  return data.user;
}

export async function registerUser({ name, email, phone, password, role }) {
  const res = await fetch(`${API_BASE}/auth.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ action: 'register', name, email, phone, password, role }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Registration failed');
  }
  return data.user;
}

export async function createBackendReservation(reservation) {
  const res = await fetch(`${API_BASE}/reservations.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      guest_name: reservation.guestName,
      email: reservation.email,
      phone: reservation.phone,
      id_proof: reservation.idProof || 'Passport',
      room_number: reservation.roomNumber,
      check_in_date: reservation.checkIn,
      check_out_date: reservation.checkOut,
      num_guests: reservation.guests,
      meal_plan: reservation.mealPlan,
      special_requests: reservation.requests || '',
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to save reservation');
  }
  return data;
}

export async function saveBackendRoom(room, isEdit) {
  const res = await fetch(`${API_BASE}/rooms.php`, {
    method: isEdit ? 'PATCH' : 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      id: room.backendId || undefined,
      room_number: room.number,
      name: room.name,
      floor: room.floor,
      tariff: room.tariff,
      maxOccupancy: room.maxOccupancy,
      status: REVERSE_STATUS_MAP[room.status] || 'available',
      description: room.description || '',
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to save room');
  }
  return data;
}

export async function deleteBackendRoom(room) {
  const res = await fetch(`${API_BASE}/rooms.php`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      id: room?.backendId || undefined,
      room_number: room?.number || undefined,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete room');
  }
  return data;
}

export async function fetchFolioInvoice(bookingReference) {
  const res = await fetch(
    `${API_BASE}/folio.php?booking_reference=${encodeURIComponent(bookingReference)}`,
    { headers: { Accept: 'application/json' } }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load folio invoice');
  }
  return data;
}

export async function addFolioCharge({ bookingReference, category, description, amount, quantity }) {
  const res = await fetch(`${API_BASE}/folio.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      booking_reference: bookingReference,
      category,
      description,
      amount: Number(amount),
      quantity: Number(quantity || 1),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to add charge');
  }
  return data;
}

export async function deleteFolioCharge(chargeId) {
  const res = await fetch(`${API_BASE}/folio.php?charge_id=${encodeURIComponent(chargeId)}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete charge');
  }
  return data;
}

export async function fetchAvailableRooms({ checkIn, checkOut, guests = 1 }) {
  const params = new URLSearchParams({
    check_in: checkIn,
    check_out: checkOut,
    guests: String(Math.max(1, Number(guests) || 1)),
  });
  const res = await fetch(`${API_BASE}/rooms.php?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Availability API failed (${res.status})`);
  }
  return Array.isArray(data.rooms) ? data.rooms.map(mapBackendRoom) : [];
}

export async function transitionReservationStatus({ bookingReference, action, markRoomAvailable = false }) {
  const res = await fetch(`${API_BASE}/reception.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      booking_reference: bookingReference,
      action,
      mark_room_available: markRoomAvailable,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Reception action failed (${res.status})`);
  }
  return data;
}

export async function fetchAnalyticsData({ startDate = '', endDate = '' } = {}) {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const qs = params.toString();
  const res = await fetch(`${API_BASE}/analytics.php${qs ? `?${qs}` : ''}`, {
    headers: { Accept: 'application/json' },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Analytics API failed (${res.status})`);
  }
  return data;
}

export async function toggleHousekeepingStatus(backendRoomId, status = null) {
  const res = await fetch(`${API_BASE}/housekeeping.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      room_id: backendRoomId,
      ...(status ? { status: REVERSE_STATUS_MAP[status] || status.toLowerCase() } : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to toggle housekeeping status');
  }
  return data;
}

