import Link from "next/link";

type ButtonLinkProps = {
  href: string;
  variant?: "primary" | "secondary";
  size?: "md" | "sm";
  children: React.ReactNode;
};

const base =
  "inline-flex items-center rounded-md font-medium transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const sizes = {
  md: "h-10 px-5",
  sm: "h-8 px-3 text-[13px]",
};

const variants = {
  primary: "bg-ink text-surface hover:bg-ink-hover active:bg-ink",
  secondary:
    "border border-line-strong bg-surface text-ink hover:bg-subtle active:bg-line",
};

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={`${base} ${sizes[size]} ${variants[variant]}`}>
      {children}
    </Link>
  );
}
