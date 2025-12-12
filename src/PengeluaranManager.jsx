// src/PengeluaranManager.jsx
import { useEffect, useMemo, useState } from "react";
import { database, auth } from "./firebase";
import { ref, push, onValue, remove, update } from "firebase/database";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function PengeluaranManager({ role }) {
  const [nama, setNama] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState("");

  const [data, setData] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [filterMonth, setFilterMonth] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const currentUserId = auth.currentUser?.uid || null;
  const isAdmin = role === "admin" || role === "bendahara";

  // ============================================================
  // LOAD DATA
  // ============================================================
  useEffect(() => {
    const dbRef = ref(database, "pengeluaran/");
    return onValue(dbRef, (snap) => {
      const val = snap.val() || {};

      const arr = Object.entries(val).map(([id, v]) => ({
        id,
        ...v,
        jumlah: Number(v.jumlah || 0),
        tanggal: v.tanggal || "",
      }));

      arr.sort((a, b) => b.createdAt - a.createdAt);
      setData(arr);
    });
  }, []);

  // ============================================================
  // SIMPAN / UPDATE
  // ============================================================
  const simpan = async () => {
    if (!nama || !jumlah || !tanggal)
      return alert("Lengkapi semua data!");

    const tanggalIso = new Date(tanggal).toISOString().split("T")[0];

    const payload = {
      nama,
      jumlah: Number(jumlah),
      tanggal: tanggalIso,
      createdAt: Date.now(),
      userId: currentUserId,
    };

    if (editingId) {
      await update(ref(database, "pengeluaran/" + editingId), payload);
      setEditingId(null);
    } else {
      await push(ref(database, "pengeluaran/"), payload);
    }

    setNama("");
    setJumlah("");
    setTanggal("");
  };

  // ============================================================
  // EDIT
  // ============================================================
  const startEdit = (row) => {
    setEditingId(row.id);
    setNama(row.nama);
    setJumlah(row.jumlah);
    setTanggal(row.tanggal);
  };

  // ============================================================
  // HAPUS
  // ============================================================
  const hapus = async (id, userId) => {
    if (!isAdmin && currentUserId !== userId)
      return alert("Tidak memiliki izin menghapus data ini!");

    if (!confirm("Yakin hapus data ini?")) return;

    await remove(ref(database, "pengeluaran/" + id));
  };

  // ============================================================
  // FILTERING
  // ============================================================
  const filtered = useMemo(() => {
    let arr = [...data];

    if (filterMonth) arr = arr.filter((r) => r.tanggal.startsWith(filterMonth));
    if (filterFrom) arr = arr.filter((r) => r.tanggal >= filterFrom);
    if (filterTo) arr = arr.filter((r) => r.tanggal <= filterTo);

    return arr;
  }, [data, filterMonth, filterFrom, filterTo]);

  const total = filtered.reduce((sum, r) => sum + r.jumlah, 0);

  // ============================================================
  // EXPORT EXCEL
  // ============================================================
  const exportExcel = () => {
    const wsData = [["Nama", "Jumlah", "Tanggal"]];

    filtered.forEach((r) =>
      wsData.push([r.nama, r.jumlah, r.tanggal])
    );

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, "Pengeluaran");

    const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    saveAs(new Blob([buf]), "pengeluaran.xlsx");
  };

  // ============================================================
  // EXPORT PDF
  // ============================================================
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Laporan Pengeluaran", 14, 16);

    const rows = filtered.map((r) => [
      r.nama,
      r.jumlah.toLocaleString(),
      r.tanggal,
    ]);

    autoTable(doc, {
      head: [["Nama", "Jumlah (Rp)", "Tanggal"]],
      body: rows,
      startY: 22,
    });

    doc.save("pengeluaran.pdf");
  };

  // ============================================================
  // GRAFIK
  // ============================================================
  const chartData = useMemo(() => {
    const map = {};

    data.forEach((r) => {
      const month = r.tanggal.substring(0, 7);
      map[month] = (map[month] || 0) + r.jumlah;
    });

    return Object.entries(map).map(([month, total]) => ({
      month,
      total,
    }));
  }, [data]);

  // ============================================================
  // UI / FORM RAPIH
  // ============================================================
  return (
    <div>
      <h2>Formulir Pengeluaran</h2>

      <div style={{ maxWidth: 600, marginBottom: 20 }}>

        {/* BARIS 1 — Nama + Jumlah */}
        <div style={{ display: "flex", gap: 20, marginBottom: 10 }}>
          <div style={{ flex: 1 }}>
            <label>Nama Pengeluaran:</label>
            <input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ width: 180 }}>
            <label>Jumlah (Rp):</label>
            <input
              type="number"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>
        </div>

        {/* BARIS 2 — Tanggal */}
        <div style={{ width: 200 }}>
          <label>Tanggal:</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            style={{ width: "100%" }}
          />
        </div>

        {/* BUTTON ACTION */}
        <button onClick={simpan} style={{ marginTop: 12 }}>
          {editingId ? "Simpan Perubahan" : "Simpan"}
        </button>

        {editingId && (
          <button
            onClick={() => {
              setEditingId(null);
              setNama("");
              setJumlah("");
              setTanggal("");
            }}
            style={{ marginLeft: 10 }}
          >
            Batal
          </button>
        )}
      </div>

      <hr />

      {/* FILTER */}
      <h3>Filter Pengeluaran</h3>
      <div style={{ display: "flex", gap: 10 }}>
        <input
          type="month"
          value={filterMonth}
          onChange={(e) => setFilterMonth(e.target.value)}
        />

        <input
          type="date"
          value={filterFrom}
          onChange={(e) => setFilterFrom(e.target.value)}
        />

        <input
          type="date"
          value={filterTo}
          onChange={(e) => setFilterTo(e.target.value)}
        />

        <button
          onClick={() => {
            setFilterMonth("");
            setFilterFrom("");
            setFilterTo("");
          }}
        >
          Mengatur ulang
        </button>
      </div>

      <h3>Total Pengeluaran: Rp {total.toLocaleString()}</h3>

      <button onClick={exportExcel}>Export Excel</button>
      <button onClick={exportPDF} style={{ marginLeft: 10 }}>
        Export PDF
      </button>

      {/* GRAPH */}
      <h3>Grafik Pengeluaran</h3>
      <div style={{ width: "100%", height: 250 }}>
        <ResponsiveContainer>
          <BarChart data={chartData}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="total" fill="#ff4747" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* TABEL */}
      <h3>Daftar Pengeluaran</h3>

      <table border={1} cellPadding={8} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Jumlah (Rp)</th>
            <th>Tanggal</th>
            <th>Aksi</th>
          </tr>
        </thead>

        <tbody>
          {filtered.map((r) => {
            const canModify =
              isAdmin || r.userId === currentUserId || !r.userId;

            return (
              <tr key={r.id}>
                <td>{r.nama}</td>
                <td>{r.jumlah.toLocaleString()}</td>
                <td>{r.tanggal}</td>

                <td>
                  {canModify ? (
                    <>
                      <button onClick={() => startEdit(r)}>Sunting</button>
                      <button
                        onClick={() => hapus(r.id, r.userId)}
                        style={{ color: "red", marginLeft: 6 }}
                      >
                        Hapus
                      </button>
                    </>
                  ) : (
                    <em>Akses terbatas</em>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
