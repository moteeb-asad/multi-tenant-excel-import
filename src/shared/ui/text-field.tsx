type TextFieldProps = React.ComponentProps<"input"> & {
  id: string;
  label: string;
  error?: string;
};

export function TextField({ id, label, error, ...props }: TextFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-ink placeholder:text-muted focus-visible:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:bg-subtle aria-invalid:border-red-700"
        {...props}
      />
      {error ? (
        <p id={errorId} className="mt-1 text-[13px] text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
