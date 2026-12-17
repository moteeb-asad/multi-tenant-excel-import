import { COMPANIES } from "../constants";

// `selected` restores the choice after a failed sign-in; the first company is the default.
export function CompanyPicker({ selected }: { selected?: string }) {
  return (
    <fieldset className="grid grid-cols-2 gap-2">
      <legend className="mb-1.5 text-[13px] font-medium">Company</legend>
      {COMPANIES.map((company, index) => (
        <div key={company}>
          <input
            type="radio"
            id={`company-${company}`}
            name="company"
            value={company}
            defaultChecked={selected ? selected === company : index === 0}
            className="peer sr-only"
          />
          <label
            htmlFor={`company-${company}`}
            className="flex h-10 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface font-medium text-muted transition-colors duration-100 hover:bg-subtle peer-checked:border-ink peer-checked:bg-subtle peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
          >
            {company}
          </label>
        </div>
      ))}
    </fieldset>
  );
}
