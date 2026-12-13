import * as React from "react";
import { LogIn, Plus, RefreshCw, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import type { OrganizationRecord } from "./platformTypes";

interface OrganizationsTabProps {
  user: { email?: string | null } | null;
  signingIn: boolean;
  onSignIn: () => void;
  loadingConsole: boolean;
  onRefresh: () => void;
  newOrgName: string;
  onNewOrgNameChange: (val: string) => void;
  creatingOrg: boolean;
  onCreateOrganization: (e: React.FormEvent) => void;
  orgs: OrganizationRecord[];
  inviteEmails: Record<string, string>;
  onInviteEmailChange: (orgId: string, val: string) => void;
  inviteRoles: Record<string, "admin" | "operator" | "member">;
  onInviteRoleChange: (
    orgId: string,
    role: "admin" | "operator" | "member"
  ) => void;
  invitingOrgId: string | null;
  onInviteMember: (orgId: string, e: React.FormEvent) => void;
  onChangeMemberRole: (
    orgId: string,
    memberId: string,
    role: "admin" | "operator" | "member"
  ) => void;
  onRemoveMember: (orgId: string, memberId: string) => void;
}

export function OrganizationsTab({
  user,
  signingIn,
  onSignIn,
  loadingConsole,
  onRefresh,
  newOrgName,
  onNewOrgNameChange,
  creatingOrg,
  onCreateOrganization,
  orgs,
  inviteEmails,
  onInviteEmailChange,
  inviteRoles,
  onInviteRoleChange,
  invitingOrgId,
  onInviteMember,
  onChangeMemberRole,
  onRemoveMember,
}: OrganizationsTabProps) {
  return (
    <section id="orgs">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#CDD3E0] dark:border-white/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
              Multi-Seat Collaboration · RBAC
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              Team Workspaces &amp; Organization Access
            </h2>
            <p className="mt-1.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              Create team workspaces, invite engineers or operators by email,
              and manage Admin, Operator, and Member permissions.
            </p>
          </div>
          {user && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={loadingConsole}
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  loadingConsole && "animate-spin"
                )}
              />
              <span>Refresh</span>
            </Button>
          )}
        </div>

        {!user ? (
          <div className="mt-8 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-10 text-center">
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              Team Access
            </p>
            <h3 className="mt-2 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              Sign in to manage Team Workspaces
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              Pending organization invitations matching your verified Google email
              activate automatically upon sign-in.
            </p>
            <Button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="mt-6"
            >
              <LogIn className="h-4 w-4" />
              <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <form
                onSubmit={onCreateOrganization}
                className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 space-y-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                    New Workspace
                  </p>
                  <h3 className="mt-1 font-display text-lg font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Create Organization
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Establish a shared workspace for your engineering team,
                  enterprise pilot, or operations desk.
                </p>
                <div>
                  <label
                    htmlFor="org-name"
                    className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                  >
                    Organization Name
                  </label>
                  <input
                    id="org-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={newOrgName}
                    onChange={(e) => onNewOrgNameChange(e.target.value)}
                    placeholder="e.g., WurieGroup Operations"
                    className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={creatingOrg}
                  className="w-full"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {creatingOrg ? "Creating..." : "Create Workspace"}
                  </span>
                </Button>
              </form>
            </div>

            <div className="space-y-6 lg:col-span-8">
              {orgs.length === 0 ? (
                <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-8 text-center text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  You are not part of any team workspace yet. Create one on the
                  left or ask a teammate to invite{" "}
                  <span className="font-mono text-[#0F1420] dark:text-[#F4F6FA]">
                    {user.email}
                  </span>
                  .
                </div>
              ) : (
                orgs.map((org) => {
                  const canAdmin = org.myRole === "admin";
                  return (
                    <div
                      key={org.id}
                      className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6"
                    >
                      <div className="flex flex-col justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-4 sm:flex-row sm:items-center">
                        <div>
                          <h3 className="font-display text-lg font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                            {org.name}
                          </h3>
                          <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                            {org.slug} · {org.plan} ·{" "}
                            {org.monthlyQuotaTokens.toLocaleString()} tok/mo ·
                            Your role:{" "}
                            <span className="text-[#2836D8] dark:text-[#5B76FF]">
                              {org.myRole}
                            </span>
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                          {org.members.length}{" "}
                          {org.members.length === 1 ? "seat" : "seats"}
                        </span>
                      </div>

                      {canAdmin && (
                        <form
                          onSubmit={(e) => onInviteMember(org.id, e)}
                          className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
                        >
                          <input
                            type="email"
                            required
                            value={inviteEmails[org.id] || ""}
                            onChange={(e) =>
                              onInviteEmailChange(org.id, e.target.value)
                            }
                            placeholder="teammate@company.com"
                            aria-label={`Invite email to ${org.name}`}
                            className="flex-1 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                          />
                          <select
                            value={inviteRoles[org.id] || "member"}
                            aria-label={`Role for invited member in ${org.name}`}
                            onChange={(e) =>
                              onInviteRoleChange(
                                org.id,
                                e.target.value as
                                  | "admin"
                                  | "operator"
                                  | "member"
                              )
                            }
                            className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                          >
                            <option value="member">Member</option>
                            <option value="operator">Operator</option>
                            <option value="admin">Admin</option>
                          </select>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={invitingOrgId === org.id}
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>
                              {invitingOrgId === org.id
                                ? "Inviting..."
                                : "Invite Seat"}
                            </span>
                          </Button>
                        </form>
                      )}

                      <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10">
                        {org.members.map((member) => {
                          const isOwner = member.userUid === org.ownerUid;
                          return (
                            <div
                              key={member.id}
                              className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                                  {member.displayName || member.email}
                                </p>
                                <p className="truncate font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                                  {member.email} · {member.status}
                                  {isOwner ? " · owner" : ""}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {canAdmin && !isOwner ? (
                                  <>
                                    <select
                                      value={member.role}
                                      aria-label={`Role for ${member.email}`}
                                      onChange={(e) =>
                                        onChangeMemberRole(
                                          org.id,
                                          member.id,
                                          e.target.value as
                                            | "admin"
                                            | "operator"
                                            | "member"
                                        )
                                      }
                                      className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-2.5 py-1.5 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                                    >
                                      <option value="member">Member</option>
                                      <option value="operator">Operator</option>
                                      <option value="admin">Admin</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRemoveMember(org.id, member.id)
                                      }
                                      aria-label={`Remove ${member.email}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#6B7280] hover:text-rose-500 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <span className="font-mono text-xs text-[#6B7280] dark:text-[#7B8498]">
                                    {member.role}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
