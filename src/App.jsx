// src/App.jsx
import { useEffect, useState } from "react";

import IuranManager from "./iuranManager.jsx";
import PengeluaranManager from "./PengeluaranManager.jsx";
import NeracaSaldo from "./NeracaSaldo.jsx";

import { auth } from "./firebase";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

// LOGO
import logo from "./assets/Logo Duta Pakis.png";

export default function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("pemirsa"); // default
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState("iuran");

  // =====================================================
  // CEK LOGIN
  // =====================================================
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);

      if (u) {
        // ❗ SET ROLE OTOMATIS MENJADI ADMIN
        setUserRole("admin");
      } else {
        setUserRole("pemirsa");
      }
    });

    return () => unsub();
  }, []);

  // LOGIN
  const login = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password);

      // langsung set admin setelah login
      setUserRole("admin");

      setEmail("");
      setPassword("");
    } catch (e) {
      alert("Login gagal: " + e.message);
    }
  };

  // LOGOUT
  const logout = async () => {
    await signOut(auth);
    setUserRole("pemirsa");
  };

  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      {/* HEADER */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 14,
          borderBottom: "1px solid #333",
        }}
      >
        {/* LOGO + TITLE */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img src={logo} alt="Logo" style={{ height: 55, borderRadius: 6 }} />

          <h1 style={{ margin: 0, fontWeight: 900, lineHeight: "1.2" }}>
            Duta Pakis Residence Tahap 5
            <br />
            (Fasum Air)
          </h1>
        </div>

        {/* LOGIN AREA */}
        <div>
          {user ? (
            <>
              <span style={{ marginRight: 12 }}>
                {user.email} ({userRole})
              </span>
              <button onClick={logout}>Keluar</button>
            </>
          ) : (
            <>
              <input
                placeholder="e-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ marginRight: 6 }}
              />
              <input
                placeholder="kata sandi"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ marginRight: 6 }}
              />
              <button onClick={login}>Login</button>
            </>
          )}
        </div>
      </header>

      {/* TAB MENU */}
      <nav style={{ marginTop: 18 }}>
        <button
          className={tab === "iuran" ? "active" : ""}
          onClick={() => setTab("iuran")}
        >
          Pemasukan
        </button>

        <button
          className={tab === "pengeluaran" ? "active" : ""}
          onClick={() => setTab("pengeluaran")}
        >
          Pengeluaran
        </button>

        <button
          className={tab === "neraca" ? "active" : ""}
          onClick={() => setTab("neraca")}
        >
          Neraca Saldo
        </button>
      </nav>

      {/* CONTENT */}
      <main style={{ marginTop: 20 }}>
        {tab === "iuran" && <IuranManager role={userRole} />}
        {tab === "pengeluaran" && <PengeluaranManager role={userRole} />}
        {tab === "neraca" && <NeracaSaldo userRole={userRole} />}
      </main>
    </div>
  );
}
