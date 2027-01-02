/**
 * Says goodbye to the guardians of an account that is being deleted. They go
 * with it, so who they are is read before and they are told after.
 */
export interface FarewellPort {
  /** What it answers tells them: to be called once the account is gone. */
  prepare(ownerId: string): Promise<() => Promise<void>>;
}
