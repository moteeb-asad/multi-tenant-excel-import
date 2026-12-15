type TextFieldProps = React.ComponentProps<"input"> & {
  id: string;
  label: string;
};

export function TextField({ id, label, ...props }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">
        {label}
      </label>
      <input
        id={id}
        className="h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-ink placeholder:text-muted focus-visible:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:bg-subtle"
        {...props}
      />
    </div>
  );
}
