// One row of in-page links at every width: on phones the first few links and a
// "More" menu with the rest; from 768 px every link fits in the row. No wrap,
// no sideways scrolling, no link cut mid-word. Works without JavaScript.
type Item = { href: string; label: string };

export default function InPageNav({ items, label, phoneCount = 3 }: { items: Item[]; label: string; phoneCount?: number }) {
  const first = items.slice(0, phoneCount);
  const rest = items.slice(phoneCount);
  const link = 'text-sm text-text-secondary hover:text-text-primary underline-offset-4 hover:underline whitespace-nowrap py-2';
  return (
    <nav aria-label={label} className="sticky top-[60px] z-40 bg-bg-primary/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Phones: first links + More */}
        <div className="flex md:hidden items-center gap-5">
          {first.map((item) => (
            <a key={item.href} href={item.href} className={link}>{item.label}</a>
          ))}
          {rest.length > 0 && (
            <details className="relative ml-auto">
              <summary className={`${link} cursor-pointer list-none`}>More</summary>
              <div className="absolute right-0 mt-1 flex flex-col min-w-[12rem] rounded-lg border border-border bg-bg-primary p-2 shadow-lg">
                {rest.map((item) => (
                  <a key={item.href} href={item.href} className={`${link} px-2`}>{item.label}</a>
                ))}
              </div>
            </details>
          )}
        </div>
        {/* 768 px and up: every link */}
        <div className="hidden md:flex items-center gap-6">
          {items.map((item) => (
            <a key={item.href} href={item.href} className={link}>{item.label}</a>
          ))}
        </div>
      </div>
    </nav>
  );
}
