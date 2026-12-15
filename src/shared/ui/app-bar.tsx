type AppBarProps = {
  left: React.ReactNode;
  right?: React.ReactNode;
};

export function AppBar({ left, right }: AppBarProps) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-6">
        <div className="flex items-center gap-3">{left}</div>
        {right}
      </div>
    </header>
  );
}
