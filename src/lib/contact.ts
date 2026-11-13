let pending: Promise<string> | null = null;

/**
 * Fetches the contact email from `POST /api/contact`. Call it only from a
 * user action (a click), so the address never sits in the page for bots.
 * The first successful answer is reused for the rest of the visit.
 *
 * @returns The email address.
 * @throws {Error} When the request is refused or the address is not configured.
 */
export function getContactEmail(): Promise<string> {
  pending ??= fetch('/api/contact', { method: 'POST', headers: { 'X-Contact-Request': '1' } })
    .then(async (res) => {
      if (!res.ok) throw new Error(`contact ${res.status}`);
      const { email } = (await res.json()) as { email?: string };
      if (!email) throw new Error('contact: empty');
      return email;
    })
    .catch((error: unknown) => {
      pending = null; // allow a retry
      throw error;
    });
  return pending;
}
