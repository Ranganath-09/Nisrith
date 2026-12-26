import { useState } from "react";

function BrandMark({ small = false }) {
  return (
    <svg
      aria-hidden="true"
      className={`brand-mark${small ? " brand-mark--small" : ""}`}
      fill="none"
      viewBox="0 0 38 38"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="19" cy="19" r="15.5" />
      <circle cx="19" cy="19" r="10.5" />
      <path d="M19 3.5v31M3.5 19h31M8 8l22 22M30 8 8 30" />
      <path d="M19 11c-5 4-5 12 0 16 5-4 5-12 0-16Z" />
    </svg>
  );
}

export default function Navbar({
  apiOnline,
  book,
  books,
  languageCode,
  onBookSelect,
  onLanguageChange,
  onNewBook,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const currentBook = books.find((item) => item.book_id === book.book_id);

  return (
    <header className="topbar">
      <a className="brand" href="#" onClick={(event) => event.preventDefault()} aria-label="Nisrit home">
        <BrandMark />
        <span className="brand-name">Nisrit</span>
        <span className="brand-byline">by NIS Agent</span>
      </a>

      <div className="topbar-tools">
        <div className="book-switcher">
          <button
            aria-expanded={menuOpen}
            className="book-switcher-trigger"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            <span className="book-switcher-icon" aria-hidden="true">▤</span>
            <span className="book-switcher-title">{currentBook?.title || book.title || "Choose a book"}</span>
            <span className="chevron" aria-hidden="true">⌄</span>
          </button>
          {menuOpen && (
            <div className="book-menu" role="menu">
              {books.length === 0 && <p className="book-menu-empty">Your reading shelf is empty.</p>}
              {books.map((item) => (
                <button
                  className={`book-menu-item${item.book_id === book.book_id ? " is-selected" : ""}`}
                  key={item.book_id}
                  onClick={() => {
                    onBookSelect(item);
                    setMenuOpen(false);
                  }}
                  role="menuitem"
                  type="button"
                >
                  <span className="book-menu-title">{item.title || "Untitled book"}</span>
                  <span className="book-menu-stage">{item.current_stage || "pathana"}</span>
                </button>
              ))}
              <button
                className="book-menu-new"
                onClick={() => {
                  onNewBook();
                  setMenuOpen(false);
                }}
                role="menuitem"
                type="button"
              >
                <span>＋</span> New book
              </button>
            </div>
          )}
        </div>

        <label className="language-control">
          <span className="visually-hidden">Book language</span>
          <select
            aria-label="Book language"
            onChange={(event) => onLanguageChange(event.target.value)}
            value={languageCode}
          >
            <option value="en-IN">EN</option>
            <option value="te-IN">తె</option>
            <option value="hi-IN">हि</option>
          </select>
        </label>

        <div className="backend-health" title={apiOnline === null ? "Checking backend" : apiOnline ? "Backend online" : "Backend offline"}>
          <span className={`status-dot${apiOnline === true ? " status-dot--online" : apiOnline === false ? " status-dot--offline" : ""}`} />
          <span>{apiOnline === null ? "Checking" : apiOnline ? "Connected" : "Offline"}</span>
        </div>
      </div>
    </header>
  );
}

export { BrandMark };
