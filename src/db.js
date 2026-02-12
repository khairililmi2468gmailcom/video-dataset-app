import { openDB } from 'idb';

const DB_NAME = 'RecorderDB';
const STORE_NAME = 'videos';

export const initDB = async () => {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    },
  });
};

export const saveRecording = async (blob, transcript, scriptText) => {
  const db = await initDB();
  return db.add(STORE_NAME, {
    blob,
    transcript, // What the computer heard
    scriptText, // What user intended to read
    createdAt: new Date(),
    fileName: `rec_${Date.now()}.mp4`
  });
};

export const getAllRecordings = async () => {
  const db = await initDB();
  return db.getAll(STORE_NAME);
};

export const deleteRecording = async (id) => {
  const db = await initDB();
  return db.delete(STORE_NAME, id);
};