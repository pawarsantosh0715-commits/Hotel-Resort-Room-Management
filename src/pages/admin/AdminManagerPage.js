import React, { useState } from 'react';
import './AdminManagerPage.css';

const EMPTY_ROOM = {
  number: '',
  name: '',
  type: 'Suite',
  floor: 1,
  bedType: 'King Bed',
  maxOccupancy: 2,
  tariff: 9500,
  size: '60 sq m',
  status: 'Available',
};

export default function AdminManagerPage({ rooms, reservations, onSaveRoom, onDeleteRoom }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState(EMPTY_ROOM);

  // KPI Metrics (Task 18)
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
  const occupancyPct = totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const monthlyRevenue = reservations.reduce((sum, r) => {
    const sub = (r.roomRate + r.mealRate) * r.nights + r.extras;
    return sum + sub;
  }, 0);

  const revPar = totalRooms ? Math.round(monthlyRevenue / (totalRooms * 30)) : 0;

  const openAddModal = () => {
    setEditingRoom(null);
    setForm(EMPTY_ROOM);
    setModalOpen(true);
  };

  const openEditModal = (room) => {
    setEditingRoom(room);
    setForm({
      number: room.number,
      name: room.name,
      type: room.type,
      floor: room.floor,
      bedType: room.bedType,
      maxOccupancy: room.maxOccupancy,
      tariff: room.tariff,
      size: room.size,
      status: room.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const saved = editingRoom
      ? { ...editingRoom, ...form, floor: Number(form.floor), maxOccupancy: Number(form.maxOccupancy), tariff: Number(form.tariff) }
      : {
          ...form,
          id: `RM-${Date.now().toString().slice(-4)}`,
          floor: Number(form.floor),
          maxOccupancy: Number(form.maxOccupancy),
          tariff: Number(form.tariff),
          guestName: '',
          amenities: ['Wi-Fi', 'AC', 'Breakfast'],
          images: ['https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80'],
          description: 'Curated resort accommodation with modern coastal elegance.',
        };
    onSaveRoom(saved, Boolean(editingRoom));
    setModalOpen(false);
  };

  const filteredReservations = reservations.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      r.id.toLowerCase().includes(q) ||
      r.guestName.toLowerCase().includes(q) ||
      r.roomNumber.toLowerCase().includes(q) ||
      r.status.toLowerCase().includes(q)
    );
  });

  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Management Hub</span>
        <h2>KPI Dashboard &amp; Room Master</h2>
      </div>

      {/* Manager KPI Cards (Task 18) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Occupancy Rate</div>
          <div className="kpi-value">{occupancyPct}%</div>
          <div className="kpi-sub">{occupiedRooms} of {totalRooms} rooms occupied</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Monthly Revenue</div>
          <div className="kpi-value">₹{monthlyRevenue.toLocaleString('en-IN')}</div>
          <div className="kpi-sub">Gross bookings (pre-GST)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">RevPAR</div>
          <div className="kpi-value">₹{revPar.toLocaleString('en-IN')}</div>
          <div className="kpi-sub">Revenue per available room</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Reservations</div>
          <div className="kpi-value">{reservations.length}</div>
          <div className="kpi-sub">Total folio records</div>
        </div>
      </div>

      {/* Room Master Table (Task 17) */}
      <div className="admin-panel">
        <div className="admin-panel-header">
          <h3>Room Inventory Master</h3>
          <button className="btn-primary" onClick={openAddModal}>+ Add New Room</button>
        </div>

        <div className="ag-table-wrap">
          <table className="ag-table">
            <thead>
              <tr>
                <th>Room #</th>
                <th>Suite Name</th>
                <th>Category</th>
                <th>Floor</th>
                <th>Capacity</th>
                <th>Tariff / Night</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room.id}>
                  <td><strong>#{room.number}</strong></td>
                  <td>{room.name}</td>
                  <td>{room.type}</td>
                  <td>Floor {room.floor}</td>
                  <td>{room.maxOccupancy} Guests</td>
                  <td>₹{room.tariff.toLocaleString('en-IN')}</td>
                  <td>
                    <span className={`ag-status-badge status-${room.status.toLowerCase()}`}>
                      {room.status}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '0.45rem' }}>
                    <button className="btn-outline" style={{ padding: '0.35rem 0.8rem' }} onClick={() => openEditModal(room)}>
                      Edit
                    </button>
                    <button
                      className="btn-outline"
                      style={{ padding: '0.35rem 0.8rem', borderColor: '#b91c1c', color: '#b91c1c' }}
                      onClick={() => onDeleteRoom(room.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Searchable Reservation History Table (Task 18) */}
      <div className="admin-panel">
        <div className="admin-panel-header">
          <h3>Reservation History</h3>
          <input
            type="search"
            className="admin-search-input"
            placeholder="Search ID, guest, room, status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="ag-table-wrap">
          <table className="ag-table">
            <thead>
              <tr>
                <th>Folio ID</th>
                <th>Guest Name</th>
                <th>Room</th>
                <th>Check-In → Out</th>
                <th>Meal Plan</th>
                <th>Total (Pre-GST)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredReservations.map((res) => {
                const sub = (res.roomRate + res.mealRate) * res.nights + res.extras;
                return (
                  <tr key={res.id}>
                    <td><strong>{res.id}</strong></td>
                    <td>{res.guestName}</td>
                    <td>#{res.roomNumber} ({res.roomName})</td>
                    <td>{res.checkIn} → {res.checkOut}</td>
                    <td>{res.mealPlan}</td>
                    <td>₹{sub.toLocaleString('en-IN')}</td>
                    <td>
                      <span className="ag-status-badge status-available">{res.status}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Room Modal (Task 17) */}
      {modalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setModalOpen(false)}>
          <form
            className="admin-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
          >
            <h3 style={{ fontSize: '1.8rem', color: 'var(--forest)' }}>
              {editingRoom ? `Edit Room #${editingRoom.number}` : 'Add New Room'}
            </h3>

            <div className="admin-form-grid">
              <div className="ag-field">
                <label>Room Number</label>
                <input
                  type="text"
                  required
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })}
                />
              </div>
              <div className="ag-field">
                <label>Suite Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="ag-field">
                <label>Category</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="Villa">Villa</option>
                  <option value="Suite">Suite</option>
                  <option value="Deluxe">Deluxe</option>
                </select>
              </div>
              <div className="ag-field">
                <label>Floor</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                />
              </div>
              <div className="ag-field">
                <label>Max Capacity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.maxOccupancy}
                  onChange={(e) => setForm({ ...form, maxOccupancy: e.target.value })}
                />
              </div>
              <div className="ag-field">
                <label>Tariff / Night (₹)</label>
                <input
                  type="number"
                  min={500}
                  required
                  value={form.tariff}
                  onChange={(e) => setForm({ ...form, tariff: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" className="btn-outline" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {editingRoom ? 'Save Changes' : 'Create Room'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}