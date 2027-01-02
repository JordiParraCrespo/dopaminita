/**
 * What a lock means, without the app around it: for a program that has neither
 * React nor a container, as the extension's service worker.
 */
export type { BlockEntity, LockEntity, RequestEntity } from './modules/locks/lock.entity';
export { toLock } from './modules/locks/lock.mapper';
