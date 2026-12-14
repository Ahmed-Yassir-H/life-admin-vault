import { Clock, Link2Off, MailQuestion, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AcceptInviteButton } from "@/features/households/components/accept-invite-button";
import { SwitchAccountButton } from "@/features/households/components/switch-account-button";
import { inviteTokenSchema } from "@/features/households/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/domain/dates";
import { ROLE_LABELS } from "@/lib/domain/roles";
import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Household invite",
  robots: { index: false, follow: false },
  // The secret token is in this page's URL: never send it to other sites.
  referrer: "no-referrer",
};

/**
 * Public page behind an invite link. Anyone with the link may SEE who invited
 * them (they may not have an account yet); joining needs a login with the
 * invited email, which the database checks in accept_invite().
 */
export default async function InvitePage({
  params,
}: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const valid = inviteTokenSchema.safeParse(token);

  if (!valid.success) {
    return (
      <Shell>
        <Problem
          icon={Link2Off}
          title="This invite link is not valid"
          text="Check that you copied the whole link, or ask for a new invite."
        />
      </Shell>
    );
  }

  const supabase = await createClient();
  const [{ data }, user] = await Promise.all([
    supabase.rpc("get_invite_preview", { p_token: valid.data }),
    getCurrentUser(),
  ]);
  const invite = data?.[0];

  if (!invite || invite.status === "revoked") {
    return (
      <Shell>
        <Problem
          icon={Link2Off}
          title="This invite link is no longer valid"
          text="It may have been cancelled. Ask the person who invited you for a new one."
        />
      </Shell>
    );
  }
  if (invite.status === "accepted") {
    return (
      <Shell>
        <Problem
          icon={Users}
          title="This invite has already been used"
          text="If it was you, open your dashboard. Otherwise ask for a new invite."
          action={
            <Button asChild>
              <Link href={routes.dashboard}>Go to dashboard</Link>
            </Button>
          }
        />
      </Shell>
    );
  }
  if (invite.status === "expired") {
    return (
      <Shell>
        <Problem
          icon={Clock}
          title="This invite has expired"
          text={`It expired on ${formatDate(invite.expires_at.slice(0, 10))}. Ask ${invite.invited_by_name} for a new one.`}
        />
      </Shell>
    );
  }

  const here = `/invite/${valid.data}`;
  const role = ROLE_LABELS[invite.role].toLowerCase();

  return (
    <Shell>
      <Card className="w-full max-w-md">
        <CardHeader>
          <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="size-5 text-primary" aria-hidden />
          </span>
          <CardTitle className="text-xl">
            {user && invite.is_inviter
              ? `Your invite to ${invite.household_name}`
              : `Join ${invite.household_name}`}
          </CardTitle>
          <CardDescription>
            {user && invite.is_inviter ? "You" : invite.invited_by_name} invited{" "}
            {user && invite.is_inviter ? "someone" : "you"} to join as{" "}
            {role === "admin" ? "an" : "a"} <strong>{role}</strong>. The invite
            is for <strong>{invite.email_hint}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {user && invite.is_inviter ? (
            // The inviter opened their own link (same browser, same login).
            <Notice
              title="This is the invite you created"
              action={
                <Button asChild variant="outline">
                  <Link href={routes.household}>Back to your household</Link>
                </Button>
              }
            >
              Send this link to the person you invited ({invite.email_hint}). It
              only works when they open it signed in with that email. To try it
              yourself, use a private window or another browser.
            </Notice>
          ) : user && invite.is_for_me === false ? (
            // Signed in, but with a different email than the invite.
            <Notice
              title="This invite is for a different email"
              action={<SwitchAccountButton returnTo={here} />}
            >
              You are signed in as <strong>{user.email}</strong>, but the invite
              was sent to <strong>{invite.email_hint}</strong>. Sign out and
              continue with the invited email. If the address on the invite is
              wrong, ask {invite.invited_by_name} to revoke it and send a new
              one.
            </Notice>
          ) : user ? (
            <>
              <p className="text-sm text-muted-foreground">
                Signed in as <strong>{user.email}</strong>.
              </p>
              <AcceptInviteButton
                token={valid.data}
                householdName={invite.household_name}
              />
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Sign in or create a free account with the invited email address,
                then come back here to join.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild>
                  <Link
                    href={`${routes.signup}?next=${encodeURIComponent(here)}`}
                  >
                    Create an account
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link
                    href={`${routes.login}?next=${encodeURIComponent(here)}`}
                  >
                    I already have an account
                  </Link>
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Logo />
      {children}
    </main>
  );
}

function Notice({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
    >
      <div>
        <p className="mb-1 font-medium">{title}</p>
        {/* Plain block (not flex) so bold words stay inside the sentence. */}
        <p className="text-muted-foreground">{children}</p>
      </div>
      <div>{action}</div>
    </div>
  );
}

function Problem({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: typeof MailQuestion;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <Card className="w-full max-w-md text-center">
      <CardHeader className="items-center">
        <span className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
          <Icon className="size-5 text-muted-foreground" aria-hidden />
        </span>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{text}</CardDescription>
      </CardHeader>
      {action && (
        <CardContent className="flex justify-center">{action}</CardContent>
      )}
    </Card>
  );
}
