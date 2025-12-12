// src/RekapIuran.jsx
import { useEffect, useState } from "react";
import { database } from "./firebase";
import { ref, onValue } from "firebase/database";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function RekapIuran() {
  const [warga, setWarga] = useState([]);
  const [iuran, setIuran] = useState([]);

  // =====================================================
  // PERIODE: DES 2025 → DES 2026
  // =====================================================
  const months = [
    "2025-12",
    "2026-01",
    "2026-02",
    "2026-03",
    "2026-04",
    "2026-05",
    "2026-06",
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
  ];

  // =====================================================
  // LOAD DATA WARGA
  // =====================================================
  useEffect(() => {
    onValue(ref(database, "warga"), (snap) => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map((id) => ({
        id,
        ...val[id],
      }));

      arr.sort((a, b) => a.nama.localeCompare(b.nama));
      setWarga(arr);
    });
  }, []);

  // =====================================================
  // LOAD DATA IURAN
  // =====================================================
  useEffect(() => {
    onValue(ref(database, "iuran"), (snap) => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map((id) => ({
        id,
        ...val[id],
      }));
      setIuran(arr);
    });
  }, []);

  // =====================================================
  // GET JUMLAH IURAN PER WARGA PER BULAN
  // =====================================================
  const getIuran = (nama, month) => {
    const found = iuran.find(
      (r) => r.nama === nama && r.tanggal.startsWith(month)
    );
    return found ? found.jumlah : "-";
  };

  // =====================================================
  // TOTAL PER WARGA
  // =====================================================
  const getTotal = (nama) => {
    return iuran
      .filter((r) => r.nama === nama)
      .reduce((sum, r) => sum + Number(r.jumlah || 0), 0);
  };

  // =====================================================
  // GRAND TOTAL KESELURUHAN
  // =====================================================
  const grandTotal = iuran.reduce(
    (sum, r) => sum + Number(r.jumlah || 0),
    0
  );

  // =====================================================
  // EXPORT EXCEL
  // =====================================================
  const exportExcel = () => {
    const header = [
      "Nama",
      "Blok",
      "No Rumah",
      "Gang",
      ...months,
      "Total",
    ];

    const rows = warga.map((w) => {
      const data = [
        w.nama,
        w.blok,
        w.no_rumah,
        w.gang,
        ...months.map((m) => {
          const val = getIuran(w.nama, m);
          return val === "-" ? "" : val;
        }),
        getTotal(w.nama),
      ];
      return data;
    });

    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rekap Iuran");

    XLSX.writeFile(wb, "rekap_iuran_2025_2026.xlsx");
  };

  // =====================================================
  // EXPORT PDF
  // =====================================================
  const exportPDF = () => {
    const doc = new jsPDF("landscape");

    doc.text("Rekap Iuran Warga 2025 - 2026", 14, 12);
    doc.text(`Grand Total: Rp ${grandTotal.toLocaleString()}`, 14, 20);

    const body = warga.map((w) => [
      w.nama,
      w.blok,
      w.no_rumah,
      w.gang,
      ...months.map((m) => {
        const val = getIuran(w.nama, m);
        return val === "-" ? "" : val.toLocaleString();
      }),
      getTotal(w.nama).toLocaleString(),
    ]);

    autoTable(doc, {
      startY: 28,
      head: [
        [
          "Nama",
          "Blok",
          "No Rumah",
          "Gang",
          ...months,
          "Total",
        ],
      ],
      body,
      styles: { fontSize: 8 },
    });

    doc.save("rekap_iuran_2025_2026.pdf");
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>📊 Rekap Iuran Warga 2025 - 2026</h2>

      {/* GRAND TOTAL DI BAWAH JUDUL */}
      <div
        style={{
          fontSize: 20,
          fontWeight: "bold",
          marginBottom: 15,
        }}
      >
        Grand Total: Rp {grandTotal.toLocaleString()}
      </div>

      {/* BUTTON EXPORT */}
      <div style={{ marginBottom: 15 }}>
        <button onClick={exportExcel} style={{ marginRight: 10 }}>
          Export Excel
        </button>
        <button onClick={exportPDF}>Export PDF</button>
      </div>

      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse" }}>
        <thead style={{ background: "#eee" }}>
          <tr>
            <th>No</th>
            <th>Nama</th>
            <th>Blok</th>
            <th>No Rumah</th>
            <th>Gang</th>
            {months.map((m) => (
              <th key={m}>{m}</th>
            ))}
            <th>Total</th>
          </tr>
        </thead>

        <tbody>
          {warga.map((w, idx) => (
            <tr key={w.id}>
              <td>{idx + 1}</td>
              <td>{w.nama}</td>
              <td>{w.blok}</td>
              <td>{w.no_rumah}</td>
              <td>{w.gang}</td>

              {months.map((m) => {
                const val = getIuran(w.nama, m);
                return (
                  <td
                    key={m}
                    style={{
                      background: val === "-" ? "#ffdddd" : "#d4ffd4",
                      textAlign: "center",
                      fontWeight: val !== "-" ? "bold" : "normal",
                    }}
                  >
                    {val !== "-" ? val.toLocaleString() : "-"}
                  </td>
                );
              })}

              <td style={{ fontWeight: "bold" }}>
                {getTotal(w.nama).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
