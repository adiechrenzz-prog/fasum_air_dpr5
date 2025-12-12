// src/NeracaSaldo.jsx
import { useEffect, useMemo, useState } from "react";
import { database } from "./firebase";
import { ref, onValue } from "firebase/database";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

function toNumber(v) {
  if (v == null) return 0;
  const s = String(v).replace(/[^0-9-]/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export default function NeracaSaldo({ userRole }) {
  const [iuranData, setIuranData] = useState([]);
  const [pengeluaranData, setPengeluaranData] = useState([]);

  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  // load pemasukan
  useEffect(() => {
    const r = ref(database, "iuran/");
    const unsub = onValue(r, (snap) => {
      const val = snap.val() || {};

      const arr = Object.entries(val).map(([id, v]) => ({
        id,
        nama: v.nama || "",
        blok: v.blok || "",
        noRumah: v.noRumah || "",
        jumlah: toNumber(v.jumlah),
        tanggal: v.tanggal || "",
        createdAt: v.createdAt || 0,
      }));

      arr.sort((a, b) => b.createdAt - a.createdAt);
      setIuranData(arr);
    });
    return () => unsub();
  }, []);

  // load pengeluaran
  useEffect(() => {
    const r = ref(database, "pengeluaran/");
    const unsub = onValue(r, (snap) => {
      const val = snap.val() || {};

      const arr = Object.entries(val).map(([id, v]) => ({
        id,
        nama: v.nama || "",
        jumlah: toNumber(v.jumlah),
        tanggal: v.tanggal || "",
        createdAt: v.createdAt || 0,
      }));

      arr.sort((a, b) => b.createdAt - a.createdAt);
      setPengeluaranData(arr);
    });
    return () => unsub();
  }, []);

  const monthOf = (d) => (d ? d.substring(0, 7) : "");
  const yearOf = (d) => (d ? d.substring(0, 4) : "");

  // filtering
  const filteredIuran = useMemo(() => {
    let arr = [...iuranData];
    if (filterMonth) arr = arr.filter(r => monthOf(r.tanggal) === filterMonth);
    if (filterYear) arr = arr.filter(r => yearOf(r.tanggal) === filterYear);
    return arr;
  }, [iuranData, filterMonth, filterYear]);

  const filteredPengeluaran = useMemo(() => {
    let arr = [...pengeluaranData];
    if (filterMonth) arr = arr.filter(r => monthOf(r.tanggal) === filterMonth);
    if (filterYear) arr = arr.filter(r => yearOf(r.tanggal) === filterYear);
    return arr;
  }, [pengeluaranData, filterMonth, filterYear]);

  // totals
  const totalIuran = filteredIuran.reduce((s, r) => s + toNumber(r.jumlah), 0);
  const totalPengeluaran = filteredPengeluaran.reduce((s, r) => s + toNumber(r.jumlah), 0);
  const saldoAkhir = totalIuran - totalPengeluaran;

  // chart data
  const chartData = useMemo(() => {
    const map = {};
    iuranData.forEach((r) => {
      const m = monthOf(r.tanggal);
      if (!map[m]) map[m] = { month: m, iuran: 0, pengeluaran: 0 };
      map[m].iuran += toNumber(r.jumlah);
    });
    pengeluaranData.forEach((r) => {
      const m = monthOf(r.tanggal);
      if (!map[m]) map[m] = { month: m, iuran: 0, pengeluaran: 0 };
      map[m].pengeluaran += toNumber(r.jumlah);
    });

    return Object.keys(map)
      .sort()
      .map((k) => ({
        month: k,
        iuran: map[k].iuran,
        pengeluaran: map[k].pengeluaran,
        saldo: map[k].iuran - map[k].pengeluaran,
      }));
  }, [iuranData, pengeluaranData]);

  // ============================
  // EXPORT PDF — FULL WITH PENGELUARAN
  // ============================
  const exportPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    doc.setFontSize(16);
    doc.text("Neraca Saldo Keuangan", 14, 16);

    doc.setFontSize(11);
    doc.text(`Total Pemasukan (iuran): Rp ${totalIuran.toLocaleString()}`, 14, 28);
    doc.text(`Total Pengeluaran: Rp ${totalPengeluaran.toLocaleString()}`, 14, 36);

    const saldoText = `Saldo Akhir: Rp ${saldoAkhir.toLocaleString()}`;
    doc.setTextColor(saldoAkhir < 0 ? 220 : 0, 0, 0);
    doc.text(saldoText, 14, 46);
    doc.setTextColor(0, 0, 0);

    autoTable(doc, {
      startY: 56,
      head: [["Keterangan", "Jumlah (Rp)"]],
      body: [
        ["Total Pemasukan", totalIuran.toLocaleString()],
        ["Total Pengeluaran", totalPengeluaran.toLocaleString()],
        ["Saldo Akhir", saldoAkhir.toLocaleString()],
      ],
      theme: "striped",
    });

    // DETAIL IURAN
    let y = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(13);
    doc.text("Detail Pemasukan", 14, y);

    autoTable(doc, {
      startY: y + 4,
      head: [["Nama (Blok-No)", "Jumlah (Rp)", "Tanggal"]],
      body: filteredIuran.map(r => [
        r.nama + ` (${r.blok}-${r.noRumah})`,
        r.jumlah.toLocaleString(),
        r.tanggal,
      ]),
    });

    // DETAIL PENGELUARAN (FIX DITAMBAHKAN)
    y = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(13);
    doc.text("Detail Pengeluaran", 14, y);

    autoTable(doc, {
      startY: y + 4,
      head: [["Nama Pengeluaran", "Jumlah (Rp)", "Tanggal"]],
      body: filteredPengeluaran.map(r => [
        r.nama,
        r.jumlah.toLocaleString(),
        r.tanggal,
      ]),
    });

    doc.save(`neraca_saldo_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  // ============================
  // EXPORT EXCEL — COMPLETE
  // ============================
  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    const summary = [
      ["Keterangan", "Jumlah (Rp)"],
      ["Total Pemasukan", totalIuran],
      ["Total Pengeluaran", totalPengeluaran],
      ["Saldo Akhir", saldoAkhir],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), "Ringkasan");

    const wsI = [["Nama", "Blok", "NoRumah", "Jumlah", "Tanggal"]];
    filteredIuran.forEach(r => wsI.push([r.nama, r.blok, r.noRumah, r.jumlah, r.tanggal]));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsI), "Pemasukan");

    const wsP = [["Nama", "Jumlah", "Tanggal"]];
    filteredPengeluaran.forEach(r => wsP.push([r.nama, r.jumlah, r.tanggal]));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsP), "Pengeluaran");

    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([buf]), `neraca_saldo_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  const setThisMonth = () => {
    const now = new Date();
    setFilterMonth(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`);
    setFilterYear("");
  };

  const setThisYear = () => {
    setFilterYear(String(new Date().getFullYear()));
    setFilterMonth("");
  };

  return (
    <div>
      <h2>Neraca Saldo Keuangan</h2>

      <p><strong>Total Pemasukan:</strong> Rp {totalIuran.toLocaleString()}</p>
      <p><strong>Total Pengeluaran:</strong> Rp {totalPengeluaran.toLocaleString()}</p>

      <h3>
        Saldo Akhir:{" "}
        <span style={{ color: saldoAkhir < 0 ? "red" : "green" }}>
          Rp {saldoAkhir.toLocaleString()}
        </span>
      </h3>

      <hr />

      <div style={{ marginBottom: 12 }}>
        <strong>Filter:</strong>
        <input placeholder="YYYY-MM" value={filterMonth} onChange={(e)=>{ setFilterMonth(e.target.value); setFilterYear(""); }} style={{ marginLeft: 8 }} />
        <input placeholder="YYYY" value={filterYear} onChange={(e)=>{ setFilterYear(e.target.value); setFilterMonth(""); }} style={{ marginLeft: 8 }} />
        <button onClick={setThisMonth} style={{ marginLeft: 8 }}>Bulan Ini</button>
        <button onClick={setThisYear} style={{ marginLeft: 8 }}>Tahun Ini</button>
        <button onClick={()=>{ setFilterMonth(""); setFilterYear(""); }} style={{ marginLeft: 8 }}>Reset</button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <button onClick={exportPDF}>Export PDF</button>
        <button onClick={exportExcel} style={{ marginLeft: 8 }}>Export Excel</button>
      </div>

      <h3>Grafik Ringkasan</h3>
      <div style={{ width: "100%", height: 300 }}>
        <ResponsiveContainer>
          <BarChart data={chartData}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="iuran" fill="#0ea5e9" name="Pemasukan" />
            <Bar dataKey="pengeluaran" fill="#ef4444" name="Pengeluaran" />
            <Bar dataKey="saldo" fill="#10b981" name="Sisa Saldo" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <hr />

      <h3>Detail Pemasukan</h3>
      <table border={1} cellPadding={6} style={{ borderCollapse:"collapse", marginBottom:12 }}>
        <thead>
          <tr><th>Nama</th><th>Blok</th><th>NoRumah</th><th>Jumlah</th><th>Tanggal</th></tr>
        </thead>
        <tbody>
          {filteredIuran.map(r=>(
            <tr key={r.id}>
              <td>{r.nama}</td>
              <td>{r.blok}</td>
              <td>{r.noRumah}</td>
              <td>{r.jumlah.toLocaleString()}</td>
              <td>{r.tanggal}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Detail Pengeluaran</h3>
      <table border={1} cellPadding={6} style={{ borderCollapse:"collapse" }}>
        <thead>
          <tr><th>Nama</th><th>Jumlah</th><th>Tanggal</th></tr>
        </thead>
        <tbody>
          {filteredPengeluaran.map(r=>(
            <tr key={r.id}>
              <td>{r.nama}</td>
              <td>{r.jumlah.toLocaleString()}</td>
              <td>{r.tanggal}</td>
            </tr>
          ))}
        </tbody>
      </table>

    </div>
  );
}
