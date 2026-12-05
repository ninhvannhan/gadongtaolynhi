export function Breadcrumb({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Đường dẫn" className="py-5 text-sm text-gray-500">
      <ol className="flex flex-wrap gap-1.5">
        {items.map((it, i) => (
          <li key={it.name} className="flex gap-1.5">
            {i > 0 && (
              <span aria-hidden className="text-gray-300">
                ›
              </span>
            )}
            {it.href ? (
              <a
                href={it.href}
                className="text-brown-600 no-underline hover:text-bordeaux-700 hover:underline"
              >
                {it.name}
              </a>
            ) : (
              <span aria-current="page">{it.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
