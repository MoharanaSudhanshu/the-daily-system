import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Plus, Trash2, X } from 'lucide-react';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  currentPage: number;
  totalPages: number;
  status: 'reading' | 'finished';
  color: string;
}

const DEFAULT_BOOKS: BookItem[] = [
  { id: '1', title: 'Tomorrow, and Tomorrow, and Tomorrow', author: 'Gabrielle Zevin', currentPage: 268, totalPages: 416, status: 'reading', color: '#2b5876' },
  { id: '2', title: 'Four Thousand Weeks', author: 'Oliver Burkeman', currentPage: 74, totalPages: 288, status: 'reading', color: '#d4a34c' },
  { id: '3', title: 'The Creative Act', author: 'Rick Rubin', currentPage: 432, totalPages: 432, status: 'finished', color: '#e8e4dc' },
  { id: '4', title: 'Pachinko', author: 'Min Jin Lee', currentPage: 490, totalPages: 490, status: 'finished', color: '#9c4e5b' },
  { id: '5', title: 'Wintering', author: 'Katherine May', currentPage: 240, totalPages: 240, status: 'finished', color: '#8fa3b5' },
  { id: '6', title: 'The Song of Achilles', author: 'Madeline Miller', currentPage: 378, totalPages: 378, status: 'finished', color: '#3b6a6c' },
  { id: '7', title: 'Atomic Habits', author: 'James Clear', currentPage: 320, totalPages: 320, status: 'finished', color: '#d9ccb2' },
  { id: '8', title: 'Deep Work', author: 'Cal Newport', currentPage: 296, totalPages: 296, status: 'finished', color: '#223347' },
  { id: '9', title: 'The Midnight Library', author: 'Matt Haig', currentPage: 304, totalPages: 304, status: 'finished', color: '#2f456e' },
  { id: '10', title: 'Braiding Sweetgrass', author: 'Robin Wall Kimmerer', currentPage: 391, totalPages: 391, status: 'finished', color: '#587857' },
];

const SPINE_COLORS = ['#2b5876', '#d4a34c', '#9c4e5b', '#3b6a6c', '#587857', '#c45a3b', '#223347', '#8fa3b5'];
const STORAGE_KEY = 'daily_system_library_books';

