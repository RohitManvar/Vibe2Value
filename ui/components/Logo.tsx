import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <svg viewBox="0 0 30 20" className="h-5" aria-hidden>
        <circle cx="10" cy="10" r="9" fill="var(--fit)" />
        <circle cx="20" cy="10" r="9" fill="var(--sales)" fillOpacity=".88" />
      </svg>
      Vibe2Value
    </Link>
  );
}
