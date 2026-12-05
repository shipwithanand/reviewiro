/** Messages for ?error= on the sign-in page, in plain words. */
export function signInErrorMessage(code: string | undefined): string | null {
  switch (code) {
    case "link":
      return "That sign-in link has expired or was already used. Send yourself a new one below.";
    case "google":
      return "Google sign-in didn't finish. Please try again, or use your email instead.";
    case "not_set_up":
      return "Sign-in isn't switched on yet. Please try again soon.";
    default:
      return null;
  }
}
