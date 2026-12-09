import { Converter } from "@/features/convert/ui/converter";
import { ThemeToggle } from "@/features/convert/ui/theme-toggle";

export default function Home() {
  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[2.875rem] leading-none font-bold tracking-tight max-sm:text-4xl">FEED-ME</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">어떤 URL이든, Markdown으로.</p>
        </div>
        <ThemeToggle />
      </header>
      <Converter />
    </div>
  );
}
