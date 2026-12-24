// Which devices get the small limits (regionmap.js, calculations.js). A phone: a touch screen whose shorter side is at most 700 px, however it
// is held (the width of the window would make a phone opened sideways a laptop), or a device that reports 4 GB of memory or less.
// iPads count too: they don't tell their memory, and they end a page that needs too much like iPhones do. They call themselves a Mac, but no Mac has a touch screen.
export const isPhoneDevice = () => {
  const isTouched = Boolean(globalThis.matchMedia && matchMedia("(pointer: coarse)").matches), { vendor = "", maxTouchPoints = 0, deviceMemory } = navigator;
  return (isTouched && Math.min(screen.width, screen.height) <= 700) || (/^Apple/.test(vendor) && maxTouchPoints > 1) || Boolean(deviceMemory && deviceMemory <= 4);
};
