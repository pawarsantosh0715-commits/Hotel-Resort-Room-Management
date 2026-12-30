import React, { useEffect, useState } from 'react';
import { fetchAnalyticsData } from '../../Services/api';
import { addDaysIso, getTodayIso } from '../../utils/dates';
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

export default function AdminManagerPage({
  rooms,
  reservations,
  onSaveRoom,
  onDeleteRoom,
  onToggleHousekeeping,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState(EMPTY_ROOM);
  const [hkBusyId, setHkBusyId] = useState('');

  // Day 18: Occupancy & Revenue Analytics state
  const today = getTodayIso();
  const [dateRange, setDateRange] = useState({
    startDate: addDaysIso(today, -29),
    endDate: today,
  });
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  useEffect(() => {
    let active = true;
    setAnalyticsLoading(true);
    setAnalyticsError('');
    fetchAnalyticsData(dateRange)
      .then((data) => {
        if (active) setAnalytics(data);
      })
      .catch((err) => {
        if (active) setAnalyticsError(err.message || 'Could not load analytics.');
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateRange]);

  const summary = analytics?.summary || {};
  const dailySeries = analytics?.daily_occupancy_revpar || [];
  const categoryRevenue = analytics?.category_revenue || [];

  const totalRooms = summary.total_rooms ?? rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
  const occupancyPct =
    summary.occupancy_percentage ??
    (totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0);
  const monthlyRevenue = summary.total_revenue ?? 0;
  const revPar = summary.revpar ?? 0;
  const adr = summary.adr ?? 0;

  const maxDailyRevenue = Math.max(1, ...dailySeries.map((d) => Number(d.room_revenue || 0)));
  const maxCategoryRevenue = Math.max(
    1,
    ...categoryRevenue.map((c) => Number(c.total_revenue || c.room_revenue || 0))
  );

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
        <h2>Occupancy, Revenue &amp; Room Master</h2>
      </div>

      {/* Day 18: Occupancy & Revenue Analytics Dashboard */}
      <div className="admin-panel" style={{ marginBottom: '1.5rem' }}>
        <div className="admin-panel-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>Occupancy &amp; Revenue Analytics</h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Period: {dateRange.startDate} → {dateRange.endDate}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="date"
              value={dateRange.startDate}
              max={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              style={{ padding: '0.4rem 0.6rem', borderRadius: '8px', border: '1px solid rgba(20,40,32,0.18)' }}
            />
            <span>to</span>
            <input
              type="date"
              value={dateRange.endDate}
              min={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              style={{ padding: '0.4rem 0.6rem', borderRadius: '8px', border: '1px solid rgba(20,40,32,0.18)' }}
            />
          </div>
        </div>

        {analyticsError && (
          <div style={{ padding: '0.75rem 1rem', marginBottom: '1rem', borderRadius: '8px', background: '#fee2e2', color: '#991b1b', fontWeight: 600 }}>
            {analyticsError}
          </div>
        )}

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Occupancy Rate</div>
            <div className="kpi-value">{occupancyPct}%</div>
            <div className="kpi-sub">
              {summary.occupied_room_nights ?? occupiedRooms} / {summary.available_room_nights ?? totalRooms} room-nights
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Period Revenue</div>
            <div className="kpi-value">₹{Number(monthlyRevenue).toLocaleString('en-IN')}</div>
            <div className="kpi-sub">
              Room ₹{Number(summary.total_room_revenue ?? 0).toLocaleString('en-IN')} • Extras ₹{Number(summary.total_extras_revenue ?? 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">RevPAR</div>
            <div className="kpi-value">₹{Number(revPar).toLocaleString('en-IN')}</div>
            <div className="kpi-sub">Revenue per available room</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">ADR</div>
            <div className="kpi-value">₹{Number(adr).toLocaleString('en-IN')}</div>
            <div className="kpi-sub">Average daily rate</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginTop: '1.25rem' }}>
          {/* Daily Revenue & Occupancy Chart */}
          <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1rem', border: '1px solid rgba(20,40,32,0.08)' }}>
            <div style={{ fontWeight: 700, color: 'var(--forest)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
              Daily Revenue &amp; Occupancy Trend {analyticsLoading ? '(Loading...)' : ''}
            </div>
            {dailySeries.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No daily data for this range.</p>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '160px', paddingTop: '1rem', overflowX: 'auto' }}>
                {dailySeries.map((day) => {
                  const rev = Number(day.room_revenue || 0);
                  const heightPct = Math.max(4, Math.round((rev / maxDailyRevenue) * 100));
                  const occ = Number(day.occupancy_percentage || 0);
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ₹${rev.toLocaleString('en-IN')} • ${occ}% occupancy`}
                      style={{ flex: '1 0 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}
                    >
                      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                        {occ > 0 ? `${Math.round(occ)}%` : ''}
                      </div>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: '22px',
                          height: `${heightPct}%`,
                          background: rev > 0 ? 'var(--forest)' : 'rgba(20,40,32,0.14)',
                          borderRadius: '4px 4px 0 0',
                          transition: 'height 0.25s ease',
                        }}
                      />
                      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {day.date.slice(8)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category-Wise Revenue Chart */}
          <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1rem', border: '1px solid rgba(20,40,32,0.08)' }}>
            <div style={{ fontWeight: 700, color: 'var(--forest)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
              Revenue by Room Category
            </div>
            {categoryRevenue.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No category revenue recorded.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {categoryRevenue.map((cat) => {
                  const val = Number(cat.total_revenue || cat.room_revenue || 0);
                  const pct = Math.max(4, Math.round((val / maxCategoryRevenue) * 100));
                  return (
                    <div key={cat.room_type_code || cat.room_type_name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                        <strong>{cat.room_type_name}</strong>
                        <span>₹{val.toLocaleString('en-IN')}</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: 'rgba(20,40,32,0.1)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--gold-dark)', borderRadius: '999px' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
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
                <th>Housekeeping</th>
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
                  <td>
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={hkBusyId === room.id || room.status === 'Occupied'}
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                      onClick={async () => {
                        if (!onToggleHousekeeping) return;
                        setHkBusyId(room.id);
                        try {
                          await onToggleHousekeeping(room);
                        } finally {
                          setHkBusyId('');
                        }
                      }}
                    >
                      {room.status === 'Cleaning' ? '✓ Mark Clean' : '🧹 Set Cleaning'}
                    </button>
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

      {/* Searchable Reservation History Table */}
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