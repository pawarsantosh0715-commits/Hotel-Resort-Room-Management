import React, { useState } from 'react';
import { INITIAL_ROOMS, INITIAL_RESERVATIONS } from './data/mockdata';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Preloader from './components/PreLoader';
import GalleryDetailPage from './pages/GalleryDetailsPage';
import RoomDetailModal from './components/RoomDetailModal';
import HomePage from './pages/Homepage';
import RoomsPage from './pages/Roompage';
import BookingPage from './pages/BookingPage';
import FrontDeskPage from './pages/FrontDeskPage';
import GuestFolioPage from './pages/GuestFolioPage';
import AdminManagerPage from './pages/AdminManagerPage';
import AuthPage from './pages/AuthPage';

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [reservations, setReservations] = useState(INITIAL_RESERVATIONS);
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(null);
  const [showPreloader, setShowPreloader] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  const [roomFilter, setRoomFilter] = useState({ type: 'All' });
  const [detailRoom, setDetailRoom] = useState(null);
  const [bookingContext, setBookingContext] = useState({ room: null, plan: 'CP' });

  const handleSearchRooms = (search) => {
    setRoomFilter({ type: search.type });
    setActivePage('rooms');
  };

  const handleAuthSuccess = (user) => {
  setCurrentUser(user);
  setActivePage(user.role === 'admin' ? 'admin' : 'home');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
  const handleSelectRoom = (room, plan = 'CP') => {
    setDetailRoom(null);
    setBookingContext({ room, plan });
    setActivePage('booking');
  };

  const handleConfirmBooking = (newReservation) => {
    setReservations((prev) => [newReservation, ...prev]);
    setRooms((prev) =>
      prev.map((r) =>
        r.id === newReservation.roomId
          ? { ...r, status: 'Occupied', guestName: newReservation.guestName }
          : r
      )
    );
    setActivePage('folio');
  };

  const handleUpdateRoomStatus = (roomId, status) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? { ...r, status, guestName: status === 'Available' ? '' : r.guestName }
          : r
      )
    );
  };

  const handleSaveRoom = (savedRoom, isEdit) => {
    setRooms((prev) =>
      isEdit ? prev.map((r) => (r.id === savedRoom.id ? savedRoom : r)) : [savedRoom, ...prev]
    );
  };

  const handleDeleteRoom = (roomId) => {
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
  };

  const handleOpenGalleryItem = (item) => {
  setSelectedGalleryItem(item);
  setActivePage('gallery-detail');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

 return (
    <div className="ag-app">
      {showPreloader && <Preloader onFinish={() => setShowPreloader(false)} />}
      
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      <main>
       {activePage === 'home' && (
          <HomePage
            onSearchRooms={handleSearchRooms}
            onNavigate={setActivePage}
            onOpenGalleryItem={handleOpenGalleryItem}
          />
        )}
        {activePage === 'auth' && (
          <AuthPage
            onAuthSuccess={handleAuthSuccess}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'gallery-detail' && (
          <GalleryDetailPage
            item={selectedGalleryItem}
            onBack={() => setActivePage('home')}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'rooms' && (
          <RoomsPage
            rooms={rooms}
            initialFilter={roomFilter}
            onViewDetails={(room) => setDetailRoom(room)}
            onSelectRoom={handleSelectRoom}
          />
        )}

        {activePage === 'booking' && (
          <BookingPage
            rooms={rooms}
            preselectedRoom={bookingContext.room}
            preselectedPlan={bookingContext.plan}
            onConfirmBooking={handleConfirmBooking}
          />
        )}

        {activePage === 'frontdesk' && (
          <FrontDeskPage rooms={rooms} onUpdateRoomStatus={handleUpdateRoomStatus} />
        )}

        {activePage === 'folio' && <GuestFolioPage reservations={reservations} />}

        {activePage === 'admin' && (
          <AdminManagerPage
            rooms={rooms}
            reservations={reservations}
            onSaveRoom={handleSaveRoom}
            onDeleteRoom={handleDeleteRoom}
          />
        )}
      </main>


      <Footer onNavigate={setActivePage} />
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