import React, { useCallback, useEffect, useState } from 'react';
import {
  createBackendReservation,
  deleteBackendRoom,
  fetchAvailableRooms,
  fetchReceptionData,
  fetchRegisteredUsers,
  fetchReservationsData,
  fetchRoomNotifications,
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
import AboutPage from './pages/about/AboutPage';
import ContactPage from './pages/contact/ContactPage';
import WelcomeAudio from './pages/welcome/WelcomeAudio';

const VALID_PAGES = new Set([
  'home',
  'rooms',
  'about',
  'contact',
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
  const [activeAdminTab, setActiveAdminTab] = useState('analytics');
  const [rooms, setRooms] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(null);
  const [showPreloader, setShowPreloader] = useState(() => {
    try {
      return !sessionStorage.getItem('ag_preloader_seen');
    } catch {
      return true;
    }
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      localStorage.removeItem('ag_user');
      const saved = sessionStorage.getItem('ag_user');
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

  const isLoggedIn = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';

  const navigateTo = (page, adminTab) => {
    let nextPage = VALID_PAGES.has(page) ? page : 'home';
    const authPages = ['booking', 'frontdesk', 'folio', 'profile', 'admin'];
    if (authPages.includes(nextPage) && !isLoggedIn) {
      nextPage = 'auth';
    }
    if (nextPage === 'admin' && adminTab) {
      setActiveAdminTab(adminTab);
    }
    setActivePage(nextPage);
    if (window.location.hash !== `#${nextPage}`) {
      window.location.hash = nextPage;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAdminTab = (tabId) => {
    setActiveAdminTab(tabId);
    navigateTo('admin', tabId);
  };

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (VALID_PAGES.has(hash)) {
        const authPages = ['booking', 'frontdesk', 'folio', 'profile', 'admin'];
        if (authPages.includes(hash) && !isLoggedIn) {
          setActivePage('auth');
          window.location.hash = 'auth';
          return;
        }
        setActivePage(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isLoggedIn]);

  const refreshLiveData = useCallback(async () => {
    try {
      const [reception, resData, usersData, notifData] = await Promise.all([
        fetchReceptionData(),
        fetchReservationsData(),
        fetchRegisteredUsers(),
        fetchRoomNotifications(),
      ]);

      setRooms(Array.isArray(reception?.rooms) ? reception.rooms.map(mapBackendRoom) : []);
      setReservations(
        Array.isArray(resData?.reservations)
          ? resData.reservations.map(mapBackendReservation)
          : []
      );
      setUsers(Array.isArray(usersData?.users) ? usersData.users : []);
      setNotifications(
        Array.isArray(notifData?.notifications) ? notifData.notifications : []
      );
      setLastSyncedAt(new Date());
      setSyncError('');
    } catch (err) {
      setSyncError('Live database se connect nahi ho pa raha. XAMPP Apache (port 8080) ya server IP check karein.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    refreshLiveData();
    const timer = setInterval(refreshLiveData, 5000);
    const onFocus = () => refreshLiveData();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshLiveData();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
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

  const handlePreloaderFinish = () => {
    setShowPreloader(false);
    try {
      sessionStorage.setItem('ag_preloader_seen', '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    try {
      sessionStorage.setItem('ag_user', JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
    refreshLiveData();
    setShowPreloader(true);

    const targetPage = user?.role === 'admin' && activePage === 'admin' ? 'admin' : 'home';
    setActivePage(targetPage);
    if (window.location.hash !== `#${targetPage}`) {
      window.location.hash = targetPage;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      sessionStorage.removeItem('ag_user');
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
      {showPreloader && <Preloader onFinish={handlePreloaderFinish} />}
      <WelcomeAudio />

      <Navbar
        activePage={activePage}
        activeAdminTab={activeAdminTab}
        onNavigate={navigateTo}
        onSelectAdminTab={handleSelectAdminTab}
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
        {activePage === 'about' && <AboutPage onNavigate={navigateTo} />}
        {activePage === 'contact' && <ContactPage onNavigate={navigateTo} />}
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

        {activePage === 'frontdesk' && isAdmin && (
          <FrontDeskPage
            rooms={rooms}
            reservations={reservations}
            onUpdateRoomStatus={handleUpdateRoomStatus}
            onTransitionReservation={handleTransitionReservation}
          />
        )}
        {activePage === 'frontdesk' && !isAdmin && (
          <AuthPage
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'folio' && (
          <GuestFolioPage
            reservations={reservations}
            user={currentUser}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'admin' && isAdmin && (
          <AdminManagerPage
            activeTab={activeAdminTab}
            onChangeTab={setActiveAdminTab}
            rooms={rooms}
            reservations={reservations}
            users={users}
            notifications={notifications}
            lastSyncedAt={lastSyncedAt}
            onRefreshLive={refreshLiveData}
            onSaveRoom={handleSaveRoom}
            onDeleteRoom={handleDeleteRoom}
            onToggleHousekeeping={handleToggleHousekeeping}
            onUpdateRoomStatus={handleUpdateRoomStatus}
            onTransitionReservation={handleTransitionReservation}
          />
        )}
        {activePage === 'admin' && !isAdmin && (
          <AuthPage
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigateTo}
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

      <Footer onNavigate={navigateTo} currentUser={currentUser} />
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