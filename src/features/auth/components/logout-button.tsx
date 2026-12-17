import { logout } from "../server/actions";

// Same look as a small secondary ButtonLink, but a form so it can run the
// logout action (a link cannot end a session safely).
export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-3 text-[13px] font-medium text-ink transition-colors duration-100 hover:bg-subtle active:bg-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Logout
      </button>
    </form>
  );
}
