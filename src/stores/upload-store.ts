import { create } from "zustand";

export type UploadStatus =
  | "queued"
  | "hashing"
  | "signing"
  | "uploading"
  | "finalizing"
  | "done"
  | "duplicate"
  | "error";

export type UploadTarget = {
  itemId?: string;
  caseId?: string;
  roomId?: string;
  movePhase?: "MOVE_IN" | "MOVE_OUT";
};

export type UploadEntry = {
  localId: string;
  file: File;
  target: UploadTarget;
  status: UploadStatus;
  progress: number;
  documentId?: string;
  error?: string;
};

type StatusPatch = { documentId?: string; error?: string };

type UploadState = {
  queue: UploadEntry[];
  enqueue: (files: File[], target?: UploadTarget) => string[];
  setProgress: (localId: string, progress: number) => void;
  setStatus: (localId: string, status: UploadStatus, patch?: StatusPatch) => void;
  remove: (localId: string) => void;
  retry: (localId: string) => void;
  clearDone: () => void;
};

function update(queue: UploadEntry[], localId: string, patch: Partial<UploadEntry>): UploadEntry[] {
  return queue.map((entry) => (entry.localId === localId ? { ...entry, ...patch } : entry));
}

export const useUploadStore = create<UploadState>()((set) => ({
  queue: [],

  enqueue: (files, target = {}) => {
    const entries = files.map<UploadEntry>((file) => ({
      localId: crypto.randomUUID(),
      file,
      target,
      status: "queued",
      progress: 0,
    }));
    set((state) => ({ queue: [...state.queue, ...entries] }));
    return entries.map((entry) => entry.localId);
  },

  setProgress: (localId, progress) =>
    set((state) => ({ queue: update(state.queue, localId, { progress }) })),

  setStatus: (localId, status, patch = {}) =>
    set((state) => ({ queue: update(state.queue, localId, { status, ...patch }) })),

  remove: (localId) =>
    set((state) => ({ queue: state.queue.filter((entry) => entry.localId !== localId) })),

  retry: (localId) =>
    set((state) => ({
      queue: update(state.queue, localId, { status: "queued", progress: 0, error: undefined }),
    })),

  clearDone: () =>
    set((state) => ({
      queue: state.queue.filter((entry) => entry.status !== "done" && entry.status !== "duplicate"),
    })),
}));
