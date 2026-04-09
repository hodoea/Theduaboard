import { useState, useEffect } from "react";

const WARM = "#5A3723";
const MUTED = "#8B6B5E";
const ACCENT = "#C4896A";

const inp: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 8,
  border: "1.5px solid rgba(196,137,106,0.35)",
  fontSize: 14,
  boxSizing: "border-box",
  marginBottom: 12,
  fontFamily: "'Lora', serif",
  outline: "none",
  background: "#fff",
};

export default function Admin() {
  const [password, setPassword] = useState(
    () => sessionStorage.getItem("admin_secret") || ""
  );
  const [input, setInput] = useState("");
  const [boards, setBoards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchBoards = async (secret: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/boards", {
        headers: { Authorization: `Bearer ${secret}` },
      });
      if (res.status === 401) {
        setError("Wrong password");
        sessionStorage.removeItem("admin_secret");
        setPassword("");
        return;
      }
      const data = await res.json();
      setBoards(data);
      sessionStorage.setItem("admin_secret", secret);
      setPassword(secret);
    } catch {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (password) fetchBoards(password);
  }, []);

  if (!password) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FAF8F5" }}>
        <div style={{ background: "#fff", borderRadius: 16, padding: "40px 32px", boxShadow: "0 4px 32px rgba(90,55,35,0.09)", width: 340 }}>
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, color: WARM, marginBottom: 6, fontWeight: 600 }}>
            Careboard Admin
          </p>
          <p style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: 13, color: MUTED, marginBottom: 24 }}>
            Enter your admin password to continue
          </p>
          <input
            type="password"
            placeholder="Password"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && fetchBoards(input)}
            style={inp}
            autoFocus
          />
          {error && (
            <p style={{ color: "#c0392b", fontSize: 13, marginBottom: 10, fontFamily: "'Lora', serif" }}>
              {error}
            </p>
          )}
          <button
            onClick={() => fetchBoards(input)}
            disabled={loading || !input}
            style={{
              width: "100%",
              background: ACCENT,
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "11px 0",
              cursor: input ? "pointer" : "default",
              fontSize: 14,
              fontFamily: "'Lora', serif",
              opacity: input ? 1 : 0.6,
            }}
          >
            {loading ? "Loading…" : "Sign in"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#FAF8F5", padding: "40px 24px" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 28, color: WARM, fontWeight: 600, marginBottom: 2 }}>
              Careboard Admin
            </p>
            <p style={{ fontFamily: "'Lora', serif", fontSize: 13, color: MUTED, fontStyle: "italic" }}>
              {boards.length} board{boards.length !== 1 ? "s" : ""} total
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => fetchBoards(password)}
              disabled={loading}
              style={{
                background: "none",
                border: `1.5px solid rgba(196,137,106,0.35)`,
                borderRadius: 8,
                padding: "7px 16px",
                cursor: "pointer",
                fontSize: 13,
                color: MUTED,
                fontFamily: "'Lora', serif",
              }}
            >
              {loading ? "Loading…" : "↻ Refresh"}
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("admin_secret");
                setPassword("");
                setBoards([]);
              }}
              style={{
                background: "none",
                border: `1.5px solid rgba(196,137,106,0.35)`,
                borderRadius: 8,
                padding: "7px 16px",
                cursor: "pointer",
                fontSize: 13,
                color: MUTED,
                fontFamily: "'Lora', serif",
              }}
            >
              Sign out
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto", borderRadius: 12, boxShadow: "0 2px 16px rgba(90,55,35,0.07)", background: "#fff" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, fontFamily: "'Lora', serif" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid rgba(196,137,106,0.15)" }}>
                {["Name", "Slug", "Created", "Email", "Messages", "Status", ""].map(h => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "14px 16px",
                      color: MUTED,
                      fontWeight: 600,
                      fontSize: 11,
                      letterSpacing: "0.07em",
                      textTransform: "uppercase",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {boards.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: "32px 16px", textAlign: "center", color: MUTED, fontStyle: "italic" }}>
                    No boards found
                  </td>
                </tr>
              )}
              {boards.map((b, i) => (
                <tr
                  key={b.slug}
                  style={{
                    borderBottom: "1px solid rgba(196,137,106,0.08)",
                    background: i % 2 === 0 ? "#fff" : "rgba(250,248,245,0.6)",
                  }}
                >
                  <td style={{ padding: "12px 16px", color: WARM, fontWeight: 600, whiteSpace: "nowrap" }}>
                    {b.pasientNavn || "—"}
                  </td>
                  <td style={{ padding: "12px 16px", color: MUTED, fontStyle: "italic", fontSize: 13 }}>
                    {b.slug}
                  </td>
                  <td style={{ padding: "12px 16px", color: MUTED, whiteSpace: "nowrap", fontSize: 13 }}>
                    {b.opprettetVed
                      ? new Date(b.opprettetVed).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                      : "—"}
                  </td>
                  <td style={{ padding: "12px 16px", color: MUTED, fontSize: 13 }}>
                    {b.organizer_email || "—"}
                  </td>
                  <td style={{ padding: "12px 16px", color: WARM, fontWeight: 600, textAlign: "center" }}>
                    {b.tileCount}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      background: b.payment_status === "paid" ? "rgba(46,125,50,0.1)" : "rgba(230,81,0,0.08)",
                      color: b.payment_status === "paid" ? "#2e7d32" : "#8B6B5E",
                      borderRadius: 6,
                      padding: "3px 10px",
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}>
                      {b.payment_status === "paid" ? "Paid" : b.payment_status || "Active"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <a
                      href={`/tavle/${b.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: ACCENT, textDecoration: "none", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}
                    >
                      Open →
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
