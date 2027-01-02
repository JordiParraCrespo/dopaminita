export interface FarewellRepositoryPort {
  /** Keeps it once, however many times it is told. */
  remember(ownerId: string): Promise<void>;
  /** When the account was deleted; null while it is there, and for one nobody ever had. */
  leftAt(ownerId: string): Promise<Date | null>;
}
