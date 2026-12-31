import type { HTMLAttributes, ReactNode } from "react";
import { Button } from "./Button";
import type { ButtonImportance, ButtonSize } from "./Button";
import { ChevronDownIcon } from "./icons";
import { MenuPopup, useMenu } from "./Menu";
import type { UseMenuOptions } from "./Menu";

// @req FR:component-split-button/props.set
export interface SplitButtonProps
  extends UseMenuOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "onClick" | "children"> {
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
}

// @req FR:component-split-button/props.@component
export function SplitButton({
  children,
  onClick,
  menu,
  importance = "secondary",
  size,
  disabled,
  menuLabel = "More options",
  className,
  open,
  defaultOpen,
  onOpenChange,
  ...rest
}: SplitButtonProps) {
  const m = useMenu({ open, defaultOpen, onOpenChange });
  const { ref, ...trigger } = m.triggerProps;
  return (
    <div
      {...rest}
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
