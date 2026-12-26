import { useCallback, useEffect, useMemo, useState } from "react";

import { getBookStatus, getBooks, getHealth } from "./api.js";
import Footer from "./components/Footer.jsx";
import LekhanaStage from "./components/LekhanaStage.jsx";
import MananaStage from "./components/MananaStage.jsx";
import Navbar from "./components/Navbar.jsx";
import OrbitalAgent from "./components/OrbitalAgent.jsx";
import PathanaStage from "./components/PathanaStage.jsx";
import PravachanaStage from "./components/PravachanaStage.jsx";
import ShravanaStage from "./components/ShravanaStage.jsx";

const STAGES = ["pathana", "shravana", "lekhana", "manana", "pravachana"];
const EMPTY_BOOK = {
  book_id: "",
  title: "",
  language_code: "en-IN",
  raw_text: "",
  chunks: [],
  flagged_topics: [],
  recall_map: null,
  quiz_questions: [],
  shaky_pins: [],
  current_stage: "pathana",
  completed_stages: [],
};

function readSavedBook() {
  try {
    return JSON.parse(localStorage.getItem("nisrit.activeBook") || "null");
  } catch {
    return null;
  }
}

function persistBook(book) {
  if (!book.book_id) return;
  const cached = {
    ...book,
    chunks: (book.chunks || []).map(({ audio_b64, ...chunk }) => chunk),
  };
  localStorage.setItem("nisrit.activeBook", JSON.stringify(cached));
  localStorage.setItem(`nisrit.book.${book.book_id}`, JSON.stringify(cached));
}

