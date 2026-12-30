import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchAnalyticsData } from '../../services/api';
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

const RANGE_PRESETS = [
  { id: '7d', label: '7D', days: 7 },
  { id: '14d', label: '14D', days: 14 },
  { id: '30d', label: '30D', days: 30 },
  { id: '180d', label: '6M', days: 180 },
];

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatMonthLabel(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  if (!year || !month) return yearMonth;
  return MONTH_FORMATTER.format(new Date(Date.UTC(year, month - 1, 1)));
}

function formatINR(value) {
  return `₹${Math.round(Number(value || 0)).toLocaleString('en-IN')}`;
}

function formatCompactINR(value) {
  const num = Number(value || 0);
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${Math.round(num)}`;
}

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
  const [activePreset, setActivePreset] = useState('30d');
  const [dateRange, setDateRange] = useState({
    startDate: addDaysIso(today, -29),
    endDate: today,
  });
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');
  const [hoveredOccDay, setHoveredOccDay] = useState(null);
  const [hoveredRevparDot, setHoveredRevparDot] = useState(null);

  const loadAnalytics = useCallback((range) => {
    setAnalyticsLoading(true);
    setAnalyticsError('');
    return fetchAnalyticsData(range)
      .then((data) => {
        setAnalytics(data);
      })
      .catch((err) => {
        setAnalyticsError(err.message || 'Could not load analytics.');
      })
      .finally(() => {
        setAnalyticsLoading(false);
      });
  }, []);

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

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setDateRange({
      startDate: addDaysIso(today, -(preset.days - 1)),
      endDate: today,
    });
  };

  const summary = analytics?.summary || {};
  const dailySeries = useMemo(
    () => analytics?.daily_occupancy_revpar || [],
    [analytics]
  );
  const categoryRevenue = useMemo(
    () => analytics?.category_revenue || [],
    [analytics]
  );

  // Aggregate daily series into Monthly Revenue buckets for the Monthly Revenue Chart
  const monthlySeries = useMemo(() => {
    const buckets = new Map();
    for (const day of dailySeries) {
      const ym = String(day.date || '').slice(0, 7);
      if (!ym) continue;
      if (!buckets.has(ym)) {
        buckets.set(ym, {
          key: ym,
          label: formatMonthLabel(ym),
          days: 0,
          roomRevenue: 0,
          occupiedRoomNights: 0,
          availableRoomNights: 0,
          revparSum: 0,
        });
      }
      const b = buckets.get(ym);
      b.days += 1;
      b.roomRevenue += Number(day.room_revenue || 0);
      b.occupiedRoomNights += Number(day.occupied_rooms || 0);
      b.availableRoomNights += Number(day.total_rooms || 0);
      b.revparSum += Number(day.revpar || 0);
    }
    return Array.from(buckets.values()).map((b) => ({
      ...b,
      avgOccupancy:
        b.availableRoomNights > 0
          ? Math.round((b.occupiedRoomNights * 1000) / b.availableRoomNights) / 10
          : 0,
      avgRevpar: b.days > 0 ? Math.round(b.revparSum / b.days) : 0,
    }));
  }, [dailySeries]);

  const totalRooms = summary.total_rooms ?? rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
  const occupancyPct =
    summary.occupancy_percentage ??
    (totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0);
  const monthlyRevenue = summary.total_revenue ?? 0;
  const revPar = summary.revpar ?? 0;
  const adr = summary.adr ?? 0;

  const maxMonthlyRevenue = Math.max(1, ...monthlySeries.map((m) => m.roomRevenue));
  const maxCategoryRevenue = Math.max(
    1,
    ...categoryRevenue.map((c) => Number(c.total_revenue ?? c.room_revenue ?? 0))
  );
  const maxDailyRevpar = Math.max(1, ...dailySeries.map((d) => Number(d.revpar || 0)));
  const maxDailyOcc = Math.max(
    20,
    Math.ceil(Math.max(0, ...dailySeries.map((d) => Number(d.occupancy_percentage || 0))) / 10) * 10
  );
  const totalCategoryRevenueSum = categoryRevenue.reduce(
    (sum, c) => sum + Number(c.total_revenue ?? c.room_revenue ?? 0),
    0
  );

  // Peak & average stats for chart headers
  const peakDay = useMemo(() => {
    if (dailySeries.length === 0) return null;
    return dailySeries.reduce(
      (best, cur) =>
        Number(cur.occupancy_percentage || 0) > Number(best.occupancy_percentage || 0)
          ? cur
          : best,
      dailySeries[0]
    );
  }, [dailySeries]);

  const peakRevparDay = useMemo(() => {
    if (dailySeries.length === 0) return null;
    return dailySeries.reduce(
      (best, cur) =>
        Number(cur.revpar || 0) > Number(best.revpar || 0) ? cur : best,
      dailySeries[0]
    );
  }, [dailySeries]);

  // Smooth cubic-bezier SVG chart geometry for RevPAR trend
  const revparChart = useMemo(() => {
    if (dailySeries.length === 0) {
      return { width: 580, height: 175, linePath: '', areaPath: '', dots: [], yTicks: [], padLeft: 48, padRight: 16, baseY: 145 };
    }
    const width = 580;
    const height = 175;
    const padLeft = 48;
    const padRight = 16;
    const padTop = 18;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const baseY = padTop + plotH;
    const stepX = dailySeries.length > 1 ? plotW / (dailySeries.length - 1) : 0;

    const yMax = Math.max(100, Math.ceil(maxDailyRevpar / 100) * 100);
    const yTicks = [0, 0.5, 1].map((ratio) => ({
      value: Math.round(yMax * ratio),
      y: baseY - ratio * plotH,
    }));

    const coords = dailySeries.map((d, idx) => {
      const value = Number(d.revpar || 0);
      const x = dailySeries.length > 1 ? padLeft + idx * stepX : padLeft + plotW / 2;
      const y = baseY - (value / yMax) * plotH;
      return {
        x,
        y,
        value,
        date: d.date,
        adr: Number(d.adr || 0),
        revenue: Number(d.room_revenue || 0),
        occupancy: Number(d.occupancy_percentage || 0),
      };
    });

    let linePath = '';
    if (coords.length > 0) {
      linePath = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
      for (let i = 1; i < coords.length; i += 1) {
        const prev = coords[i - 1];
        const curr = coords[i];
        const cpX = ((prev.x + curr.x) / 2).toFixed(1);
        linePath += ` C ${cpX},${prev.y.toFixed(1)} ${cpX},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`;
      }
    }

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)},${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)},${baseY.toFixed(1)} Z`
        : '';

    return { width, height, padLeft, padRight, baseY, linePath, areaPath, dots: coords, yTicks };
  }, [dailySeries, maxDailyRevpar]);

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
      <div className="admin-panel analytics-panel">
        <div className="admin-panel-header analytics-header">
          <div>
            <h3 className="analytics-title">Occupancy &amp; Revenue Analytics</h3>
            <span className="analytics-subtitle">
              Period: {dateRange.startDate} → {dateRange.endDate}
              {analytics?.period?.days ? ` (${analytics.period.days} days)` : ''}
              {analyticsLoading ? ' • Refreshing…' : ''}
            </span>
          </div>

          <div className="analytics-controls">
            <div className="analytics-presets" role="group" aria-label="Quick date range">
              {RANGE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-btn ${activePreset === preset.id ? 'is-active' : ''}`}
                  onClick={() => applyPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="analytics-date-inputs">
              <input
                type="date"
                aria-label="Analytics start date"
                value={dateRange.startDate}
                max={dateRange.endDate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setDateRange({ ...dateRange, startDate: e.target.value });
                }}
              />
              <span>to</span>
              <input
                type="date"
                aria-label="Analytics end date"
                value={dateRange.endDate}
                min={dateRange.startDate}
                onChange={(e) => {
                  setActivePreset('custom');
                  setDateRange({ ...dateRange, endDate: e.target.value });
                }}
              />
              <button
                type="button"
                className="btn-outline analytics-refresh-btn"
                disabled={analyticsLoading}
                onClick={() => loadAnalytics(dateRange)}
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {analyticsError && (
          <div className="analytics-error" role="alert">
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
            <div className="kpi-label">RevPAR</div>
            <div className="kpi-value">{formatINR(revPar)}</div>
            <div className="kpi-sub">Revenue per available room</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Period Revenue</div>
            <div className="kpi-value">{formatINR(monthlyRevenue)}</div>
            <div className="kpi-sub">
              Room {formatINR(summary.total_room_revenue ?? 0)} • Extras {formatINR(summary.total_extras_revenue ?? 0)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">ADR</div>
            <div className="kpi-value">{formatINR(adr)}</div>
            <div className="kpi-sub">Average daily rate</div>
          </div>
        </div>

        <div className="analytics-charts-grid">
          {/* 1. Daily Occupancy % Chart */}
          <div className="chart-card">
            <div className="chart-card-head">
              <div>
                <h4>Daily Occupancy %</h4>
                <p>
                  {hoveredOccDay
                    ? `${hoveredOccDay.date} — ${hoveredOccDay.occupancy_percentage}% (${hoveredOccDay.occupied_rooms}/${hoveredOccDay.total_rooms} rooms)`
                    : peakDay
                    ? `Peak: ${peakDay.date} (${peakDay.occupancy_percentage}%) • Avg: ${occupancyPct}%`
                    : 'Percentage of operational rooms occupied each day'}
                </p>
              </div>
              <div className="chart-legend">
                <span className="legend-dot is-high" /> Active
                <span className="legend-dot is-peak" /> Peak Day
              </div>
            </div>
            {dailySeries.length === 0 ? (
              <p className="chart-empty">No daily occupancy data for this range.</p>
            ) : (
              <div className="occ-chart-shell">
                <div className="occ-yaxis">
                  <span>{maxDailyOcc}%</span>
                  <span>{Math.round(maxDailyOcc / 2)}%</span>
                  <span>0%</span>
                </div>
                <div className="occ-plot-area">
                  <div className="occ-gridline" style={{ bottom: '100%' }} />
                  <div className="occ-gridline" style={{ bottom: '50%' }} />
                  <div className="occ-gridline is-base" style={{ bottom: '0%' }} />
                  <div
                    className="occ-bars-wrap"
                    onMouseLeave={() => setHoveredOccDay(null)}
                  >
                    {dailySeries.map((day) => {
                      const occ = Math.min(100, Math.max(0, Number(day.occupancy_percentage || 0)));
                      const scaledHeight = occ > 0 ? Math.max(8, (occ / maxDailyOcc) * 100) : 0;
                      const isPeak = peakDay && day.date === peakDay.date && occ > 0;
                      const isHovered = hoveredOccDay && hoveredOccDay.date === day.date;
                      return (
                        <div
                          key={day.date}
                          className={`occ-bar-col ${isHovered ? 'is-hovered' : ''}`}
                          onMouseEnter={() => setHoveredOccDay(day)}
                          title={`${day.date}: ${occ}% (${day.occupied_rooms}/${day.total_rooms} rooms) • RevPAR ${formatINR(day.revpar)}`}
                        >
                          <div className="occ-bar-track">
                            <div
                              className={`occ-bar-fill ${isPeak ? 'is-peak' : occ > 0 ? 'is-active' : 'is-zero'}`}
                              style={{ height: `${scaledHeight}%` }}
                            />
                          </div>
                          <span className="occ-bar-label">
                            {dailySeries.length <= 16
                              ? day.date.slice(8)
                              : dailySeries.length <= 31 && (Number(day.date.slice(8)) % 3 === 0 || day.date === peakDay?.date)
                              ? day.date.slice(8)
                              : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Daily RevPAR Trend Chart (Smooth SVG Area/Line) */}
          <div className="chart-card">
            <div className="chart-card-head">
              <div>
                <h4>Daily RevPAR Trend</h4>
                <p>
                  {hoveredRevparDot
                    ? `${hoveredRevparDot.date} — RevPAR ${formatINR(hoveredRevparDot.value)} • ADR ${formatINR(hoveredRevparDot.adr)}`
                    : `Peak: ${formatINR(maxDailyRevpar)}${peakRevparDay ? ` (${peakRevparDay.date})` : ''} • Avg: ${formatINR(revPar)}`}
                </p>
              </div>
              <span className="chart-pill-stat">{formatINR(revPar)} avg</span>
            </div>
            {dailySeries.length === 0 ? (
              <p className="chart-empty">No RevPAR data for this range.</p>
            ) : (
              <div className="svg-chart-wrap" onMouseLeave={() => setHoveredRevparDot(null)}>
                <svg
                  viewBox={`0 0 ${revparChart.width} ${revparChart.height}`}
                  className="revpar-svg"
                  role="img"
                  aria-label="Daily RevPAR trend chart"
                >
                  <defs>
                    <linearGradient id="revparAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#132a24" stopOpacity="0.26" />
                      <stop offset="100%" stopColor="#c5a46d" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="revparLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#1d4036" />
                      <stop offset="100%" stopColor="#b08b49" />
                    </linearGradient>
                  </defs>

                  {revparChart.yTicks.map((tick) => (
                    <g key={tick.value}>
                      <line
                        x1={revparChart.padLeft}
                        x2={revparChart.width - revparChart.padRight}
                        y1={tick.y}
                        y2={tick.y}
                        className="revpar-gridline"
                      />
                      <text
                        x={revparChart.padLeft - 8}
                        y={tick.y + 4}
                        textAnchor="end"
                        className="revpar-tick-label"
                      >
                        {formatCompactINR(tick.value)}
                      </text>
                    </g>
                  ))}

                  {revparChart.areaPath && (
                    <path d={revparChart.areaPath} fill="url(#revparAreaGrad)" />
                  )}
                  {revparChart.linePath && (
                    <path d={revparChart.linePath} className="revpar-line" stroke="url(#revparLineGrad)" />
                  )}
                  {revparChart.dots.map((dot) => {
                    const isPeak = peakRevparDay && dot.date === peakRevparDay.date && dot.value > 0;
                    const isHovered = hoveredRevparDot && hoveredRevparDot.date === dot.date;
                    return (
                      <circle
                        key={dot.date}
                        cx={dot.x}
                        cy={dot.y}
                        r={isHovered ? 6 : isPeak ? 5 : dot.value > 0 ? 3.2 : 2}
                        className={`revpar-dot ${isPeak ? 'is-peak' : ''} ${isHovered ? 'is-hovered' : ''}`}
                        onMouseEnter={() => setHoveredRevparDot(dot)}
                      >
                        <title>
                          {`${dot.date} • RevPAR ${formatINR(dot.value)} • ADR ${formatINR(dot.adr)} • Room Rev ${formatINR(dot.revenue)}`}
                        </title>
                      </circle>
                    );
                  })}
                </svg>
                <div className="svg-axis-labels">
                  <span>{dateRange.startDate}</span>
                  {dailySeries.length > 2 && (
                    <span>{dailySeries[Math.floor(dailySeries.length / 2)].date}</span>
                  )}
                  <span>{dateRange.endDate}</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Monthly Revenue Chart */}
          <div className="chart-card">
            <div className="chart-card-head">
              <div>
                <h4>Monthly Revenue</h4>
                <p>Room revenue aggregated by month for the selected period</p>
              </div>
              {monthlySeries.length === 1 && (
                <span className="chart-pill-stat">Tip: try 6M view</span>
              )}
            </div>
            {monthlySeries.length === 0 ? (
              <p className="chart-empty">No monthly revenue data available.</p>
            ) : monthlySeries.length === 1 ? (
              <div className="monthly-spotlight">
                <div className="monthly-spotlight-bar-col">
                  <span className="monthly-bar-amount">{formatCompactINR(monthlySeries[0].roomRevenue)}</span>
                  <div className="monthly-bar-track is-spotlight">
                    <div className="monthly-bar-fill" style={{ height: '86%' }} />
                  </div>
                  <span className="monthly-bar-label">{monthlySeries[0].label}</span>
                </div>
                <div className="monthly-spotlight-stats">
                  <div className="spotlight-stat">
                    <span>Room Revenue</span>
                    <strong>{formatINR(monthlySeries[0].roomRevenue)}</strong>
                  </div>
                  <div className="spotlight-stat">
                    <span>Extras Revenue</span>
                    <strong>{formatINR(summary.total_extras_revenue ?? 0)}</strong>
                  </div>
                  <div className="spotlight-stat">
                    <span>Avg Occupancy</span>
                    <strong>{monthlySeries[0].avgOccupancy}%</strong>
                  </div>
                  <div className="spotlight-stat">
                    <span>Avg RevPAR</span>
                    <strong>{formatINR(monthlySeries[0].avgRevpar)}</strong>
                  </div>
                  <div className="spotlight-stat">
                    <span>Room-Nights Sold</span>
                    <strong>{summary.occupied_room_nights ?? monthlySeries[0].occupiedRoomNights}</strong>
                  </div>
                  <div className="spotlight-stat">
                    <span>ADR</span>
                    <strong>{formatINR(adr)}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="monthly-bars">
                {monthlySeries.map((month) => {
                  const pct = Math.max(month.roomRevenue > 0 ? 8 : 2, Math.round((month.roomRevenue / maxMonthlyRevenue) * 100));
                  return (
                    <div
                      key={month.key}
                      className="monthly-bar-col"
                      title={`${month.label}: ${formatINR(month.roomRevenue)} • Avg Occ ${month.avgOccupancy}% • Avg RevPAR ${formatINR(month.avgRevpar)}`}
                    >
                      <span className="monthly-bar-amount">{formatCompactINR(month.roomRevenue)}</span>
                      <div className="monthly-bar-track">
                        <div className="monthly-bar-fill" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="monthly-bar-label">{month.label}</span>
                      <span className="monthly-bar-meta">{month.avgOccupancy}% occ</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. Revenue by Room Category Chart */}
          <div className="chart-card">
            <div className="chart-card-head">
              <div>
                <h4>Revenue by Room Category</h4>
                <p>Combined room + extras revenue with share &amp; RevPAR</p>
              </div>
              <div className="chart-legend">
                <span className="legend-dot is-high" /> Room
                <span className="legend-dot is-peak" /> Extras
              </div>
            </div>
            {categoryRevenue.length === 0 ? (
              <p className="chart-empty">No category revenue recorded.</p>
            ) : (
              <div className="category-bars">
                {categoryRevenue.map((cat) => {
                  const key = cat.category_code || cat.room_type_code || cat.category_name;
                  const name = cat.category_name || cat.room_type_name || 'Unknown';
                  const totalVal = Number(cat.total_revenue ?? cat.room_revenue ?? 0);
                  const roomVal = Number(cat.room_revenue ?? 0);
                  const extrasVal = Number(cat.extras_revenue ?? 0);
                  const totalPct = Math.max(totalVal > 0 ? 4 : 0, Math.round((totalVal / maxCategoryRevenue) * 100));
                  const roomShare = totalVal > 0 ? Math.round((roomVal / totalVal) * 100) : 100;
                  const revShare =
                    totalCategoryRevenueSum > 0
                      ? Math.round((totalVal / totalCategoryRevenueSum) * 100)
                      : 0;

                  return (
                    <div key={key} className="category-bar-item">
                      <div className="category-bar-meta">
                        <strong>
                          {name}
                          <span className="category-share-badge">{revShare}%</span>
                        </strong>
                        <span className="category-total-amt">{formatINR(totalVal)}</span>
                      </div>
                      <div className="category-bar-track">
                        <div className="category-bar-fill-wrap" style={{ width: `${totalPct}%` }}>
                          <div
                            className="category-bar-room"
                            style={{ width: `${roomShare}%` }}
                            title={`Room revenue: ${formatINR(roomVal)}`}
                          />
                          {extrasVal > 0 && (
                            <div
                              className="category-bar-extras"
                              style={{ width: `${100 - roomShare}%` }}
                              title={`Extras revenue: ${formatINR(extrasVal)}`}
                            />
                          )}
                        </div>
                      </div>
                      <div className="category-bar-sub">
                        {cat.room_nights_sold ?? 0} nights • {cat.occupancy_percentage ?? 0}% occ • RevPAR {formatINR(cat.revpar ?? 0)}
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