import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { Toast } from "../index";

describe("Toast", () => {
  // @req FR:component-toast/props.@component
  it("exports Toast", () => {
    render(<Toast title="Saved" />);
    expect(screen.getByRole("status")).toHaveClass("gen-toast");
  });

  // @req FR:component-toast/props.set
  it("accepts status, title, actions, onDismiss, duration, and dismissLabel", async () => {
    const onDismiss = vi.fn();
    render(
      <>
        {(["neutral", "success", "info", "warning", "danger"] as const).map(
          (status) => (
            <Toast key={status} status={status} title={status} />
          ),
        )}
        <Toast
          title="Failed"
          actions={<button>Retry</button>}
          onDismiss={onDismiss}
          dismissLabel="Dismiss"
        >
          Try again.
        </Toast>
      </>,
    );
    expect(document.querySelector(".gen-toast--danger")).toBeInTheDocument();
    expect(document.querySelector(".gen-toast--success")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  // @req FR:component-toast/props.set
  it("dismisses itself after the duration", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<Toast title="Saved" duration={1000} onDismiss={onDismiss} />);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onDismiss).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  // @req FR:component-toast/access.role
  it("uses role alert for danger and role status for every other status", () => {
    render(
      <>
        <Toast status="danger" title="Bad" />
        <Toast status="warning" title="Careful" />
        <Toast title="Fine" />
      </>,
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getAllByRole("status")).toHaveLength(2);
  });

  // @req FR:component-toast/access.pause
  it("pauses auto-dismiss while hovered or focused", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast title="Saved" duration={1000} onDismiss={onDismiss}>
        Body
      </Toast>,
    );
    const toast = screen.getByRole("status");
    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.mouseLeave(toast);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onDismiss).toHaveBeenCalledOnce();
    fireEvent.focus(toast);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDismiss).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
