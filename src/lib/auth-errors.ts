/** Polish message for passwords rejected because they leaked from other websites. */
export function passwordErrorMessage(error: { code?: string | undefined; message: string }): string {
  return error.code === "weak_password"
    ? "To hasło wyciekło kiedyś z innej strony albo jest zbyt proste. Wybierz inne."
    : error.message;
}
