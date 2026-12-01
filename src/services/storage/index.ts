import { LocalStorageAdapter } from './LocalStorageAdapter';
import type { StorageAdapter } from './StorageAdapter';

export type { StorageAdapter } from './StorageAdapter';
export { backupFileName, createEmptyData, parseBackup, serializeBackup } from './backup';

export const storage: StorageAdapter = new LocalStorageAdapter();
