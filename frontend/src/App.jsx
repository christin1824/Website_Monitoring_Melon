import React, { useCallback, useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Camera,
  Thermometer,
  Scissors,
  Leaf,
  RefreshCw,
  Sprout,
  ZoomIn,
  LayoutDashboard,
  Database,
  Menu,
  X,
} from "lucide-react";
import logo from "../image/logoweb.jpg";

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState("-");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const fetchDashboard = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("http://localhost:8000/api/dashboard", {
        cache: "no-store",
      });
      const json = await res.json();
      setData(json);
      setLastSync(new Date().toLocaleTimeString("id-ID"));
    } catch (err) {
      console.error("Gagal mengambil data API:", err);
    } finally {
      setLoading(false);
      setTimeout(() => setIsRefreshing(false), 400);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 3000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Memuat data Edge Controller & Sensor IoT...
      </div>
    );
  }

  const { latest_vision, latest_sensor, vision_history, sensor_history, pruning_indicator } = data;

  // Warna hijau pekat solid sesuai sampel (#007A2D) tanpa gradasi AI
  const pruningCardStyle = pruning_indicator.waktunya_pruning
    ? "bg-[#007A2D] ring-4 ring-emerald-300 text-white shadow-md"
    : "bg-[#007A2D] border border-[#006625] text-white shadow-sm";

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "riwayat", label: "Riwayat Data", icon: Database },
    { id: "detail", label: "Detail Jumlah Daun", icon: Leaf },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col lg:flex-row">
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={logo}
            alt="Logo Melon Hidroponik"
            className="h-9 w-9 object-contain"
          />
          <div>
            <p className="text-xs font-bold text-slate-900 leading-tight">Melon Hidroponik</p>
            <p className="text-[10px] text-slate-500">Melon fase vegetatif</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <aside
        className={`${
          mobileMenuOpen ? "flex" : "hidden"
        } lg:flex flex-col justify-between bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 lg:sticky lg:top-0 lg:h-screen transition-all duration-200 ${
          sidebarOpen ? "w-full lg:w-52 p-3.5" : "w-full lg:w-16 p-2.5 items-center"
        }`}
      >
        <div className={`space-y-5 ${!sidebarOpen ? "w-full flex flex-col items-center" : ""}`}>
          <div className={`flex items-center ${sidebarOpen ? "justify-between" : "justify-center"} gap-2`}>
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title={sidebarOpen ? "Klik untuk memperkecil sidebar" : "Klik untuk membuka sidebar"}
              className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none"
            >
              <div className="h-10 w-10 flex items-center justify-center shrink-0">
                <img src={logo} alt="Logo Melon Hidroponik" className="h-10 w-10 object-contain" />
              </div>
              {sidebarOpen && (
                <div className="overflow-hidden">
                  <h1 className="text-xs font-bold text-slate-900 leading-tight truncate">
                    Melon Hidroponik
                  </h1>
                  <p className="text-[10px] text-slate-500 truncate">Melon fase vegetatif</p>
                </div>
              )}
            </button>

          </div>

          <nav className="space-y-1 w-full" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveMenu(item.id);
                    setMobileMenuOpen(false);
                  }}
                  title={!sidebarOpen ? item.label : undefined}
                  className={`w-full flex items-center ${
                    sidebarOpen ? "gap-2.5 px-3 py-2" : "justify-center p-2.5"
                  } rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-emerald-50 text-[#007A2D] border border-emerald-200"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent"
                  }`}
                >
                  <Icon
                    size={15}
                    className={`shrink-0 ${isActive ? "text-[#007A2D]" : "text-slate-400"}`}
                  />
                  {sidebarOpen && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

      </aside>

      <main className="flex-1 p-5 lg:p-4 overflow-y-auto">
        {activeMenu === "dashboard" && (
          <div className="max-w-7xl mx-auto space-y-4 lg:space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Dashboard Monitoring</h2>
                <p className="text-xs text-slate-500">
                  Ringkasan data tanaman dan sensor IoT
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-emerald-50/70 border border-emerald-200/80 px-3 py-2 rounded-xl">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="font-semibold text-emerald-700">Live</span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500">{lastSync}</span>
                </div>

                <button
                  onClick={fetchDashboard}
                  disabled={isRefreshing}
                  className="flex items-center gap-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-70"
                >
                  <RefreshCw
                    size={14}
                    className={isRefreshing ? "animate-spin text-[#007A2D]" : ""}
                  />
                  {isRefreshing ? "Memperbarui..." : "Perbarui Data"}
                </button>
              </div>
            </div>

        {/* BARIS 1: KARTU EDGE CONTROLLER (TOTAL DAUN + FOTO UTUH) & KARTU SENSOR IoT (4 PARAMETER) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-3 items-stretch">
          {/* KARTU 1: EDGE CONTROLLER API (TOTAL DAUN + FOTO DI KOTAK YANG SAMA) */}
          <div className="bg-white p-4 lg:p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                <Camera size={14} />
                <span>Edge Controller (Citra Daun)</span>
              </div>
              <div className="flex items-baseline gap-2.5 pt-0.5">
                <span className="text-2xl font-bold text-slate-900">
                  {latest_vision.total_daun} Helai
                </span>
                <span className="text-[11px] font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                  +{latest_vision.daun_baru} daun baru
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Jadwal potret: <span className="font-medium text-slate-700">06:00, 09:00, 12:00, 15:00, 18:00</span> (tiap 3 jam)
              </p>
              <p className="text-[10px] text-slate-400">
                Pembaruan terakhir: {latest_vision.waktu}
              </p>
            </div>
            {latest_vision.image_url ? (
              <div
                onClick={() => setPreviewOpen(true)}
                title="Klik untuk memperbesar citra"
                className="group relative bg-slate-100 border border-slate-200 rounded-lg p-1 shrink-0 cursor-zoom-in overflow-hidden"
              >
                <img
                  src={latest_vision.image_url}
                  alt="Hasil Segmentasi Daun"
                  className="max-h-32 lg:max-h-24 w-auto object-contain rounded group-hover:scale-[1.03] transition"
                />
                <span className="absolute bottom-1.5 right-1.5 bg-black/65 text-white text-[9px] px-1.5 py-0.5 rounded flex items-center gap-1">
                  <ZoomIn size={10} /> Zoom
                </span>
              </div>
            ) : (
              <div className="h-12 w-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                <Leaf size={24} />
              </div>
            )}
          </div>

          {/* KARTU 2: SENSOR IoT API (pH, EC, SUHU, KELEMBAPAN UDARA) */}
          <div className="bg-white p-4 lg:p-2.5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                <Thermometer size={14} />
                <span>Sensor IoT (Nutrisi & Kondisi Lingkungan)</span>
              </div>
              <span className="text-xs text-slate-400">Update: {latest_sensor.waktu}</span>
            </div>

            <div className="grid grid-cols-4 gap-2.5 my-auto">
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500">pH Larutan</p>
                <p className="text-xl font-bold text-blue-600 mt-0.5">{latest_sensor.ph}</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500">EC (mS/cm)</p>
                <p className="text-xl font-bold text-amber-500 mt-0.5">{latest_sensor.ec}</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500">Suhu (°C)</p>
                <p className="text-xl font-bold text-cyan-600 mt-0.5">{latest_sensor.suhu}°</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500">Kelembapan</p>
                <p className="text-xl font-bold text-indigo-600 mt-0.5">{latest_sensor.kelembapan}%</p>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 mt-2">
              Sensor aktif: Probe pH, Probe EC, dan SHT31-D (Suhu & Kelembapan Udara)
            </p>
          </div>
        </section>

        {/* BARIS 2: 3 KURVA TERPISAH SEJAJAR (DAUN | NUTRISI pH & EC | LINGKUNGAN SUHU & RH) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-3 items-stretch">
          {/* KURVA 1: LAJU PERTUMBUHAN DAUN */}
          <div className="bg-white p-4 lg:p-2.5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="mb-2 lg:mb-1">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Sprout size={15} className="text-emerald-600 shrink-0" />
                <span>Laju Pertumbuhan Daun (Jumlah Daun)</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Jumlah helai daun terdeteksi YOLOv8
              </p>
            </div>

            <div className="h-52 lg:h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={vision_history} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="leafGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="waktu" tick={{ fontSize: 10 }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#16a34a" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px", paddingTop: "4px" }} />
                  <Area
                    type="monotone"
                    dataKey="total_daun"
                    name="Total Daun (Helai)"
                    stroke="#16a34a"
                    strokeWidth={2}
                    fill="url(#leafGradient)"
                    dot={{ r: 3, fill: "#16a34a" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* KURVA 2: FLUKTUASI NUTRISI LARUTAN (pH & EC) */}
          <div className="bg-white p-4 lg:p-2.5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="mb-2 lg:mb-1">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Thermometer size={15} className="text-blue-600 shrink-0" />
                <span>Fluktuasi Nutrisi Larutan (pH & EC)</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Kadar keasaman (pH) dan kepekatan nutrisi (mS/cm)
              </p>
            </div>

            <div className="h-52 lg:h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sensor_history} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="waktu" tick={{ fontSize: 10 }} />
                  <YAxis
                    domain={[0, 10]}
                    tick={{ fontSize: 10, fill: "#2563eb" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px", paddingTop: "4px" }} />
                  <Line
                    type="monotone"
                    dataKey="ph"
                    name="pH Larutan"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ec"
                    name="EC (mS/cm)"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* KURVA 3: FLUKTUASI SUHU & KELEMBAPAN UDARA (SHT31-D) */}
          <div className="bg-white p-4 lg:p-2.5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="mb-2 lg:mb-1">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Thermometer size={15} className="text-cyan-600 shrink-0" />
                <span>Suhu & Kelembapan Udara (SHT31-D)</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Pemantauan suhu (°C) dan kelembapan (%)
              </p>
            </div>

            <div className="h-52 lg:h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sensor_history} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="waktu" tick={{ fontSize: 10 }} />
                  <YAxis
                    domain={[15, 100]}
                    tick={{ fontSize: 10, fill: "#06b6d4" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "11px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px", paddingTop: "4px" }} />
                  <Line
                    type="monotone"
                    dataKey="suhu"
                    name="Suhu (°C)"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="kelembapan"
                    name="Kelembapan (%)"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* BARIS 3: INDIKATOR WAKTU PRUNING (HIJAU SOLID #007A2D) */}
        <section className="max-w-4xl mx-auto">
          <div
            className={`p-5 lg:p-2.5 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 lg:gap-3 transition-all ${pruningCardStyle}`}
          >
            {/* Kiri: Status & Penjelasan Rekomendasi */}
            <div className="space-y-2 lg:space-y-1.5 flex-1">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg shrink-0 bg-white/15 text-white">
                  <Scissors size={18} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 text-white">
                  {pruning_indicator.level}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold tracking-tight text-white">
                  {pruning_indicator.judul}
                </h3>
                <p className="text-xs mt-1 leading-relaxed text-white/90">
                  {pruning_indicator.pesan}
                </p>
              </div>
            </div>

            {/* Kanan: Parameter Acuan */}
            <div
              className="w-full md:w-68 shrink-0 pt-3 md:pt-0 md:pl-6 border-t md:border-t-0 md:border-l border-white/20 text-[11px] space-y-2 lg:space-y-1.5 text-white"
            >
              <div className="flex justify-between">
                <span className="text-white/80">Ambang Pruning:</span>
                <span className="font-semibold">≥ 45 Helai</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/80">Daun Dipertahankan:</span>
                <span className="font-semibold">Maks. 30 Helai</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/80">Rentang Ideal EC / pH:</span>
                <span className="font-semibold">1.5–2.4 / 5.5–6.5</span>
              </div>
            </div>
          </div>
        </section>
          </div>
        )}

        {activeMenu === "riwayat" && (
          <div className="max-w-6xl mx-auto space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Riwayat Data Monitoring</h2>
              <p className="text-xs text-slate-500">
                Data daun dari Edge Controller dan riwayat sensor IoT dari Supabase
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Log Pertumbuhan Daun</span>
                  <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    {vision_history.length} catatan
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Waktu</th>
                        <th className="py-2.5 px-4 font-semibold">Total Daun</th>
                        <th className="py-2.5 px-4 font-semibold">Daun Baru</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[...vision_history].reverse().map((row, idx) => (
                        <tr key={`${row.waktu}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-medium text-slate-700">{row.waktu}</td>
                          <td className="py-2.5 px-4 font-bold text-[#007A2D]">{row.total_daun} Helai</td>
                          <td className="py-2.5 px-4 text-slate-600">+{row.daun_baru}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Log Sensor IoT</span>
                  <span className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                    {sensor_history.length} catatan
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Waktu</th>
                        <th className="py-2.5 px-3 font-semibold">pH</th>
                        <th className="py-2.5 px-3 font-semibold">EC</th>
                        <th className="py-2.5 px-3 font-semibold">Suhu</th>
                        <th className="py-2.5 px-3 font-semibold">RH</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[...sensor_history].reverse().map((row, idx) => (
                        <tr key={`${row.waktu}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-medium text-slate-700">{row.waktu}</td>
                          <td className="py-2.5 px-3 font-semibold text-blue-600">{row.ph}</td>
                          <td className="py-2.5 px-3 font-semibold text-amber-500">{row.ec}</td>
                          <td className="py-2.5 px-3 font-semibold text-cyan-600">{row.suhu}°C</td>
                          <td className="py-2.5 px-3 font-semibold text-indigo-600">{row.kelembapan}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeMenu === "detail" && (() => {
          const totalDaun = latest_vision.total_daun || 0;
          const daunBaru = latest_vision.daun_baru || 0;
          const daunSebelumnya = Math.max(0, totalDaun - daunBaru);
          const sisaKapasitasOptimal = Math.max(0, 30 - totalDaun);
          const menujuAmbangPruning = Math.max(0, 45 - totalDaun);
          const estimasiPangkas = Math.max(0, totalDaun - 30);

          return (
            <div className="max-w-5xl mx-auto space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Detail Jumlah Daun & Segmentasi Citra
                </h2>
                <p className="text-xs text-slate-500">
                  Hasil perhitungan helai daun dari deteksi YOLOv8 dan analisis kondisi kanopi tanaman melon
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-800">
                      Citra Hasil Tracking Terbaru ({latest_vision.waktu})
                    </h3>
                    <span className="text-[11px] font-bold bg-[#007A2D] text-white px-2.5 py-0.5 rounded-full">
                      {totalDaun} Helai Daun
                    </span>
                  </div>

                  {latest_vision.image_url ? (
                    <div
                      onClick={() => setPreviewOpen(true)}
                      title="Klik untuk memperbesar"
                      className="bg-slate-100 rounded-lg p-2 flex justify-center cursor-zoom-in relative group"
                    >
                      <img
                        src={latest_vision.image_url}
                        alt="Detail Citra Daun"
                        className="max-h-96 w-auto object-contain rounded"
                      />
                      <span className="absolute bottom-3 right-3 bg-black/65 text-white text-[10px] px-2 py-0.5 rounded flex items-center gap-1">
                        <ZoomIn size={11} /> Perbesar
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Belum ada gambar tersedia.</p>
                  )}
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-800">
                      Detail Perhitungan Jumlah Daun
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Update: {latest_vision.waktu}
                    </span>
                  </div>

                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                        Total Daun Terdeteksi
                      </p>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl font-extrabold text-[#007A2D]">
                          {totalDaun}
                        </span>
                        <span className="text-xs font-semibold text-emerald-800">
                          Helai Daun
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-block text-xs font-bold bg-[#007A2D] text-white px-2.5 py-1 rounded-lg">
                        +{daunBaru} daun baru
                      </span>
                      <p className="text-[10px] text-emerald-700 mt-1">
                        dari sesi sebelumnya ({daunSebelumnya} helai)
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs pt-1">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">Jumlah Daun Sesi Sebelumnya</span>
                      <span className="font-semibold text-slate-800">{daunSebelumnya} Helai</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">Penambahan Daun Baru</span>
                      <span className="font-semibold text-[#007A2D]">+{daunBaru} Helai</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">Batas Daun Dipertahankan</span>
                      <span className="font-semibold text-slate-800">
                        Maks. 30 Helai {totalDaun <= 30
                          ? `(Sisa ${sisaKapasitasOptimal} helai)`
                          : `(Lebih ${estimasiPangkas} helai)`}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">Ambang Batas Pemangkasan</span>
                      <span className="font-semibold text-slate-800">
                        45 Helai {totalDaun < 45
                          ? `(Kurang ${menujuAmbangPruning} helai lagi)`
                          : "(Tercapai)"}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-slate-500">Status Pemangkasan Saat Ini</span>
                      <span className="font-bold text-[#007A2D]">
                        {pruning_indicator.judul}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </main>

      {/* MODAL ZOOM LAYAR PENUH */}
      {previewOpen && latest_vision.image_url && (
        <div
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative max-w-5xl w-full flex flex-col items-center">
            <img
              src={latest_vision.image_url}
              alt="Zoom Hasil Tracking Daun"
              className="max-h-[85vh] w-auto object-contain rounded-xl shadow-2xl border border-white/20"
            />
            <p className="text-white/80 text-xs mt-2.5">
              Klik di mana saja untuk menutup pratinjau • Total terdeteksi: {latest_vision.total_daun} helai daun
            </p>
          </div>
        </div>
      )}
    </div>
  );
}