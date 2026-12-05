import { cn } from "@/lib/cn";

export function Eyebrow({
  children,
  center,
  dark,
}: {
  children: React.ReactNode;
  center?: boolean;
  dark?: boolean;
}) {
  return (
    <span
      className={cn(
        "mb-4 inline-flex items-center gap-3 text-[0.78rem] font-semibold tracking-[0.18em] uppercase",
        dark ? "text-gold-300" : "text-gold-700",
        "before:h-px before:w-7 before:content-['']",
        dark ? "before:bg-gold-300" : "before:bg-gold-500",
        center && [
          "after:h-px after:w-7 after:content-['']",
          dark ? "after:bg-gold-300" : "after:bg-gold-500",
        ],
      )}
    >
      {children}
    </span>
  );
}

/** Tiêu đề section (eyebrow + H2 + mô tả). Trường trống thì không render. */
export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  if (!eyebrow && !title && !description) return null;
  return (
    <div className="mx-auto mb-12 max-w-[680px] text-center">
      {eyebrow && <Eyebrow center>{eyebrow}</Eyebrow>}
      {title && <h2>{title}</h2>}
      {description && <p className="mt-4 text-lead text-brown-600">{description}</p>}
    </div>
  );
}
