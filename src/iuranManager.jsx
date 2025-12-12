// src/IuranManager.jsx
import { useEffect, useMemo, useState } from "react";
import { auth, database } from "./firebase";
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
  Tooltip
} from "recharts";

export default function IuranManager({ role }) {
  const isAdmin = role === "admin" || role === "bendahara";
  const currentUserId = auth.currentUser?.uid || null;

  // FORM STATES
  const [nama, setNama] = useState("");
  const [blok, setBlok] = useState("");
  const [nomorRumah, setNomorRumah] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState("");

  const [dataIuran, setDataIuran] = useState([]);
  const [editingId, setEditingId] = useState(null);

  // FILTER STATES
  const [filterMonth, setFilterMonth] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  // =====================================================
  // LOAD DATA
  // =====================================================
  useEffect(() => {
    const iuranRef = ref(database, "iuran/");
    return onValue(iuranRef, snapshot => {
      const val = snapshot.val() || {};
      const arr = Object.entries(val).map(([id, v]) => ({
        id,
        ...v,
        jumlah: Number(v.jumlah)
      }));

      arr.sort((a, b) => b.createdAt - a.createdAt);
      setDataIuran(arr);
    });
  }, []);

  // =====================================================
  // SIMPAN / UPDATE
  // =====================================================
  const simpanIuran = async () => {
    if (!nama || !blok || !nomorRumah || !jumlah || !tanggal) {
      alert("Isi semua data!");
      return;
    }

    const payload = {
      nama,
      blok,
      nomorRumah,
      jumlah: Number(jumlah),
      tanggal,
      createdAt: Date.now(),
      userId: currentUserId
    };

    if (editingId) {
      await update(ref(database, `iuran/${editingId}`), payload);
      setEditingId(null);
    } else {
      await push(ref(database, "iuran/"), payload);
    }

    setNama("");
    setBlok("");
    setNomorRumah("");
    setJumlah("");
    setTanggal("");
  };

  // =====================================================
  // EDIT DATA
  // =====================================================
  const startEdit = row => {
    setEditingId(row.id);
    setNama(row.nama);
    setBlok(row.blok);
    setNomorRumah(row.nomorRumah);
    setJumlah(row.jumlah);
    setTanggal(row.tanggal);
  };

  // =====================================================
  // HAPUS DATA
  // =====================================================
  const hapus = async id => {
    const row = dataIuran.find(r => r.id === id);

    const canModify =
      isAdmin && auth.currentUser && row?.userId === currentUserId;

    if (!canModify) {
      alert("Tidak memiliki izin menghapus.");
      return;
    }

    if (!confirm("Hapus data ini?")) return;

    await remove(ref(database, `iuran/${id}`));
  };

  // =====================================================
  // FILTER
  // =====================================================
  const filtered = useMemo(() => {
    let arr = [...dataIuran];

    if (filterMonth) arr = arr.filter(r => r.tanggal.startsWith(filterMonth));
    if (filterFrom) arr = arr.filter(r => r.tanggal >= filterFrom);
    if (filterTo) arr = arr.filter(r => r.tanggal <= filterTo);

    return arr;
  }, [dataIuran, filterMonth, filterFrom, filterTo]);

  const total = filtered.reduce((sum, r) => sum + r.jumlah, 0);

  // =====================================================
  // EXPORT EXCEL
  // =====================================================
  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Iuran");
    XLSX.writeFile(wb, "iuran.xlsx");
  };

  // =====================================================
  // EXPORT PDF (judul diperbaiki)
  // =====================================================
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Laporan Iuran", 14, 16);

    autoTable(doc, {
      startY: 28, // *** FIX AGAR TIDAK MENUTUP JUDUL ***
      head: [["Nama", "Blok", "No Rumah", "Jumlah (Rp)", "Tanggal"]],
      body: filtered.map(r => [
        r.nama,
        r.blok,
        r.nomorRumah,
        r.jumlah.toLocaleString(),
        r.tanggal
      ])
    });

    doc.save("iuran.pdf");
  };

  // =====================================================
  // CHART DATA
  // =====================================================
  const chartData = useMemo(() => {
    const map = {};
    dataIuran.forEach(r => {
      const m = r.tanggal.substring(0, 7);
      map[m] = (map[m] || 0) + r.jumlah;
    });

    return Object.entries(map).map(([m, sum]) => ({ month: m, sum }));
  }, [dataIuran]);

  // =====================================================
  // UI
  // =====================================================
  return (
    <div>
      <h2>Formulir Input Iuran</h2>

      {/* FORM GRID */}
      <div
        style={{
          maxWidth: 650,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 15,
          marginBottom: 20
        }}
      >
        <div>
          <label>Nama:</label>
          <input value={nama} onChange={e => setNama(e.target.value)} />
        </div>

        <div>
          <label>Blok:</label>
          <input value={blok} onChange={e => setBlok(e.target.value)} />
        </div>

        <div>
          <label>No Rumah:</label>
          <input
            type="text"
            value={nomorRumah}
            onChange={e => setNomorRumah(e.target.value)}
          />
        </div>

        <div>
          <label>Jumlah Iuran:</label>
          <input
            type="number"
            value={jumlah}
            onChange={e => setJumlah(e.target.value)}
          />
        </div>

        <div>
          <label>Tanggal:</label>
          <input
            type="date"
            value={tanggal}
            onChange={e => setTanggal(e.target.value)}
          />
        </div>
      </div>

      {/* BUTTON */}
      <button onClick={simpanIuran} style={{ marginRight: 10 }}>
        {editingId ? "Simpan Perubahan" : "Simpan"}
      </button>

      {editingId && (
        <button onClick={() => setEditingId(null)}>Batal</button>
      )}

      <hr />

      {/* FILTER */}
      <h3>Filter</h3>
      <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} />
      <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} />
      <input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)} />
      <button onClick={() => { setFilterMonth(""); setFilterFrom(""); setFilterTo(""); }}>
        Reset
      </button>

      <h3>Total: Rp {total.toLocaleString()}</h3>
      <button onClick={exportExcel}>Excel</button>
      <button onClick={exportPDF}>PDF</button>

      {/* CHART */}
      <h3>Grafik Pemasukan</h3>
      <div style={{ width: "100%", height: 250 }}>
        <ResponsiveContainer>
          <BarChart data={chartData}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="sum" fill="#007bff" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* TABLE */}
      <h3>Daftar Iuran</h3>
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Blok</th>
            <th>No Rumah</th>
            <th>Jumlah</th>
            <th>Tanggal</th>
            <th>Aksi</th>
          </tr>
        </thead>

        <tbody>
          {filtered.map(r => {
            const canModify =
              isAdmin && auth.currentUser && r.userId === currentUserId;

            return (
              <tr key={r.id}>
                <td>{r.nama}</td>
                <td>{r.blok}</td>
                <td>{r.nomorRumah}</td>
                <td>{r.jumlah.toLocaleString()}</td>
                <td>{r.tanggal}</td>
                <td>
                  {canModify ? (
                    <>
                      <button onClick={() => startEdit(r)}>Edit</button>
                      <button
                        style={{ color: "red", marginLeft: 5 }}
                        onClick={() => hapus(r.id)}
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
