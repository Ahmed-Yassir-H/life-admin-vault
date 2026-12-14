"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Baby, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState } from "@/components/empty-state";
import { FormAlert } from "@/components/forms/form-alert";
import { PersonChip } from "@/components/person-chip";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PERSON_COLOR_CLASSES } from "@/features/documents/constants";
import { applyFieldErrors } from "@/lib/forms";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

import { addDependent, deleteDependent, updateDependent } from "../actions";
import type { HouseholdOverview } from "../queries";
import {
  type DependentInput,
  type DependentValues,
  dependentSchema,
  PERSON_COLORS,
} from "../schema";

type Dependent = HouseholdOverview["dependents"][number];

export function DependentsCard({
  dependents,
  canEdit,
  canDelete,
}: {
  dependents: Dependent[];
  canEdit: boolean;
  canDelete: boolean;
}) {
  const { run, isPending } = useAction();
  const [editing, setEditing] = useState<Dependent | "new" | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dependents</CardTitle>
        <CardDescription>
          Children and others without their own login, so you can manage their
          documents.
        </CardDescription>
        {canEdit && dependents.length > 0 && (
          <CardAction>
            <Button size="sm" onClick={() => setEditing("new")}>
              <Plus aria-hidden /> Add
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {dependents.length === 0 ? (
          <EmptyState
            icon={Baby}
            title="No dependents"
            description="Add a child or anyone else whose documents you look after."
            action={
              canEdit ? (
                <Button variant="outline" onClick={() => setEditing("new")}>
                  <Plus aria-hidden /> Add a dependent
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="flex flex-col divide-y">
            {dependents.map((person) => (
              <li
                key={person.id}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <PersonChip name={person.display_name} color={person.color} />
                  <p className="mt-1 text-sm text-muted-foreground">
                    {person.relationship ? `${person.relationship} · ` : ""}
                    {person.documentCount}{" "}
                    {person.documentCount === 1 ? "document" : "documents"}
                  </p>
                </div>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${person.display_name}`}
                    onClick={() => setEditing(person)}
                  >
                    <Pencil />
                  </Button>
                )}
                {canDelete && (
                  <ConfirmButton
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${person.display_name}`}
                      >
                        <Trash2 />
                      </Button>
                    }
                    title={`Remove ${person.display_name}?`}
                    description={
                      person.documentCount > 0
                        ? `${person.display_name} still has ${person.documentCount} ${person.documentCount === 1 ? "document" : "documents"}. Delete them, or move them to someone else first.`
                        : "They will be removed from the household."
                    }
                    confirmLabel="Remove"
                    isPending={isPending}
                    onConfirm={() => run(() => deleteDependent(person.id))}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? "Add a dependent" : "Edit dependent"}
            </DialogTitle>
            <DialogDescription>
              They will appear in “Belongs to” when you add documents.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <DependentForm
              person={editing === "new" ? null : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function DependentForm({
  person,
  onDone,
}: {
  person: Dependent | null;
  onDone: () => void;
}) {
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DependentValues, unknown, DependentInput>({
    resolver: zodResolver(dependentSchema),
    defaultValues: {
      displayName: person?.display_name ?? "",
      relationship: person?.relationship ?? "",
      color: (person?.color as DependentValues["color"]) ?? "emerald",
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    startTransition(async () => {
      const result = person
        ? await updateDependent(person.id, values)
        : await addDependent(values);
      if (result.ok) {
        toast.success(result.message ?? "Saved");
        onDone();
      } else {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormAlert message={formError} />
        <Field data-invalid={!!errors.displayName}>
          <FieldLabel htmlFor="displayName">Name</FieldLabel>
          <Input
            id="displayName"
            placeholder="e.g. Zoë"
            aria-invalid={!!errors.displayName}
            {...register("displayName")}
          />
          <FieldError errors={[errors.displayName]} />
        </Field>
        <Field data-invalid={!!errors.relationship}>
          <FieldLabel htmlFor="relationship">
            Relationship{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </FieldLabel>
          <Input
            id="relationship"
            placeholder="e.g. Daughter"
            aria-invalid={!!errors.relationship}
            {...register("relationship")}
          />
          <FieldError errors={[errors.relationship]} />
        </Field>
        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Colour</legend>
              <div className="flex flex-wrap gap-2">
                {PERSON_COLORS.map((color) => (
                  <label
                    key={color}
                    className={cn(
                      "cursor-pointer rounded-full p-0.5 ring-offset-2 ring-offset-background has-[:checked]:ring-2 has-[:checked]:ring-ring has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    )}
                  >
                    <input
                      type="radio"
                      name="color"
                      value={color}
                      checked={field.value === color}
                      onChange={() => field.onChange(color)}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        "block size-7 rounded-full",
                        PERSON_COLOR_CLASSES[color],
                      )}
                    />
                    <span className="sr-only">{color}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        />
        <Button type="submit" className="w-fit" disabled={isPending}>
          {isPending && <Loader2 className="animate-spin" aria-hidden />}
          {person ? "Save" : "Add"}
        </Button>
      </FieldGroup>
    </form>
  );
}
