import { useState, useEffect } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";

const BASE = import.meta.env.BASE_URL;
const heading = { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" as const };
const lora = { fontFamily: "'Lora', serif" };
const TEAL = "#6B8E8A";

const card: React.CSSProperties = {
  background: "#FDFAF7",
  borderRadius: "20px",
  boxShadow: "0 4px 24px rgba(90,55,35,0.08), 0 1px 4px rgba(90,55,35,0.05)",
  border: "1px solid rgba(255,255,255,0.9)",
  padding: "28px 28px",
  marginBottom: "20px",
};

type SaveState = "idle" | "saving" | "saved" | "error";

function useSaveState(): [SaveState, (fn: () => Promise<void>) => void] {
  const [state, setState] = useState<SaveState>("idle");
  const run = async (fn: () => Promise<void>) => {
    setState("saving");
    try {
      await fn();
      setState("saved");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("error");
    }
  };
  return [state, run];
}

function SaveButton({ state, label = "Save", onClick }: { state: SaveState; label?: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={state === "saving"}
      style={{
        ...lora,
        background: state === "saved" ? "#6B8E8A" : state === "error" ? "#C84040" : TEAL,
        color: "#fff",
        border: "none",
        borderRadius: "12px",
        padding: "10px 22px",
        fontSize: "14px",
        cursor: state === "saving" ? "default" : "pointer",
        opacity: state === "saving" ? 0.7 : 1,
        transition: "background 0.2s",
        fontStyle: "italic",
      }}
    >
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved ✓" : label}
    </button>
  );
}

export default function ManageBoard() {
  const [, params] = useRoute("/manage/:slug");
  const [, setLocation] = useLocation();
  const slug = params?.slug ?? "";
  const queryClient = useQueryClient();

  const isOrganizer = typeof window !== "undefined"
    ? localStorage.getItem(`careboard_organizer_${slug}`) === "true"
    : false;

  useEffect(() => {
    if (slug && !isOrganizer) {
      setLocation(`/tavle/${slug}`);
    }
  }, [slug, isOrganizer]);

  const { data: board, isLoading, isError } = useGetTavle(slug, {
    query: { enabled: !!slug && isOrganizer, queryKey: getGetTavleQueryKey(slug) },
  });

  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [openingLine, setOpeningLine] = useState("");
  const [infoError, setInfoError] = useState("");
  const [infoState, runInfo] = useSaveState();

  const [introMessage, setIntroMessage] = useState("");
  const [introState, runIntro] = useSaveState();
  const [copied, setCopied] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteDone, setDeleteDone] = useState(false);

  useEffect(() => {
    if (board) {
      setName(board.pasientNavn ?? "");
      setAge(board.alder != null ? String(board.alder) : "");
      setOpeningLine(board.åpningslinje ?? "");
      setIntroMessage(board.splash_message ?? "");
    }
  }, [board]);

  if (!isOrganizer) return null;

  if (isLoading) {
    return (
      <div style={{ minHeight: "100vh", background: "#F5EFE6", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: "40px", height: "40px", borderRadius: "50%", border: "3px solid rgba(90,55,35,0.12)", borderTopColor: TEAL, animation: "spin 1s linear infinite" }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (isError || !board) {
    return (
      <div style={{ minHeight: "100vh", background: "#F5EFE6", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px" }}>
        <p style={{ ...lora, fontStyle: "italic", color: "#8B7B70", fontSize: "16px" }}>Board not found.</p>
        <Link href="/" style={{ ...lora, color: TEAL, fontStyle: "italic", fontSize: "14px" }}>← Go home</Link>
      </div>
    );
  }

  const introUrl = `${window.location.origin}${BASE}intro/${slug}`;

  const handleSaveInfo = () => {
    setInfoError("");
    runInfo(async () => {
      const res = await fetch(`/api/tavler/${slug}/info`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pasientNavn: name || undefined, alder: age, åpningslinje: openingLine }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setInfoError(body.error ?? "Could not save.");
        throw new Error("info save failed");
      }
      queryClient.invalidateQueries({ queryKey: getGetTavleQueryKey(slug) });
    });
  };

  const handleSaveIntro = () => {
    runIntro(async () => {
      const res = await fetch(`/api/tavler/${slug}/intro`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ splash_message: introMessage }),
      });
      if (!res.ok) throw new Error("intro save failed");
      queryClient.invalidateQueries({ queryKey: getGetTavleQueryKey(slug) });
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(introUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/tavler/${slug}`, { method: "DELETE" });
      if (!res.ok) throw new Error("delete failed");
      localStorage.removeItem(`careboard_organizer_${slug}`);
      localStorage.removeItem(`careboard_splash_seen_${slug}`);
      setDeleteDone(true);
      setTimeout(() => setLocation("/"), 1500);
    } catch {
      setDeleteError("Could not delete the board. Please try again.");
      setIsDeleting(false);
    }
  };

  const label: React.CSSProperties = {
    ...lora,
    fontSize: "13px",
    color: "#6B5B52",
    fontStyle: "italic",
    marginBottom: "6px",
    display: "block",
  };

  const input: React.CSSProperties = {
    ...lora,
    width: "100%",
    padding: "10px 14px",
    fontSize: "15px",
    color: "#3D2B1F",
    background: "rgba(255,255,255,0.85)",
    border: "1.5px solid rgba(180,160,145,0.35)",
    borderRadius: "10px",
    outline: "none",
    boxSizing: "border-box",
    fontStyle: "italic",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F5EFE6", padding: "32px 16px 60px" }}>
      <div style={{ maxWidth: "520px", margin: "0 auto" }}>

        {/* Back link */}
        <Link
          href={`/tavle/${slug}`}
          style={{ ...lora, display: "inline-flex", alignItems: "center", gap: "4px", color: "#8B7B70", fontStyle: "italic", fontSize: "14px", textDecoration: "none", marginBottom: "28px" }}
        >
          <ChevronLeft size={15} style={{ marginTop: "1px" }} />
          Back to board
        </Link>

        <h1 style={{ ...heading, fontSize: "clamp(28px, 6vw, 38px)", color: "#3D2B1F", marginBottom: "28px", lineHeight: 1.1 }}>
          Manage board
        </h1>

        {/* ── Section 1: Edit board info ── */}
        <div style={card}>
          <h2 style={{ ...heading, fontSize: "20px", color: "#5A3723", marginBottom: "20px" }}>
            Edit board content
          </h2>

          <div style={{ marginBottom: "16px" }}>
            <label style={label}>Name</label>
            <input
              style={input}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Their name"
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label style={label}>Age</label>
            <input
              style={{ ...input, width: "120px" }}
              type="number"
              min={1}
              max={150}
              value={age}
              onChange={e => setAge(e.target.value)}
              placeholder="—"
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={label}>Message below name</label>
            <textarea
              style={{ ...input, minHeight: "80px", resize: "vertical" }}
              value={openingLine}
              onChange={e => setOpeningLine(e.target.value)}
              placeholder="A short line shown below their name on the board…"
            />
          </div>

          {infoError && (
            <p style={{ ...lora, fontSize: "13px", color: "#C84040", fontStyle: "italic", marginBottom: "10px" }}>
              {infoError}
            </p>
          )}
          <SaveButton state={infoState} onClick={handleSaveInfo} />
        </div>

        {/* ── Section 2: Share ── */}
        <div style={card}>
          <h2 style={{ ...heading, fontSize: "20px", color: "#5A3723", marginBottom: "6px" }}>
            Share the board
          </h2>
          <p style={{ ...lora, fontSize: "13px", color: "#8B7B70", fontStyle: "italic", marginBottom: "20px", lineHeight: 1.5 }}>
            Send this link privately — it opens an animated intro with the message you write below.
          </p>

          <div style={{ display: "flex", gap: "8px", alignItems: "stretch", marginBottom: "20px" }}>
            <div style={{
              flex: 1,
              ...lora,
              fontStyle: "italic",
              fontSize: "13px",
              color: "#6B5B52",
              background: "rgba(255,255,255,0.7)",
              border: "1.5px solid rgba(180,160,145,0.35)",
              borderRadius: "10px",
              padding: "10px 14px",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              userSelect: "all",
            }}>
              {introUrl}
            </div>
            <button
              onClick={handleCopy}
              style={{
                ...lora,
                background: copied ? TEAL : "rgba(255,255,255,0.85)",
                color: copied ? "#fff" : TEAL,
                border: `1.5px solid ${TEAL}`,
                borderRadius: "10px",
                padding: "10px 16px",
                fontSize: "13px",
                cursor: "pointer",
                whiteSpace: "nowrap",
                fontStyle: "italic",
                transition: "background 0.2s, color 0.2s",
                flexShrink: 0,
              }}
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={label}>Intro message</label>
            <textarea
              style={{ ...input, minHeight: "80px", resize: "vertical" }}
              value={introMessage}
              onChange={e => setIntroMessage(e.target.value)}
              placeholder="Hope this careboard cheers you up 💛"
            />
          </div>

          <SaveButton state={introState} label="Save message" onClick={handleSaveIntro} />
        </div>

        {/* ── Section 3: Delete ── */}
        <div style={{ ...card, borderColor: "rgba(200,64,64,0.15)" }}>
          <h2 style={{ ...heading, fontSize: "20px", color: "#C84040", marginBottom: "6px" }}>
            Delete board
          </h2>
          <p style={{ ...lora, fontSize: "13px", color: "#8B7B70", fontStyle: "italic", marginBottom: "20px", lineHeight: 1.5 }}>
            This permanently deletes the board and all contributions.
          </p>

          {deleteDone ? (
            <p style={{ ...lora, fontSize: "14px", color: TEAL, fontStyle: "italic" }}>
              ✓ Board deleted. Redirecting…
            </p>
          ) : !showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isDeleting}
              style={{
                ...lora,
                background: "transparent",
                color: "#C84040",
                border: "1.5px solid #C84040",
                borderRadius: "12px",
                padding: "10px 22px",
                fontSize: "14px",
                cursor: "pointer",
                fontStyle: "italic",
              }}
            >
              Delete board
            </button>
          ) : (
            <div style={{ background: "rgba(200,64,64,0.06)", borderRadius: "12px", padding: "16px 18px" }}>
              <p style={{ ...lora, fontSize: "14px", color: "#8B2020", fontStyle: "italic", marginBottom: "16px" }}>
                Are you sure? This cannot be undone.
              </p>
              {deleteError && (
                <p style={{ ...lora, fontSize: "13px", color: "#C84040", fontStyle: "italic", marginBottom: "10px" }}>
                  {deleteError}
                </p>
              )}
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  style={{
                    ...lora,
                    background: "rgba(255,255,255,0.8)",
                    color: "#6B5B52",
                    border: "1.5px solid rgba(180,160,145,0.4)",
                    borderRadius: "10px",
                    padding: "9px 18px",
                    fontSize: "14px",
                    cursor: "pointer",
                    fontStyle: "italic",
                    opacity: isDeleting ? 0.5 : 1,
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  style={{
                    ...lora,
                    background: "#C84040",
                    color: "#fff",
                    border: "none",
                    borderRadius: "10px",
                    padding: "9px 18px",
                    fontSize: "14px",
                    cursor: isDeleting ? "default" : "pointer",
                    fontStyle: "italic",
                    opacity: isDeleting ? 0.6 : 1,
                  }}
                >
                  {isDeleting ? "Deleting…" : "Yes, delete"}
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
