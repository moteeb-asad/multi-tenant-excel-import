import Link from "next/link";

type ButtonLinkProps = {
  href: string;
  variant?: "primary" | "secondary";
  children: React.ReactNode;
};

const base =
  "inline-flex h-10 items-center rounded-md px-5 font-medium transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const variants = {
  primary: "bg-ink text-surface hover:bg-ink-hover active:bg-ink",
  secondary:
    "border border-line-strong bg-surface text-ink hover:bg-subtle active:bg-line",
};

export function ButtonLink({
  href,
  variant = "primary",
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={`${base} ${variants[variant]}`}>
      {children}
    </Link>
  );
}
