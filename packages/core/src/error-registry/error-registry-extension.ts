import type { ContextBuilder } from '../context/context-builder.js';
import type { ContextExtension } from '../context/context-extension.js';
import { ErrorRegistry, type ErrorRegistryOptions } from './error-registry.js';
import { ErrorSlots } from './error-slots.js';
import coreCodes from './generated/codes.js';

/**
 * Installs the error registry on a Context and registers the codes that core
 * owns. Give it the logger and locale views to connect errors to those areas.
 *
 * @req FR:error-registry/compose.auto-register
 * @req FR:error-registry/compose.auto-register.mitigations
 */
export class ErrorRegistryExtension implements ContextExtension {
  readonly name = 'error-registry';

  constructor(private readonly options: ErrorRegistryOptions = {}) {}

  install(builder: ContextBuilder): void {
    builder.provideFactory(ErrorSlots.registry, (context) => {
      const registry = new ErrorRegistry(context, this.options);
      registry.registerCodes(coreCodes.messages);
      registry.registerMitigations(coreCodes.mitigations);
      return registry;
    });
  }
}
