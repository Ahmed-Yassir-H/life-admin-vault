"use client";

import { Check, ChevronsUpDown, Home, Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { switchHousehold } from "@/features/households/actions";
import { HouseholdForm } from "@/features/households/components/household-form";
import { ROLE_LABELS } from "@/lib/domain/roles";
import type { HouseholdRole } from "@/types/db";

export type HouseholdOption = { id: string; name: string; role: HouseholdRole };

export function HouseholdSwitcher({
  households,
  activeId,
  baseCurrency,
}: {
  households: HouseholdOption[];
  activeId: string;
  baseCurrency: string;
}) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const [creating, setCreating] = useState(false);
  const [isPending, startTransition] = useTransition();
  const active = households.find((h) => h.id === activeId) ?? households[0];

  function choose(id: string) {
    if (id === activeId) return;
    startTransition(async () => {
      const result = await switchHousehold(id);
      if (result.ok) {
        setOpenMobile(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent"
                aria-label={`Current household: ${active?.name}. Switch household`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Home className="size-4" aria-hidden />
                  )}
                </span>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{active?.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {active ? ROLE_LABELS[active.role] : ""}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" aria-hidden />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-(--radix-dropdown-menu-trigger-width) min-w-60"
              align="start"
              side={isMobile ? "bottom" : "right"}
            >
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Households
              </DropdownMenuLabel>
              {households.map((household) => (
                <DropdownMenuItem
                  key={household.id}
                  onSelect={() => choose(household.id)}
                >
                  <Home aria-hidden />
                  <span className="flex-1 truncate">{household.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {ROLE_LABELS[household.role]}
                  </span>
                  {household.id === activeId && (
                    <Check aria-label="Current household" />
                  )}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setCreating(true)}>
                <Plus aria-hidden /> Create a household
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a household</DialogTitle>
            <DialogDescription>
              For example a second home, or your parents&apos; paperwork. You
              will be its owner and can invite others.
            </DialogDescription>
          </DialogHeader>
          <HouseholdForm
            mode="create"
            defaultValues={{ name: "", baseCurrency }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
