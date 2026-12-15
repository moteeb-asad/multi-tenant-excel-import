type ButtonProps = React.ComponentProps<"button">;

export function Button({ className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex h-10 w-full items-center justify-center rounded-md bg-ink font-medium text-surface transition-colors duration-100 hover:bg-ink-hover active:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
