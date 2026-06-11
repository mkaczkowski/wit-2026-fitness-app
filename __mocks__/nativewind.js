// Jest mock: NativeWind v5's `styled` is a module-level HOC. Under Jest we have
// no Metro CSS pipeline, so make it a pass-through that returns the component.
module.exports = {
  styled: (component) => component,
};
