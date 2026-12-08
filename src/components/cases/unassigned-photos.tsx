"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MovePhase } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { CasePhoto, CaseRoom } from "./case-types";
import { PhotoThumb } from "./photo-thumb";

function AssignDialog({
  caseId,
  photo,
  rooms,
  onClose,
}: {
  caseId: string;
  photo: CasePhoto;
  rooms: CaseRoom[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [roomId, setRoomId] = useState(rooms[0]?.roomId ?? "");
  const [phase, setPhase] = useState<MovePhase>("MOVE_IN");

  const assign = useMutation({
    mutationFn: () => apiFetch("/api/photos/assign", { method: "POST", body: { documentId: photo.id, roomId, phase } }),
    meta: { successMessage: "Photo assigned." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(caseId) });
      onClose();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !assign.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign this photo</DialogTitle>
          <DialogDescription className="break-all">{photo.originalFilename}</DialogDescription>
        </DialogHeader>
        <PhotoThumb photo={photo} className="mx-auto w-40" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select value={roomId} onValueChange={setRoomId}>
            <SelectTrigger className="h-10 w-full rounded-full" aria-label="Room">
              <SelectValue placeholder="Choose a room" />
            </SelectTrigger>
            <SelectContent>
              {rooms.map((room) => (
                <SelectItem key={room.roomId} value={room.roomId}>
                  {room.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={phase} onValueChange={(value) => setPhase(value as MovePhase)}>
            <SelectTrigger className="h-10 w-full rounded-full" aria-label="Move-in or move-out">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MOVE_IN">Move-in</SelectItem>
              <SelectItem value="MOVE_OUT">Move-out</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-10 rounded-full px-5" disabled={assign.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button className="h-10 rounded-full px-5" disabled={!roomId || assign.isPending} onClick={() => assign.mutate()}>
            {assign.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Assign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UnassignedPhotos({
  caseId,
  photos,
  rooms,
}: {
  caseId: string;
  photos: CasePhoto[];
  rooms: CaseRoom[];
}) {
  const [selected, setSelected] = useState<CasePhoto | null>(null);
  if (photos.length === 0) return null;

  return (
    <Panel className="space-y-3 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold">Unassigned photos</h2>
        <p className="text-sm text-muted-foreground">
          {rooms.length === 0
            ? "Add a room first, then put each photo in the right room."
            : "Choose a photo to put it in a room and mark it move-in or move-out."}
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
        {photos.map((photo) => (
          <li key={photo.id} className="space-y-1.5">
            <PhotoThumb photo={photo} />
            <Button
              variant="outline"
              size="sm"
              className="w-full rounded-full"
              disabled={rooms.length === 0}
              onClick={() => setSelected(photo)}
            >
              Assign
            </Button>
          </li>
        ))}
      </ul>
      {selected ? <AssignDialog key={selected.id} caseId={caseId} photo={selected} rooms={rooms} onClose={() => setSelected(null)} /> : null}
    </Panel>
  );
}
