# Logging standard

Engineers and agents apply these rules to every surface that emits logs or telemetry. Requirements are in `logging`.

## Rules

<!-- @req FR:logging/instrument.standard -->
<!-- @req FR:logging/instrument.@markdown -->

- **Source**: Create the Logger with a PascalCase source. Own the Logger in the object that logs. Create it with that object's own source
- **Pass**: Never pass a Logger across an object boundary. Pass a `start` handle only for one ongoing operation
- **Action**: Name every action as a PascalCase verb or noun phrase
- **Behavior**: Emit a `trace` for each user action that changes what the product shows or stores
- **Operation**: Open a `start` handle for each operation that awaits a network round trip
- **End**: End each `start` handle with `complete`, `fail`, or `cancel`
- **Retry**: Emit a record for each retry of a transient failure. Add the attempt number
- **Redirect**: Emit an outcome that crosses a navigation as a `trace` with an explicit `actionModifier`. Never use a `start` handle
- **Payload**: Never put customer values, query text, host names, or identity claims in `data`
- **Gate**: Test the opt-out only with `Level.isTelemetryEnabled`. Never compare a level to `None` yourself
- **Providers**: A provider that needs a vendor SDK loads it on first use, never at import
