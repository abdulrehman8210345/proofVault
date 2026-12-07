import { create } from "zustand";

import type { AskScope } from "@/lib/validators/ask.schema";

import type { UploadTarget } from "./upload-store";

export type UploadSheetTarget = { target: UploadTarget; label: string };

type UiState = {
  uploadSheetOpen: boolean;
  uploadSheetTarget: UploadSheetTarget | null;
  askScope: AskScope;
  chatOpen: boolean;
  chatSessionId: string | null;
  setChatOpen: (open: boolean) => void;
  setChatSessionId: (id: string | null) => void;
  openChat: (scope?: AskScope) => void;
  setUploadSheetOpen: (open: boolean) => void;
  openUploadSheet: (target?: UploadSheetTarget) => void;
  setAskScope: (scope: AskScope) => void;
};

export const useUiStore = create<UiState>()((set) => ({
  uploadSheetOpen: false,
  uploadSheetTarget: null,
  askScope: { type: "ALL" },
  chatOpen: false,
  chatSessionId: null,
  setChatOpen: (chatOpen) => set({ chatOpen }),
  setChatSessionId: (chatSessionId) => set({ chatSessionId }),
  openChat: (scope) => set(scope ? { chatOpen: true, askScope: scope, chatSessionId: null } : { chatOpen: true }),
  setUploadSheetOpen: (uploadSheetOpen) =>
    set(uploadSheetOpen ? { uploadSheetOpen } : { uploadSheetOpen, uploadSheetTarget: null }),
  openUploadSheet: (target) => set({ uploadSheetOpen: true, uploadSheetTarget: target ?? null }),
  setAskScope: (askScope) => set({ askScope }),
}));
