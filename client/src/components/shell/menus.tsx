import type { AuthUser } from "@openpulse/shared";
import { fullName } from "@openpulse/shared";
import { useNavigate } from "@tanstack/react-router";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { toast } from "@ui-sdk/react/toast";
import { LogOut } from "lucide-react";

import { errorMessage } from "@/lib/api.ts";
import { initials } from "@/lib/format.ts";
import { useSignOut } from "@/lib/queries.ts";

export function UserMenu({ user }: { user: AuthUser }) {
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <Menu
      onAction={async (action) => {
        if (action !== "sign-out") return;
        try {
          await signOut.mutateAsync();
          await navigate({ to: "/" });
        } catch (error) {
          toast.error("Couldn't sign out", { description: errorMessage(error) });
        }
      }}
    >
      <MenuTrigger aria-label="Account" data-variant="ghost" className="border-0 px-0">
        {/* Drawn by CSS: text inside the button would have to be part of its name (WCAG 2.5.3). */}
        <span
          data-initials={initials(user)}
          className="grid size-8 place-items-center rounded-box border-2 border-edge bg-main text-xs font-extrabold text-on-fill before:content-[attr(data-initials)]"
        />
      </MenuTrigger>
      <MenuContent align="end" sideOffset={6} className="min-w-52">
        <MenuGroup>
          <MenuGroupLabel className="text-xs">
            <span className="block text-sm font-semibold text-ink">{fullName(user)}</span>
            {user.role === "clinician" ? user.email : "Patient portal"}
          </MenuGroupLabel>
          <MenuSeparator />
          <MenuItem value="sign-out">
            <LogOut className="size-4" />
            Sign out
          </MenuItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}
