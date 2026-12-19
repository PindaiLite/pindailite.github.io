import Dexie, { type Table } from 'dexie';
import type { DocumentRecord } from '../types';

class ScanLiteDB extends Dexie {
  documents!: Table<DocumentRecord, string>;
  constructor() {
    super('scanlite-local');
    this.version(1).stores({
      documents: 'id, name, createdAt, updatedAt'
    });
  }
}
export const db = new ScanLiteDB();