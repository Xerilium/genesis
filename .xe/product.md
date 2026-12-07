# Product Vision

## Purpose

Genesis is an open-source framework for every interface: Visual UI, content, CLI, MCP, and API. It ships one design system, components, and a runtime (config, logging, errors, and i18n) together.

Arc, Catalyst, Stack, and other products use it, so they look and act the same. It is not a product UI. Products build their own views on top.

Themes make it customizable: Xe is a theme on the same framework. In this product, "framework" is the whole, "design system" is its root feature, and "design language" is its look, voice, and structure.

Genesis defines its own design system. Companies and apps layer their own preferences on top. The look is futuristic and AI-forward. It uses restrained, colorful gradients and small rounded corners. It is high-design and professional.

## Product Strategy

1. Deliver the UI: Design system, content standards, themes, and runtime, then components
2. Deliver the CLI: Output and command standards
3. Deliver MCP: Tool and result standards for AI agents
4. Deliver the API: Resource and error standards

## Design Principles

- **Design for every interface**
  Web UI, CLI, MCP, and API share one voice, one set of terms, and one structure. A person or an agent meets the same product in every one.
- **Design for everyone**
  Humans and AI agents, every ability, every language, every context. Accessibility is one part. Agents read and act as reliably as people.
- **Design for every platform**
  Any language, toolchain, or operating system can use the framework. No platform gets a lesser version.
- **Design for customization**
  Themes re-skin the whole framework. No product forks it to look like itself.
- **Design for the future**
  The framework is high-tech, AI-forward, and forward-looking. Other products look up to it.
- **Design for craft**
  Every detail is intentional and restrained. Nothing looks cheap, generic, or generated.

## Personas

- **Product Designer**: Owns the look, feel, and voice. Needs one place to define them and see them in every product.
- **Product Engineer**: Builds a product view or interface. Needs foundations, components, and standards to use, not to rebuild.
- **AI Agent**: Designs, writes, and builds with the language. Needs standards it can read and apply without guessing.

## Scenarios

### FR:language: Design language

Product Designer needs to define one design language, with themes, for every interface so that every product looks, reads, and acts the same.

### FR:framework: Design framework

Product Engineer needs to build on one framework of foundations, components, and runtime so that views do not rebuild them.

## Team

**Roles:**

- **Product Manager**: Michael Flanakin (flanakin)
- **Architect**: Michael Flanakin (flanakin)
- **Engineer**: Michael Flanakin (flanakin)

**AI Agents:**

- **Creative Director**: Sets visual and UX direction (`catalyst:creative-director`)
- **Content Strategist**: Owns voice, tone, microcopy, and terms (`catalyst:content-strategist`)
- **Architect**: Owns structure and technical design (`catalyst:architect`)
- **Engineer**: Builds and tests the packages (`catalyst:engineer`)
- **Product Manager**: Owns scope, priority, and specs (`catalyst:product-manager`)

**AI Reviewers:**

- Claude Code
