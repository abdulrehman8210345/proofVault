import { create } from "zustand";

import type { AskScope } from "@/lib/validators/ask.schema";

type UiState = {
  uploadSheetOpen: boolean;
  askScope: AskScope;
  setUploadSheetOpen: (open: boolean) => void;
  setAskScope: (scope: AskScope) => void;
};

export const useUiStore = create<UiState>()((set) => ({
  uploadSheetOpen: false,
  askScope: { type: "ALL" },
  setUploadSheetOpen: (uploadSheetOpen) => set({ uploadSheetOpen }),
  setAskScope: (askScope) => set({ askScope }),
}));
