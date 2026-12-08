"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

const SUGGESTED_ROOMS = ["Living room", "Kitchen", "Bedroom", "Bathroom", "Hallway"];

export function AddRoomDialog({ caseId, trigger }: { caseId: string; trigger: ReactNode }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const add = useMutation({
    mutationFn: (roomName: string) => apiFetch(`/api/cases/${caseId}/rooms`, { method: "POST", body: { name: roomName } }),
    meta: { successMessage: "Room added." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(caseId) });
      setName("");
      setOpen(false);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (add.isPending) return;
        setOpen(next);
        if (!next) setName("");
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) add.mutate(name.trim());
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>Add a room</DialogTitle>
            <DialogDescription>Photos are compared room by room, so add each room you photographed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="room-name">Room name</Label>
            <Input id="room-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoFocus />
            <ul className="flex flex-wrap gap-2 pt-1">
              {SUGGESTED_ROOMS.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    onClick={() => setName(suggestion)}
                    className="rounded-full border border-teal/20 bg-card px-3 py-1 text-xs transition-colors hover:bg-lime/30"
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-10 rounded-full px-5" disabled={add.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-10 rounded-full px-5" disabled={add.isPending || !name.trim()}>
              {add.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Add room
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