export function LibraryWidget({ yearlyGoal = 24 }: { yearlyGoal?: number }) {
  const [books, setBooks] = useState<BookItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BookItem[]) : DEFAULT_BOOKS;
    } catch {
      return DEFAULT_BOOKS;
    }
  });
  const [showAdd, setShowAdd] = useState(false);
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [form, setForm] = useState({
    title: '',
    author: '',
    currentPage: 0,
    totalPages: 300,
    status: 'reading' as 'reading' | 'finished',
    color: SPINE_COLORS[0],
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  }, [books]);

  const readingBooks = books.filter((b) => b.status === 'reading');
  const finishedBooks = books.filter((b) => b.status === 'finished');
  const finishedCount = finishedBooks.length;
  const goalPct = Math.min(100, Math.round((finishedCount / Math.max(1, yearlyGoal)) * 100));
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;

  const addBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const total = Math.max(1, Number(form.totalPages) || 1);
    const current = form.status === 'finished' ? total : Math.min(total, Math.max(0, Number(form.currentPage) || 0));
    const next: BookItem = {
      id: Date.now().toString(),
      title: form.title.trim(),
      author: form.author.trim() || 'Unknown',
      currentPage: current,
      totalPages: total,
      status: form.status,
      color: form.color,
    };
    setBooks((prev) => [next, ...prev]);
    setForm({ title: '', author: '', currentPage: 0, totalPages: 300, status: 'reading', color: SPINE_COLORS[(books.length + 1) % SPINE_COLORS.length] });
    setShowAdd(false);
  };

  const updatePage = (id: string, delta: number) => {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const nextPage = Math.max(0, Math.min(b.totalPages, b.currentPage + delta));
        return { ...b, currentPage: nextPage, status: nextPage >= b.totalPages ? 'finished' : 'reading' };
      })
    );
    setSelectedBook((prev) => {
      if (!prev || prev.id !== id) return prev;
      const nextPage = Math.max(0, Math.min(prev.totalPages, prev.currentPage + delta));
      return { ...prev, currentPage: nextPage, status: nextPage >= prev.totalPages ? 'finished' : 'reading' };
    });
  };

  const toggleFinished = (id: string) => {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const nextStatus = b.status === 'finished' ? 'reading' : 'finished';
        return { ...b, status: nextStatus, currentPage: nextStatus === 'finished' ? b.totalPages : Math.floor(b.totalPages * 0.5) };
      })
    );
    setSelectedBook(null);
  };

  const deleteBook = (id: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== id));
    setSelectedBook(null);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[#5e432c] bg-gradient-to-b from-[#6e4f35] via-[#5c402a] to-[#4a3321] p-6 text-[#faf4e8] shadow-md">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-serif text-2xl font-semibold tracking-tight">Library</h2>
          <span className="text-xs text-[#e3d3bc]">{finishedCount} finished this year</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#faf4e8] transition hover:bg-white/25"
            title="Add book"
          >
            {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
          <Link
            to="/study"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#faf4e8] transition hover:bg-white/25"
            title="Open Study & Reading"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Add Book Inline Form */}
      {showAdd && (
        <form onSubmit={addBook} className="mb-5 grid gap-2 rounded-2xl bg-black/25 p-3.5 sm:grid-cols-6">
          <input
            required
            placeholder="Book title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-lg bg-white/90 px-3 py-1.5 text-xs text-[#2e241d] outline-none sm:col-span-2"
          />
          <input
            placeholder="Author"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            className="rounded-lg bg-white/90 px-3 py-1.5 text-xs text-[#2e241d] outline-none"
          />
          <input
            type="number"
            min="1"
            placeholder="Pages"
            value={form.totalPages}
            onChange={(e) => setForm({ ...form, totalPages: Number(e.target.value) })}
            className="rounded-lg bg-white/90 px-3 py-1.5 text-xs text-[#2e241d] outline-none"
          />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as 'reading' | 'finished' })}
            className="rounded-lg bg-white/90 px-2.5 py-1.5 text-xs text-[#2e241d] outline-none"
          >
            <option value="reading">Reading</option>
            <option value="finished">Finished</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-[#d4a34c] px-3 py-1.5 text-xs font-semibold text-[#2e241d] hover:opacity-90"
          >
            Add
          </button>
        </form>
      )}

      {/* Top Shelf: Currently Reading Covers + Spines + Plant */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b-[10px] border-[#8c6443] pb-0.5">
        <div className="flex flex-wrap items-end gap-5">
          {readingBooks.slice(0, 2).map((book) => (
            <div key={book.id} className="flex items-end gap-3.5 pb-1">
              <button
                onClick={() => setSelectedBook(book)}
                className="group relative flex h-36 w-24 shrink-0 flex-col justify-between overflow-hidden rounded-r-md p-2.5 text-left shadow-lg transition hover:-translate-y-1"
                style={{ backgroundColor: book.color }}
              >
                {/* Bookmark ribbon */}
                <span className="absolute right-2.5 top-0 h-6 w-2 bg-[#c2412c]" />
                <div className="pr-2">
                  <p className="line-clamp-3 font-serif text-[11px] font-semibold leading-tight text-white">
                    {book.title}
                  </p>
                  <p className="mt-1 truncate text-[8px] text-white/80">{book.author}</p>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
                  <div
                    className="h-full bg-white/80"
                    style={{ width: `${Math.round((book.currentPage / Math.max(1, book.totalPages)) * 100)}%` }}
                  />
                </div>
              </button>
              <div className="mb-2 max-w-[130px]">
                <p className="line-clamp-3 font-serif text-sm font-medium leading-snug text-[#faf4e8]">
                  {book.title}
                </p>
                <p className="mt-1 text-[11px] text-[#d9c7af]">
                  Page {book.currentPage} of {book.totalPages}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Standing Spines + Potted Plant */}
        <div className="flex items-end gap-1.5">
          {finishedBooks.slice(0, 4).map((book, idx) => (
            <button
              key={book.id}
              onClick={() => setSelectedBook(book)}
              title={`${book.title} — ${book.author}`}
              style={{
                backgroundColor: book.color,
                height: `${118 + (idx % 3) * 14}px`,
              }}
              className="flex w-8 items-center justify-center rounded-t-sm px-1 shadow-md transition hover:-translate-y-1.5"
            >
              <span
                className="truncate text-[9px] font-medium tracking-wide text-[#faf4e8] mix-blend-difference"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                {book.title}
              </span>
            </button>
          ))}

          {/* Potted Plant */}
          <svg viewBox="0 0 60 88" className="ml-2 h-20 w-14 shrink-0" aria-hidden="true">
            <path d="M30 48 Q16 32 10 18 Q24 20 30 42" fill="#4f7756" />
            <path d="M30 48 Q44 32 50 18 Q36 20 30 42" fill="#588157" />
            <path d="M30 48 Q26 24 30 8 Q36 24 30 48" fill="#6b9670" />
            <path d="M12 48 L48 48 L42 84 L18 84 Z" fill="#efeae0" />
            <rect x="10" y="45" width="40" height="7" rx="2" fill="#faf7f0" />
          </svg>
        </div>
      </div>

      {/* Bottom Shelf: Remaining Spines + Yearly Goal Frame + Candle + Cozy Cat */}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b-[10px] border-[#8c6443] pb-0.5">
        <div className="flex flex-wrap items-end gap-1.5">
          {finishedBooks.slice(4).map((book, idx) => (
            <button
              key={book.id}
              onClick={() => setSelectedBook(book)}
              title={`${book.title} — ${book.author}`}
              style={{
                backgroundColor: book.color,
                height: `${104 + (idx % 3) * 12}px`,
              }}
              className="flex w-8 items-center justify-center rounded-t-sm px-1 shadow-md transition hover:-translate-y-1.5"
            >
              <span
                className="truncate text-[9px] font-medium text-white/90"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                {book.title}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-end gap-5">
          {/* Framed Yearly Goal Counter */}
          <div className="mb-1 flex flex-col items-center rounded-md border-[5px] border-[#a87e4b] bg-[#faf4e8] px-4 py-2.5 text-[#2e241d] shadow-md">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
                <circle cx="32" cy="32" r={ringR} fill="none" stroke="#e5dccb" strokeWidth="4.5" />
                <circle
                  cx="32"
                  cy="32"
                  r={ringR}
                  fill="none"
                  stroke="#b5523b"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringC - (goalPct / 100) * ringC}
                />
              </svg>
              <span className="absolute font-serif text-lg font-bold">{finishedCount}</span>
            </div>
            <span className="mt-1 text-[9px] font-semibold text-[#6b5d4d]">
              of {yearlyGoal} in {new Date().getFullYear()}
            </span>
          </div>

          {/* Glowing Candle */}
          <svg viewBox="0 0 36 58" className="h-14 w-9 shrink-0" aria-hidden="true">
            <ellipse cx="18" cy="14" rx="12" ry="12" fill="#f7c873" opacity="0.22" />
            <path d="M18 6 Q23 14 18 19 Q13 14 18 6 Z" fill="#ffb84d" />
            <rect x="8" y="22" width="20" height="34" rx="2" fill="#f4efe4" />
            <rect x="8" y="34" width="20" height="10" fill="#c75b46" />
          </svg>

          {/* Cozy Black Cat */}
          <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0" aria-hidden="true">
            <ellipse cx="32" cy="46" rx="18" ry="16" fill="#232028" />
            <circle cx="32" cy="24" r="14" fill="#232028" />
            <polygon points="19,18 22,4 30,14" fill="#232028" />
            <polygon points="45,18 42,4 34,14" fill="#232028" />
            <circle cx="27" cy="23" r="2.2" fill="#f4d35e" />
            <circle cx="37" cy="23" r="2.2" fill="#f4d35e" />
            <path d="M48 48 Q60 44 56 32" stroke="#232028" strokeWidth="5" strokeLinecap="round" fill="none" />
          </svg>
        </div>
      </div>

      {/* Selected Book Quick Modal */}
      {selectedBook && (
        <div
          onClick={() => setSelectedBook(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 text-[#2e241d] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold">{selectedBook.title}</h3>
                <p className="text-xs text-[#7c7063]">{selectedBook.author}</p>
              </div>
              <button onClick={() => setSelectedBook(null)} className="rounded-lg p-1 hover:bg-black/5">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-[#5e564d]">
                <span>Page {selectedBook.currentPage} of {selectedBook.totalPages}</span>
                <span className="font-semibold text-[#588157]">
                  {Math.round((selectedBook.currentPage / Math.max(1, selectedBook.totalPages)) * 100)}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#e5dfd3]">
                <div
                  className="h-full rounded-full bg-[#588157] transition-all"
                  style={{ width: `${Math.round((selectedBook.currentPage / Math.max(1, selectedBook.totalPages)) * 100)}%` }}
                />
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => updatePage(selectedBook.id, -10)}
                  className="rounded-lg border border-[#d6cfc2] bg-white px-3 py-1 text-xs hover:border-[#588157]"
                >
                  −10 pg
                </button>
                <button
                  onClick={() => updatePage(selectedBook.id, 10)}
                  className="rounded-lg border border-[#d6cfc2] bg-white px-3 py-1 text-xs hover:border-[#588157]"
                >
                  +10 pg
                </button>
                <button
                  onClick={() => updatePage(selectedBook.id, 25)}
                  className="rounded-lg border border-[#d6cfc2] bg-white px-3 py-1 text-xs hover:border-[#588157]"
                >
                  +25 pg
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#e5dfd3] pt-3">
              <button
                onClick={() => deleteBook(selectedBook.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
              <button
                onClick={() => toggleFinished(selectedBook.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#344e41] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Check className="h-3.5 w-3.5" />
                {selectedBook.status === 'finished' ? 'Move to Reading' : 'Mark Finished'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}