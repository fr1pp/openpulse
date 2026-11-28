import type { AuthUser } from "@openpulse/shared";
import { fullName } from "@openpulse/shared";
import { useNavigate } from "@tanstack/react-router";
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { usePreference } from "@ui-sdk/react/preferences";
import { toast } from "@ui-sdk/react/toast";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";

import { errorMessage } from "@/lib/api.ts";
import { initials } from "@/lib/format.ts";
import { useSignOut } from "@/lib/queries.ts";
import { colorScheme } from "@/lib/theme.ts";

import { Tip } from "./tip.tsx";

const SCHEMES = [
  { value: "system", label: "Match device", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

export function ThemeMenu() {
  const { value, resolved } = usePreference(colorScheme);
  const Icon = resolved === "dark" ? Moon : Sun;

  return (
    <Menu>
      <Tip label="Colour theme">
        <MenuTrigger aria-label="Colour theme" data-variant="ghost">
          <Icon aria-hidden="true" />
        </MenuTrigger>
      </Tip>
      <MenuContent align="end" sideOffset={6}>
        <MenuRadioGroup
          value={value}
          onValueChange={(next, details) =>
            colorScheme.set(next, { reason: "press", event: details.event })
          }
        >
          <MenuGroupLabel>Colour theme</MenuGroupLabel>
          {SCHEMES.map((scheme) => (
            <MenuRadioItem key={scheme.value} value={scheme.value}>
              <scheme.icon aria-hidden="true" className="size-4" />
              {scheme.label}
              <MenuItemIndicator className="ms-auto" />
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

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
      <MenuTrigger aria-label="Account" data-variant="ghost" className="rounded-full! px-0!">
        {/* Drawn by CSS: text inside the button would have to be part of its name (WCAG 2.5.3). */}
        <span
          data-initials={initials(user)}
          className="grid size-8 place-items-center rounded-full bg-accent text-xs font-bold text-accent-ink before:content-[attr(data-initials)]"
        />
      </MenuTrigger>
      <MenuContent align="end" sideOffset={6} className="min-w-52">
        <div className="px-2 py-1.5">
          <p className="text-sm font-semibold">{fullName(user)}</p>
          <p className="text-xs text-ink-2">
            {user.role === "clinician" ? user.email : "Patient portal"}
          </p>
        </div>
        <MenuSeparator />
        <MenuItem value="sign-out">
          <LogOut aria-hidden="true" className="size-4" />
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
