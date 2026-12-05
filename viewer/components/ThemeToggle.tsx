'use client';
export default function ThemeToggle() {
  const flip = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.theme = next;
  };
  return (
    <button onClick={flip} className="rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:text-ink">
      <span className="dark:hidden">Dark mode</span><span className="hidden dark:inline">Light mode</span>
    </button>
  );
}
