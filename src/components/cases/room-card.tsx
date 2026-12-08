"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Camera, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MovePhase } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";
import { useUiStore } from "@/stores/ui-store";

import type { CasePhoto, CaseRoom } from "./case-types";
import { PhotoThumb } from "./photo-thumb";

const PHASES: Array<{ phase: MovePhase; label: string }> = [
  { phase: "MOVE_IN", label: "Move-in" },
  { phase: "MOVE_OUT", label: "Move-out" },
];

export function RoomCard({
  caseId,
  room,
  photos,
}: {
  caseId: string;
  room: CaseRoom;
  photos: CasePhoto[];
}) {
  const queryClient = useQueryClient();
  const openUploadSheet = useUiStore((state) => state.openUploadSheet);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const remove = useMutation({
    mutationFn: () => apiFetch(`/api/rooms/${room.roomId}`, { method: "DELETE" }),
    meta: { successMessage: "Room removed. Its photos are kept as unassigned." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(caseId) });
    },
  });

  return (
    <Panel className="space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate font-heading text-base font-semibold">{room.name}</h3>
          {room.isReady ? (
            <StatusBadge label="Ready to compare" tone="success" icon={CircleCheck} />
          ) : null}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${room.name}`}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmingDelete(true)}>
              <Trash2 aria-hidden />
              Remove room
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {PHASES.map(({ phase, label }) => {
          const phasePhotos = photos.filter((photo) => photo.movePhase === phase);

          return (
            <div key={phase} className="space-y-2">
              <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">
                {label} · {phasePhotos.length}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {phasePhotos.slice(0, 5).map((photo) => (
                  <PhotoThumb key={photo.id} photo={photo} />
                ))}
                <button
                  type="button"
                  onClick={() =>
                    openUploadSheet({
                      target: { caseId, roomId: room.roomId, movePhase: phase },
                      label: `${room.name}, ${label.toLowerCase()} photos`,
                    })
                  }
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-teal/30 text-xs text-teal transition-colors hover:bg-lime/25 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  aria-label={`Add ${label.toLowerCase()} photos to ${room.name}`}
                >
                  <Camera className="size-5" aria-hidden />
                  Add
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title={`Remove ${room.name}?`}
        description="The room is removed. Its photos stay in your vault as unassigned photos you can put in another room."
        confirmLabel="Remove room"
        destructive
        onConfirm={() => remove.mutateAsync()}
      />
    </Panel>
  );
}
