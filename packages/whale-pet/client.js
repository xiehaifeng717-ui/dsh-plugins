window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/whale-pet',
  factory(require) {
    // The visible pet is now a native always-on-top desktop window created by
    // the Host half. This Client module intentionally registers no UI; it is
    // kept as the extension point for a future in-DSH settings surface.
    return {
      inject: [],
      apply() {},
    }
  },
})