export default function App() {
  const [books, setBooks] = useState([]);
  const [book, setBook] = useState(() => ({ ...EMPTY_BOOK, ...readSavedBook() }));
  const [activeStage, setActiveStage] = useState("pathana");
  const [languageCode, setLanguageCode] = useState(
    () => localStorage.getItem("nisrit.language") || "en-IN",
  );
  const [apiOnline, setApiOnline] = useState(null);
  const [apiError, setApiError] = useState("");
  const [activity, setActivity] = useState({
    busy: false,
    mood: "idle",
    message: "Ready to scan your next chapter",
  });

  const updateBook = useCallback((patch) => {
    setBook((current) => {
      const updated = { ...current, ...patch };
      if (updated.book_id) {
        persistBook(updated);
      }
      return updated;
    });
  }, []);

  const refreshBooks = useCallback(async () => {
    const items = await getBooks();
    setBooks(Array.isArray(items) ? items : []);
    return items;
  }, []);

  const refreshStatus = useCallback(async (bookId = book.book_id) => {
    if (!bookId) return null;
    const status = await getBookStatus(bookId);
    updateBook({
      current_stage: status.current_stage || "pathana",
      completed_stages: status.completed_stages || [],
    });
    return status;
  }, [book.book_id, updateBook]);

  useEffect(() => {
    let active = true;
    const checkHealth = () => {
      getHealth()
        .then((health) => {
          if (active) setApiOnline(health?.status === "ok");
        })
        .catch((error) => {
          if (active) {
            setApiOnline(false);
            setApiError(error.message);
          }
        });
    };
    checkHealth();
    getBooks()
      .then((items) => {
        if (active) setBooks(Array.isArray(items) ? items : []);
      })
      .catch((error) => {
        if (active) setApiError(error.message);
      });
    const timer = window.setInterval(checkHealth, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!book.book_id) return;
    refreshStatus(book.book_id).catch((error) => setApiError(error.message));
  }, [book.book_id, refreshStatus]);

  const setAgentActivity = useCallback((busy, message, mood = "thinking") => {
    setActivity({
      busy,
      mood: busy ? mood : "idle",
      message: busy ? message : "Ready when you are",
    });
  }, []);

  const completedStages = book.completed_stages || [];

  const onBookCreated = useCallback(async (created) => {
    let status = {};
    try {
      status = await getBookStatus(created.book_id);
    } catch (error) {
      setApiError(error.message);
    }
    const nextBook = {
      ...EMPTY_BOOK,
      ...created,
      current_stage: status.current_stage || "pathana",
      completed_stages: status.completed_stages || ["pathana"],
    };
    setBook(nextBook);
    setActiveStage("pathana");
    persistBook(nextBook);
    await refreshBooks();
    return nextBook;
  }, [refreshBooks]);

  const onBookSelect = useCallback(async (selected) => {
    let cached = null;
    try {
      cached = JSON.parse(localStorage.getItem(`nisrit.book.${selected.book_id}`) || "null");
    } catch {
      cached = null;
    }
    const nextBook = {
      ...EMPTY_BOOK,
      ...(cached || {}),
      book_id: selected.book_id,
      title: selected.title,
      current_stage: selected.current_stage || "pathana",
      completed_stages: [],
    };
    setBook(nextBook);
    persistBook(nextBook);
    if (nextBook.language_code) {
      setLanguageCode(nextBook.language_code);
      localStorage.setItem("nisrit.language", nextBook.language_code);
    }
    try {
      const status = await getBookStatus(selected.book_id);
      nextBook.current_stage = status.current_stage || "pathana";
      nextBook.completed_stages = status.completed_stages || [];
      setBook({ ...nextBook });
      persistBook(nextBook);
      setActiveStage(nextBook.current_stage);
    } catch (error) {
      setApiError(error.message);
    }
  }, []);

  const setLanguage = useCallback((code) => {
    setLanguageCode(code);
    localStorage.setItem("nisrit.language", code);
    updateBook({ language_code: code });
  }, [updateBook]);

  const stagesContent = useMemo(() => {
    const shared = {
      book,
      languageCode,
      onActivity: setAgentActivity,
      onBookUpdate: updateBook,
      onRefresh: async () => {
        try {
          await refreshStatus();
          await refreshBooks();
          setApiError("");
        } catch (error) {
          setApiError(error.message);
          throw error;
        }
      },
      setActiveStage,
    };
    switch (activeStage) {
      case "shravana":
        return <ShravanaStage {...shared} />;
      case "lekhana":
        return <LekhanaStage {...shared} />;
      case "manana":
        return <MananaStage {...shared} />;
      case "pravachana":
        return <PravachanaStage {...shared} />;
      case "pathana":
      default:
        return <PathanaStage {...shared} onBookCreated={onBookCreated} />;
    }
  }, [
    activeStage,
    book,
    languageCode,
    onBookCreated,
    refreshBooks,
    refreshStatus,
    setAgentActivity,
    updateBook,
  ]);

  return (
    <div className="app-shell">
      <Navbar
        apiOnline={apiOnline}
        book={book}
        books={books}
        languageCode={languageCode}
        onBookSelect={onBookSelect}
        onLanguageChange={setLanguage}
        onNewBook={() => {
          setBook({ ...EMPTY_BOOK });
          setActiveStage("pathana");
          localStorage.removeItem("nisrit.activeBook");
        }}
        onRefreshBooks={refreshBooks}
      />
      <main>
        <section className="intro-wrap">
          <div className="intro-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> Reading, returned to you</p>
            <h1>Make room for<br /><em>what stays.</em></h1>
            <p className="intro-description">
              A calmer way through a chapter: read, listen, recall, reflect, and
              teach it back with your NIS Agent.
            </p>
          </div>
          <OrbitalAgent
            activeStage={activeStage}
            completedStages={completedStages}
            mood={activity.mood}
            onSelect={setActiveStage}
            status={activity.message}
          />
        </section>

        <section className="workbench" aria-live="polite">
          <div className="workbench-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-line" /> Your reading desk</p>
              <h2>{book.title || "Start with a chapter"}</h2>
            </div>
            {book.book_id && (
              <div className="book-chip">
                <span className="status-dot status-dot--ready" />
                {book.chunks?.length || 0} source passages
              </div>
            )}
          </div>
          {apiError && (
            <div className="alert-banner" role="alert">
              <span className="alert-icon">!</span>
              <span>{apiError}</span>
              <button type="button" onClick={() => setApiError("")} aria-label="Dismiss alert">×</button>
            </div>
          )}
          {stagesContent}
        </section>
      </main>
      <Footer onReset={() => {
        localStorage.removeItem("nisrit.activeBook");
        setBook({ ...EMPTY_BOOK });
        setActiveStage("pathana");
        setApiError("");
      }} />
    </div>
  );
}
