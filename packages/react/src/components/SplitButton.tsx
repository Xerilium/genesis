import type { ReactNode } from "react";
import { Button } from "./Button";
import type { ButtonImportance, ButtonSize } from "./Button";
import { ChevronDownIcon } from "./icons";
import { MenuPopup, useMenu } from "./Menu";
import type { UseMenuOptions } from "./Menu";

export interface SplitButtonProps extends UseMenuOptions {
  /** Label of the main action. */
  children: ReactNode;
  /** Runs the main action. */
  onClick?: () => void;
  /** MenuItem children for the related actions. */
  menu: ReactNode;
  importance?: ButtonImportance;
  size?: ButtonSize;
  disabled?: boolean;
  /** Accessible name of the menu segment. Default "More options". */
  menuLabel?: string;
  className?: string;
}

export function SplitButton({
  children,
  onClick,
  menu,
  importance = "secondary",
  size,
  disabled,
  menuLabel = "More options",
  className,
  ...state
}: SplitButtonProps) {
  const m = useMenu(state);
  const { ref, ...trigger } = m.triggerProps;
  return (
    <div
      className={className ? `gen-split ${className}` : "gen-split"}
      role="group"
    >
      <Button
        importance={importance}
        size={size}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </Button>
      <Button
        {...trigger}
        ref={ref}
        presentation="icon"
        importance={importance}
        size={size}
        disabled={disabled}
        icon={<ChevronDownIcon />}
        aria-label={menuLabel}
      />
      {m.isOpen && (
        <MenuPopup
          id={m.id}
          label={menuLabel}
          popupRef={m.popupRef}
          setOpen={m.setOpen}
        >
          {menu}
        </MenuPopup>
      )}
    </div>
  );
}
