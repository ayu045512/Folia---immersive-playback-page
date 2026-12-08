// Folia 0.8.2 delegates the existing hover area's enter/leave handlers
// through the React DOM props slot. Keep that one native area expanded
// across pointer exits and restore the actual props when layout is disabled.
function omitNativeHandlers(area, ...handlers) {
  const key = Object.keys(area).find(name => name.startsWith('__reactProps$'));
  const descriptor = key && Object.getOwnPropertyDescriptor(area, key);
  if (!descriptor?.configurable || !descriptor.writable || !handlers.every(handler => typeof descriptor.value?.[handler] === 'function')) return null;

  let props = descriptor.value;
  const omitted = Object.fromEntries(handlers.map(handler => [handler, undefined]));
  let decorated = { ...props, ...omitted };
  const read = () => decorated;
  Object.defineProperty(area, key, {
    configurable: true,
    enumerable: descriptor.enumerable,
    get: read,
    set(value) {
      props = value;
      decorated = value ? { ...value, ...omitted } : value;
    },
  });
  return {
    props: () => props,
    restore() {
      if (Object.getOwnPropertyDescriptor(area, key)?.get === read) {
        Object.defineProperty(area, key, { ...descriptor, value: props });
      }
    },
  };
}

export function keepExpanded(area) {
  const override = omitNativeHandlers(area, 'onMouseEnter', 'onMouseLeave');
  if (!override) return null;
  override.props().onMouseEnter();
  return () => {
    override.restore();
    if (area.isConnected && !area.matches(':hover')) override.props()?.onMouseLeave?.();
  };
}

export function omitBarClick(bar) {
  return omitNativeHandlers(bar, 'onClick')?.restore;
}

export function nativeElementFiber(element) {
  if (!element) return null;
  const fields = Object.keys(element);
  const fiber = element[fields.find(name => name.startsWith('__reactFiber$'))];
  const currentProps = element[fields.find(name => name.startsWith('__reactProps$'))];
  return fiber?.alternate && fiber.alternate.memoizedProps === currentProps ? fiber.alternate : fiber;
}
