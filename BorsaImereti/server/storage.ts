// Storage interface for Borsa İmereti
// This app uses Firebase Realtime Database directly from the client
// so traditional storage patterns are not needed

export interface IStorage {
  // Firebase handles all storage operations
}

export class MemStorage implements IStorage {
  constructor() {}
}

export const storage = new MemStorage();
