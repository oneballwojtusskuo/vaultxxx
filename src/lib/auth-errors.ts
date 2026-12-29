/** Polish message for passwords rejected because they leaked from other websites. */
export function passwordErrorMessage(error: { code?: string | undefined; message: string }): string {
  return error.code === "weak_password"
    ? "To hasło wyciekło kiedyś z innej strony albo jest zbyt proste. Wybierz inne."
    : error.message;
}

/** Uses only the signup response; never looks up or exposes account records. */
export function signupNeedsRecovery(
  error: { code?: string | undefined; message: string } | null,
  user: { identities?: unknown[] | undefined } | null,
): boolean {
  if (error) {
    return error.code === "user_already_exists" || error.code === "email_exists" ||
      /user already registered|email already (?:exists|registered)/i.test(error.message);
  }
  return user?.identities?.length === 0;
}
