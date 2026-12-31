import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  Ref,
} from "react";
import { CheckIcon } from "./icons";
import { cx } from "./cx";

const MenuContext = createContext<{ close: () => void }>({ close: () => {} });

// @req FR:component-menu/props.trigger
export interface MenuTriggerProps {
  ref: Ref<HTMLButtonElement>;
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface UseMenuOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const ITEMS = "[role^='menuitem']:not([aria-disabled='true'])";

/** Open state, trigger wiring, and keyboard behavior shared by Menu and SplitButton. */
export function useMenu({ open, defaultOpen, onOpenChange }: UseMenuOptions) {
  const [inner, setInner] = useState(defaultOpen ?? false);
  const isOpen = open ?? inner;
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLUListElement>(null);
  const focusOnOpen = useRef<"first" | "last" | null>(null);

  const setOpen = useCallback(
    (next: boolean, refocus = false) => {
      if (open === undefined) setInner(next);
      onOpenChange?.(next);
      if (!next && refocus) triggerRef.current?.focus();
    },
    [open, onOpenChange],
  );

  useEffect(() => {
    if (!isOpen || !focusOnOpen.current) return;
    const items = popupRef.current?.querySelectorAll<HTMLElement>(ITEMS);
    const el =
      focusOnOpen.current === "last" ? items?.[items.length - 1] : items?.[0];
    focusOnOpen.current = null;
    el?.focus();
  }, [isOpen]);

  // @req FR:component-menu/access.outside
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (popupRef.current?.contains(t) || triggerRef.current?.contains(t))
        return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [isOpen, setOpen]);

  // @req FR:component-menu/access.trigger
  // @req FR:component-menu/access.opening
  const triggerProps: MenuTriggerProps = {
    ref: triggerRef,
    "aria-haspopup": "menu",
    "aria-expanded": isOpen,
    "aria-controls": id,
    onClick: () => {
      if (!isOpen) focusOnOpen.current = "first";
      setOpen(!isOpen);
    },
    onKeyDown: (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        focusOnOpen.current = e.key === "ArrowDown" ? "first" : "last";
        if (isOpen) {
          const items = popupRef.current?.querySelectorAll<HTMLElement>(ITEMS);
          (e.key === "ArrowDown"
            ? items?.[0]
            : items?.[items.length - 1]
          )?.focus();
          focusOnOpen.current = null;
        } else setOpen(true);
      } else if (e.key === "Escape" && isOpen) {
        setOpen(false, true);
      }
    },
  };

  return { isOpen, id, popupRef, triggerProps, setOpen };
}

export interface MenuPopupProps {
  id: string;
  label: string;
  popupRef: Ref<HTMLUListElement>;
  setOpen: (open: boolean, refocus?: boolean) => void;
  /** Blur the page behind the menu where overlap adds context. */
  glass?: boolean;
  children?: ReactNode;
}

/** The open menu surface. Rendered only while open. */
export function MenuPopup({
  id,
  label,
  popupRef,
  setOpen,
  glass,
  children,
}: MenuPopupProps) {
  // @req FR:component-menu/access.keys
  // @req FR:component-menu/access.close
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(ITEMS),
    );
    const i = items.indexOf(document.activeElement as HTMLElement);
    const move = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") move(i + 1);
    else if (e.key === "ArrowUp") move(i - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(-1);
    else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false, true);
    } else if (e.key === "Tab") setOpen(false);
  };
  return (
    <MenuContext.Provider value={{ close: () => setOpen(false, true) }}>
      <ul
        id={id}
        ref={popupRef}
        role="menu"
        aria-label={label}
        className={cx("gen-menu", glass && "gen-menu--glass")}
        onKeyDown={onKeyDown}
      >
        {children}
      </ul>
    </MenuContext.Provider>
  );
}

// @req FR:component-menu/props.menu
export interface MenuProps
  extends UseMenuOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Accessible name of the menu. */
  label: string;
  /** Renders the trigger; spread the given props onto a Button. */
  trigger: (props: MenuTriggerProps) => ReactNode;
  glass?: boolean;
  children?: ReactNode;
}

// @req FR:component-menu/props.@component
export function Menu({
  label,
  trigger,
  glass,
  children,
  className,
  open,
  defaultOpen,
  onOpenChange,
  ...rest
}: MenuProps) {
  const m = useMenu({ open, defaultOpen, onOpenChange });
  return (
    <div {...rest} className={cx("gen-menu-host", className)}>
      {trigger(m.triggerProps)}
      {m.isOpen && (
        <MenuPopup
          id={m.id}
          label={label}
          popupRef={m.popupRef}
          setOpen={m.setOpen}
          glass={glass}
        >
          {children}
        </MenuPopup>
      )}
    </div>
  );
}

// @req FR:component-menu/props.item
export interface MenuItemProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "onSelect" | "disabled" | "role"
  > {
  /** Called on click or Enter; the menu then closes and focus returns to the trigger. */
  onSelect?: () => void;
  /** 20px icon before the label. */
  icon?: ReactNode;
  /** Keyboard hint shown as a keycap. */
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Makes the item a checkable `menuitemcheckbox`. */
  checked?: boolean;
}

// @req FR:component-menu/props.@component
// @req FR:component-menu/props.ref
// @req FR:component-menu/access.roles
export const MenuItem = forwardRef<HTMLButtonElement, MenuItemProps>(
  function MenuItem(
    {
      onSelect,
      icon,
      shortcut,
      danger,
      disabled,
      checked,
      className,
      children,
      onClick,
      ...rest
    },
    ref,
  ) {
    const { close } = useContext(MenuContext);
    const checkable = checked !== undefined;
    return (
      <li role="none">
        <button
          type="button"
          {...rest}
          ref={ref}
          role={checkable ? "menuitemcheckbox" : "menuitem"}
          aria-checked={checkable ? checked : undefined}
          aria-disabled={disabled ? true : undefined}
          tabIndex={-1}
          className={cx(
            "gen-menu__item",
            danger && "gen-menu__item--danger",
            className,
          )}
          onClick={(e) => {
            if (disabled) return e.preventDefault();
            onClick?.(e);
            onSelect?.();
            close();
          }}
        >
          <span className="gen-menu__icon" aria-hidden="true">
            {checkable ? checked ? <CheckIcon /> : null : icon}
          </span>
          <span className="gen-menu__label">{children}</span>
          {shortcut && (
            <span className="gen-menu__hint gen-mono">{shortcut}</span>
          )}
        </button>
      </li>
    );
  },
);

// @req FR:component-menu/props.@component
export function MenuSeparator() {
  return <li role="separator" className="gen-menu__sep" />;
}
