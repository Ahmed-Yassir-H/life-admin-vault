"use client";

import { Crown, LogOut, MoreHorizontal, UserMinus } from "lucide-react";
import { useState } from "react";

import { ConfirmButton, ConfirmDialog } from "@/components/confirm-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROLE_LABELS } from "@/lib/domain/roles";
import { useAction } from "@/lib/use-action";
import type { HouseholdRole } from "@/types/db";

import {
  changeMemberRole,
  leaveHousehold,
  removeMember,
  transferOwnership,
} from "../actions";
import type { HouseholdOverview } from "../queries";
import { ASSIGNABLE_ROLES } from "../schema";

const ROLE_HELP: Record<HouseholdRole, string> = {
  owner: "Everything, including roles and deleting the household",
  admin: "Manage people and invites, plus everything a member can do",
  member: "Add and edit documents and subscriptions",
  viewer: "Can look, cannot change anything",
};

function initials(name: string) {
  const parts = name.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function MembersCard({
  members,
  myRole,
  myUserId,
}: {
  members: HouseholdOverview["members"];
  myRole: HouseholdRole;
  myUserId: string;
}) {
  const { run, isPending } = useAction();
  const [pending, setPending] = useState<{
    kind: "transfer" | "remove";
    userId: string;
    name: string;
  } | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Members</CardTitle>
        <CardDescription>People with their own login.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {members.map((member) => {
            const name =
              member.profile?.full_name ?? member.profile?.email ?? "Member";
            const isMe = member.user_id === myUserId;
            const iAmOwner = myRole === "owner";
            const canRemove =
              !isMe &&
              member.role !== "owner" &&
              (iAmOwner ||
                (myRole === "admin" &&
                  (member.role === "member" || member.role === "viewer")));

            return (
              <li
                key={member.user_id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Avatar className="size-9">
                  <AvatarFallback>{initials(name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {name}
                    {isMe && (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        (you)
                      </span>
                    )}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {member.profile?.email}
                  </p>
                </div>

                {iAmOwner && !isMe && member.role !== "owner" ? (
                  <Select
                    value={member.role}
                    onValueChange={(role) =>
                      run(() =>
                        changeMemberRole({ userId: member.user_id, role }),
                      )
                    }
                    disabled={isPending}
                  >
                    <SelectTrigger
                      className="w-32"
                      aria-label={`Role for ${name}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ASSIGNABLE_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {ROLE_LABELS[role]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge
                    variant={member.role === "owner" ? "default" : "secondary"}
                    title={ROLE_HELP[member.role]}
                  >
                    {member.role === "owner" && <Crown aria-hidden />}
                    {ROLE_LABELS[member.role]}
                  </Badge>
                )}

                {(canRemove || (iAmOwner && !isMe)) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`More actions for ${name}`}
                      >
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {iAmOwner && (
                        <DropdownMenuItem
                          onSelect={() =>
                            setPending({
                              kind: "transfer",
                              userId: member.user_id,
                              name,
                            })
                          }
                        >
                          <Crown aria-hidden /> Make owner
                        </DropdownMenuItem>
                      )}
                      {canRemove && (
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() =>
                            setPending({
                              kind: "remove",
                              userId: member.user_id,
                              name,
                            })
                          }
                        >
                          <UserMinus aria-hidden /> Remove
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}

                {isMe && member.role !== "owner" && (
                  <ConfirmButton
                    trigger={
                      <Button variant="outline" size="sm">
                        <LogOut aria-hidden /> Leave
                      </Button>
                    }
                    title="Leave this household?"
                    description="You will lose access to its documents and subscriptions. Someone will need to invite you again to come back."
                    confirmLabel="Leave household"
                    isPending={isPending}
                    onConfirm={() => run(() => leaveHousehold())}
                  />
                )}
              </li>
            );
          })}
        </ul>
        <ConfirmDialog
          open={pending !== null}
          onOpenChange={(open) => !open && setPending(null)}
          title={
            pending?.kind === "transfer"
              ? `Make ${pending.name} the owner?`
              : `Remove ${pending?.name ?? "this person"}?`
          }
          description={
            pending?.kind === "transfer"
              ? "They get full control, including deleting the household. You will become an admin. Only they can undo this."
              : "They lose access to this household straight away. Their documents stay in the household."
          }
          confirmLabel={
            pending?.kind === "transfer" ? "Transfer ownership" : "Remove"
          }
          destructive={pending?.kind !== "transfer"}
          onConfirm={() => {
            if (!pending) return;
            const { kind, userId } = pending;
            run(() =>
              kind === "transfer"
                ? transferOwnership(userId)
                : removeMember(userId),
            );
            setPending(null);
          }}
        />
        <dl className="mt-4 grid gap-1 border-t pt-4 text-xs text-muted-foreground sm:grid-cols-2">
          {(Object.keys(ROLE_HELP) as HouseholdRole[]).map((role) => (
            <div key={role}>
              <dt className="inline font-medium text-foreground">
                {ROLE_LABELS[role]}:
              </dt>{" "}
              <dd className="inline">{ROLE_HELP[role]}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
