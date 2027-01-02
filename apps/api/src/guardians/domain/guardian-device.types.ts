/** A browser that is set up as a guardian. */
export interface GuardianDevice {
  id: string;
  guardianId: string;
  /** `Safari on iPhone`, for the owner to tell one from another. */
  label: string;
  hasPush: boolean;
  lastSeenAt: Date;
  /** Whether it came back with its cookie since it accepted. */
  hasArrived: boolean;
}

/** Where a browser's notifications go. */
export interface PushTarget {
  deviceId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}
