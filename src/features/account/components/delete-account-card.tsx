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

import { deleteAccount } from "../actions";

/** Deleting the account needs the email address typed out. */
export function DeleteAccountCard({
  email,
  disabled,
}: {
  email: string;
  disabled?: boolean;
}) {
  const [typed, setTyped] = useState("");
  const [isPending, startTransition] = useTransition();
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>
          {disabled
            ? "Turned off in the shared demo."
            : "Deletes your login and every household where you are the only member, with all their documents, photos and subscriptions. This cannot be undone."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog onOpenChange={() => setTyped("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={disabled}>
              <Trash2 aria-hidden /> Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Households you share keep their data; you just leave them. If
                you own a household that others use, make someone else the owner
                first. Download your data before you go if you want a copy.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm-email">
                Type <strong className="break-all">{email}</strong> to confirm
              </Label>
              <Input
                id="confirm-email"
                type="email"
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
                    const result = await deleteAccount(typed);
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
