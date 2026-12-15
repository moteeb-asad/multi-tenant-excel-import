type FileDropZoneProps = {
  disabled: boolean;
  onFileChosen: (file: File) => void;
};

export function FileDropZone({ disabled, onFileChosen }: FileDropZoneProps) {
  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file && !disabled) onFileChosen(file);
      }}
    >
      <input
        type="file"
        id="file"
        accept=".xlsx"
        disabled={disabled}
        className="peer sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFileChosen(file);
          event.target.value = "";
        }}
      />
      <label
        htmlFor="file"
        className="flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface text-center transition-colors duration-100 hover:bg-subtle peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
      >
        <span className="font-medium">Choose an .xlsx file</span>
        <span className="mt-1 text-muted">or drop it here</span>
      </label>
    </div>
  );
}
