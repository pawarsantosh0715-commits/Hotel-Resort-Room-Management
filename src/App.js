import React, { useCallback, useEffect, useState } from 'react';
import {
  createBackendReservation,
  deleteBackendRoom,
  fetchAvailableRooms,
  fetchReceptionData,
  fetchReservationsData,
  mapBackendReservation,
  mapBackendRoom,
  saveBackendRoom,
  toggleHousekeepingStatus,
  transitionReservationStatus,
  updateBackendRoomStatus,
} from './Services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Preloader from './components/PreLoader';
import GalleryDetailPage from './pages/gallery/GalleryDetailsPage';
import RoomDetailModal from './components/RoomDetailModal';
import HomePage from './pages/home/Homepage';
import RoomsPage from './pages/rooms/Roompage';
import BookingPage from './pages/booking/BookingPage';
import FrontDeskPage from './pages/frontdesk/FrontDeskPage';
import GuestFolioPage from './pages/folio/GuestFolioPage';
import AdminManagerPage from './pages/admin/AdminManagerPage';
import AuthPage from './pages/auth/AuthPage';
import ProfilePage from './pages/profile/ProfilePage';

const VALID_PAGES = new Set([
  'home',
  'rooms',
  'booking',
  'frontdesk',
  'folio',
  'admin',
  'auth',
  'profile',
  'gallery-detail',
]);

