// Type-level test. `pnpm typecheck` compiles it with a code registry in place.
import { AppError } from "../../src/index.js";

declare module "../../src/types.js" {
  interface RegisteredErrorCodes {
    SampleSimple: never;
    SampleRequestFailed: { status: number };
  }
}

// @req FR:error-handling/error.typed
export function typedCalls(): AppError[] {
  return [
    AppError.create("SampleSimple"),
    AppError.create("SampleSimple", { source: "svc" }),
    AppError.create("SampleRequestFailed", { status: 403 }),
    AppError.create("SampleRequestFailed", { status: 403 }, { detail: "x" }),
    AppError.create("ErrorUnhandled", { exception: new Error("x") }),
  ];
}

export function typedMistakes(): void {
  // @ts-expect-error The code is not registered.
  AppError.create("Nope");
  // @ts-expect-error A formatted code needs params.
  AppError.create("SampleRequestFailed");
  // @ts-expect-error The param has the wrong type.
  AppError.create("SampleRequestFailed", { status: "403" });
}
