import Link from "next/link";

/** Every screen, one click from every other screen.
 *
 * Four links and a wordmark. There is no menu to open first, because a menu
 * is a click spent finding out what the clicks are.
 */
export default function AppNav() {
  return (
    <header className="bg-background/80 sticky top-0 z-30 border-b backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-1 px-4 py-2">
        <Link href="/" className="mr-3 font-semibold tracking-tight">
          Muzzi
        </Link>
        {[
          { href: "/review", label: "Review" },
          { href: "/jobs", label: "Runs" },
          { href: "/settings", label: "Settings" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="text-muted-foreground hover:text-foreground hover:bg-accent rounded-md px-2.5 py-1.5 text-sm"
          >
            {item.label}
          </Link>
        ))}
        <kbd className="text-muted-foreground ml-auto hidden rounded border px-1.5 py-0.5 font-mono text-[0.625rem] sm:block">
          ctrl K
        </kbd>
      </nav>
    </header>
  );
}
