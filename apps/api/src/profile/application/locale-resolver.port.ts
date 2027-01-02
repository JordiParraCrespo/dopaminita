/**
 * Which language to write in to somebody who is not making a request, as the
 * worker that sends the emails does.
 */
export interface LocaleResolverPort {
  /**
   * What they saved, or else the language that was `spoken` when the email was
   * asked for, or else the deployment's own. Somebody without an account has
   * no `userId`, and nothing saved.
   */
  resolve(userId: string | null, spoken: string | null): Promise<string>;
}
