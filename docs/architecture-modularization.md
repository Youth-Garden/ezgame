# Component Modularization and Line Count Policy

## Overview

To maintain readability, testability, and adherence to clean architecture in EzGame, any React component that exceeds **300 lines** (from declaration to end) must be decomposed into dedicated sub-components and custom hooks.

## Guidelines

1. **Dialog Shell Separation**:
   - Dialog shells should only manage open/close lifecycle, header/footer styling, and responsive layout.
   - Distinct tabs or domain-specific views must be placed in a sub-folder matching the dialog name (e.g. `src/shared/components/game-rules/` for `GameRulesDialog`).
2. **Switch/Case & Registry Dispatch**:
   - When rendering different UIs based on an enum (such as `GameType`), avoid chaining inline conditional blocks (`&&` or nested ternaries).
   - Use an explicit `switch (type)` dispatcher function or a typed dictionary lookup to route to the appropriate sub-component.
3. **Sub-component Sizing**:
   - Each extracted sub-component should have a single responsibility and remain under 150-200 lines.
