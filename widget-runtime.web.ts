// No Android widgets on web. Export the same API as widget-runtime.ts so
// the entry point and root layout can call it unconditionally.
export function initWidgetRuntime(): void {}
