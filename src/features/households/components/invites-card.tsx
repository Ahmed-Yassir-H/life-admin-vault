"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Loader2, MailPlus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { ConfirmButton } from "@/components/confirm-button";
import { FormAlert } from "@/components/forms/form-alert";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROLE_LABELS } from "@/lib/domain/roles";
import { applyFieldErrors } from "@/lib/forms";
import { useAction } from "@/lib/use-action";
import type { HouseholdRole } from "@/types/db";

import { createInvite, revokeInvite } from "../actions";
import type { HouseholdOverview } from "../queries";
import { type InviteInput, type InviteValues, inviteSchema } from "../schema";

export function InvitesCard({
  invites,
  myRole,
}: {
  invites: HouseholdOverview["invites"];
  myRole: HouseholdRole;
}) {
  const { run, isPending: isRevoking } = useAction();
  const [created, setCreated] = useState<{
    link: string;
    email: string;
    emailed: boolean;
  }>();
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const roles =
    myRole === "owner"
      ? (["viewer", "member", "admin"] as const)
      : (["viewer", "member"] as const);

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<InviteValues, unknown, InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "member" },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    setCopied(false);
    startTransition(async () => {
      const result = await createInvite(values);
      if (result.ok && result.data) {
        setCreated(result.data);
        reset({ email: "", role: values.role });
      } else if (!result.ok) {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
      }
    });
  });

  async function copy(link: string) {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invite someone</CardTitle>
        <CardDescription>
          They join with the role you choose. Links work once, only for that
          email address, and expire after 7 days.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="invite-email" className="sr-only">
              Email address
            </FieldLabel>
            <Input
              id="invite-email"
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="name@example.com"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
            <FieldError errors={[errors.email]} />
          </Field>
          <div className="flex gap-2">
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-36" aria-label="Role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <MailPlus aria-hidden />
              )}
              Create invite
            </Button>
          </div>
        </form>
        <FormAlert message={formError} />

        {created && (
          <Alert role="status">
            <MailPlus />
            <AlertTitle>
              {created.emailed ? "Invite emailed to" : "Invite link for"}{" "}
              {created.email}
            </AlertTitle>
            <AlertDescription className="flex flex-col gap-2">
              <span>
                {created.emailed
                  ? "We emailed them the invite. You can also send the link yourself. "
                  : "Send this link to them. "}
                Copy it now: for security only a fingerprint of it is stored, so
                it cannot be shown again.
              </span>
              <div className="flex w-full gap-2">
                <Input
                  readOnly
                  value={created.link}
                  aria-label="Invite link"
                  className="font-mono text-xs"
                  onFocus={(e) => e.currentTarget.select()}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => copy(created.link)}
                >
                  {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {invites.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Waiting to be accepted</h3>
            <ul className="flex flex-col divide-y rounded-lg border">
              {invites.map((invite) => {
                const expired = new Date(invite.expires_at) < new Date();
                return (
                  <li
                    key={invite.id}
                    className="flex flex-wrap items-center gap-2 px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {invite.email}
                    </span>
                    <Badge variant="secondary">
                      {ROLE_LABELS[invite.role]}
                    </Badge>
                    {expired && <Badge variant="outline">Expired</Badge>}
                    <ConfirmButton
                      trigger={
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Revoke invite for ${invite.email}`}
                        >
                          <X aria-hidden /> Revoke
                        </Button>
                      }
                      title="Revoke this invite?"
                      description={`The link sent to ${invite.email} will stop working. You can invite them again later.`}
                      confirmLabel="Revoke invite"
                      isPending={isRevoking}
                      onConfirm={() => run(() => revokeInvite(invite.id))}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