function getInitialPage() {
  const hash = window.location.hash.replace(/^#/, '');
  return VALID_PAGES.has(hash) ? hash : 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [rooms, setRooms] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(null);
  const [showPreloader, setShowPreloader] = useState(true);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ag_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [roomFilter, setRoomFilter] = useState({
    type: 'All',
    checkIn: '',
    checkOut: '',
    guests: 1,
  });
  const [availabilityRooms, setAvailabilityRooms] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [detailRoom, setDetailRoom] = useState(null);
  const [bookingContext, setBookingContext] = useState({
    room: null,
    plan: 'CP',
    checkIn: '',
    checkOut: '',
    guests: 2,
  });

  const navigateTo = (page) => {
    const nextPage = VALID_PAGES.has(page) ? page : 'home';
    setActivePage(nextPage);
    if (window.location.hash !== `#${nextPage}`) {
      window.location.hash = nextPage;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (VALID_PAGES.has(hash)) {
        setActivePage(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshLiveData = useCallback(async () => {
    try {
      const [reception, resData] = await Promise.all([
        fetchReceptionData(),
        fetchReservationsData(),
      ]);

      setRooms(Array.isArray(reception?.rooms) ? reception.rooms.map(mapBackendRoom) : []);
      setReservations(
        Array.isArray(resData?.reservations)
          ? resData.reservations.map(mapBackendReservation)
          : []
      );
      setSyncError('');
    } catch (err) {
      setSyncError('Live database se connect nahi ho pa raha. XAMPP Apache (port 8080) check karein.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    refreshLiveData();
    const timer = setInterval(refreshLiveData, 15000);
    return () => clearInterval(timer);
  }, [refreshLiveData]);

  const handleSearchRooms = async (search) => {
    setRoomFilter({
      type: search.type || 'All',
      checkIn: search.checkIn || '',
      checkOut: search.checkOut || '',
      guests: Number(search.guests || 1),
    });
    navigateTo('rooms');

    if (search.checkIn && search.checkOut) {
      setAvailabilityLoading(true);
      try {
        const available = await fetchAvailableRooms({
          checkIn: search.checkIn,
          checkOut: search.checkOut,
          guests: search.guests,
        });
        setAvailabilityRooms(available);
      } catch (err) {
        setAvailabilityRooms(null);
        setSyncError(err.message || 'Availability check failed.');
      } finally {
        setAvailabilityLoading(false);
      }
    } else {
      setAvailabilityRooms(null);
    }
  };

  const handleClearAvailability = () => {
    setAvailabilityRooms(null);
    setRoomFilter({ type: 'All', checkIn: '', checkOut: '', guests: 1 });
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('ag_user', JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
    navigateTo(user.role === 'admin' ? 'admin' : 'profile');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('ag_user');
    } catch {
      // ignore storage errors
    }
    navigateTo('home');
  };

  const handleSelectRoom = (room, plan = 'CP') => {
    setDetailRoom(null);
    setBookingContext({
      room,
      plan,
      checkIn: roomFilter.checkIn || '',
      checkOut: roomFilter.checkOut || '',
      guests: roomFilter.guests || 2,
    });
    navigateTo('booking');
  };

  const handleConfirmBooking = async (newReservation) => {
    const created = await createBackendReservation(newReservation);
    await refreshLiveData();
    return created;
  };

  const handleTransitionReservation = async (bookingReference, action, markRoomAvailable = false) => {
    await transitionReservationStatus({ bookingReference, action, markRoomAvailable });
    await refreshLiveData();
  };

  const handleUpdateRoomStatus = async (roomId, status) => {
    const target = rooms.find((r) => r.id === roomId);
    if (!target?.backendId) return;
    await updateBackendRoomStatus(target.backendId, status);
    await refreshLiveData();
  };

  const handleSaveRoom = async (savedRoom, isEdit) => {
    await saveBackendRoom(savedRoom, isEdit);
    await refreshLiveData();
  };

  const handleDeleteRoom = async (roomId) => {
    const target = rooms.find((r) => r.id === roomId);
    if (!target) return;
    await deleteBackendRoom(target);
    await refreshLiveData();
  };

  const handleToggleHousekeeping = async (room) => {
    if (!room?.backendId) return;
    const nextStatus = room.status === 'Cleaning' ? 'Available' : 'Cleaning';
    await toggleHousekeepingStatus(room.backendId, nextStatus);
    await refreshLiveData();
  };

  const handleOpenGalleryItem = (item) => {
    setSelectedGalleryItem(item);
    navigateTo('gallery-detail');
  };

  return (
    <div className="ag-app">
      {showPreloader && <Preloader onFinish={() => setShowPreloader(false)} />}

      <Navbar
        activePage={activePage}
        onNavigate={navigateTo}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main>
        {syncError && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '0.75rem 1.25rem', textAlign: 'center', fontWeight: 600 }}>
            {syncError}
          </div>
        )}
        {loadingData && rooms.length === 0 && (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading live database records...
          </div>
        )}
        {activePage === 'home' && (
          <HomePage
            onSearchRooms={handleSearchRooms}
            onNavigate={navigateTo}
            onOpenGalleryItem={handleOpenGalleryItem}
          />
        )}
        {activePage === 'auth' && (
          <AuthPage
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'gallery-detail' && (
          <GalleryDetailPage
            item={selectedGalleryItem}
            onBack={() => navigateTo('home')}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'rooms' && (
          <RoomsPage
            rooms={availabilityRooms ?? rooms}
            initialFilter={roomFilter}
            availabilityLoading={availabilityLoading}
            onClearAvailability={handleClearAvailability}
            onViewDetails={(room) => setDetailRoom(room)}
            onSelectRoom={handleSelectRoom}
          />
        )}

        {activePage === 'booking' && (
          <BookingPage
            rooms={rooms}
            preselectedRoom={bookingContext.room}
            preselectedPlan={bookingContext.plan}
            preselectedCheckIn={bookingContext.checkIn}
            preselectedCheckOut={bookingContext.checkOut}
            preselectedGuests={bookingContext.guests}
            onConfirmBooking={handleConfirmBooking}
            onGoToFolio={() => navigateTo('folio')}
          />
        )}

        {activePage === 'frontdesk' && (
          <FrontDeskPage
            rooms={rooms}
            reservations={reservations}
            onUpdateRoomStatus={handleUpdateRoomStatus}
            onTransitionReservation={handleTransitionReservation}
          />
        )}

        {activePage === 'folio' && <GuestFolioPage reservations={reservations} />}

        {activePage === 'admin' && (
          <AdminManagerPage
            rooms={rooms}
            reservations={reservations}
            onSaveRoom={handleSaveRoom}
            onDeleteRoom={handleDeleteRoom}
            onToggleHousekeeping={handleToggleHousekeeping}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage
            user={currentUser}
            reservations={reservations}
            rooms={rooms}
            onNavigate={navigateTo}
            onLogout={handleLogout}
          />
        )}
      </main>

      <Footer onNavigate={navigateTo} />
      {detailRoom && (
        <RoomDetailModal
          room={detailRoom}
          onClose={() => setDetailRoom(null)}
          onBookWithPlan={handleSelectRoom}
        />
      )}
    </div>
  );
}