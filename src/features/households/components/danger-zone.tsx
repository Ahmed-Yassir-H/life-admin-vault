"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { deleteHousehold } from "../actions";

/** Owner only. Deleting needs the household's name typed out. */
export function DangerZone({ householdName }: { householdName: string }) {
  const [typed, setTyped] = useState("");
  const [isPending, startTransition] = useTransition();
  const matches = typed.trim() === householdName;

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Delete household</CardTitle>
        <CardDescription>
          Permanently deletes every document, photo and subscription in{" "}
          {householdName}, for everyone. This cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog onOpenChange={() => setTyped("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 aria-hidden /> Delete household
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {householdName}?</AlertDialogTitle>
              <AlertDialogDescription>
                All documents, photos, subscriptions, dependents and invites are
                deleted for every member. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm-name">
                Type <strong>{householdName}</strong> to confirm
              </Label>
              <Input
                id="confirm-name"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={!matches || isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await deleteHousehold(typed);
                    if (result && !result.ok) toast.error(result.error);
                  })
                }
              >
                {isPending && <Loader2 className="animate-spin" aria-hidden />}
                Delete forever
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
