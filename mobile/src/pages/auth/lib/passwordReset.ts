// bcrypt accepte au maximum 72 octets UTF-8 côté serveur.
export function passwordResetError(password: string, confirmation: string): string {
  const bytes = Array.from(password).reduce((size, char) => {
    const code = char.codePointAt(0) ?? 0
    return size + (code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4)
  }, 0)
  if (password.length < 8 || bytes > 72) {
    return 'Mot de passe : 8 caractères minimum et 72 octets maximum.'
  }
  if (password !== confirmation) return 'Les deux mots de passe ne correspondent pas.'
  return ''
}
