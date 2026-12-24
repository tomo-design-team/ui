export const MOTION_TEMPO = 0.9 as const
export const MOTION_PRESS_SCALE = 0.98 as const
export const MOTION_SPRING = { type: 'spring', stiffness: 420, damping: 34 } as const
export const MOTION_TIMINGS = {
  menu: 198,
  swap: 135,
  fade: 180,
  dismiss: 180,
  sheet: 360,
  check: 270,
  color: 180,
  reveal: 270,
  collapse: 252,
  dialog: 700,
  drawerOut: 144,
  press: 300,
} as const
export const MOTION_EASES = {
  menu: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
  swap: 'cubic-bezier(0.23, 1, 0.32, 1)',
  fade: 'cubic-bezier(0.23, 1, 0.32, 1)',
  dismiss: 'cubic-bezier(0.33, 0.17, 0.67, 0.5)',
  sheet: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
  check: 'cubic-bezier(0, 0, 0.58, 1)',
  color: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
  reveal: 'cubic-bezier(0.23, 1, 0.32, 1)',
  collapse: 'cubic-bezier(0.77, 0, 0.175, 1)',
  dialog:
    'linear(0, 0.0087, 0.0317, 0.0651, 0.1058, 0.1513, 0.1997, 0.2495, 0.2996, 0.3489, 0.3969, 0.4432, 0.4873, 0.5291, 0.5684, 0.6052, 0.6396, 0.6714, 0.7009, 0.7281, 0.7532, 0.7762, 0.7972, 0.8165, 0.834, 0.85, 0.8646, 0.8778, 0.8898, 0.9007, 0.9106, 0.9195, 0.9275, 0.9348, 0.9414, 0.9473, 0.9527, 0.9575, 0.9619, 0.9658, 0.9693, 0.9724, 0.9753, 0.9778, 0.9801, 0.9822, 0.984, 0.9857, 0.9872, 0.9885, 0.9897, 0.9908, 0.9918, 0.9926, 0.9934, 0.9941, 0.9947, 0.9953, 0.9958, 0.9962, 0.9966, 0.997, 0.9973, 0.9976, 0.9978, 0.9981, 1, 1, 1, 1)',
  drawerOut: 'cubic-bezier(0.4, 0, 1, 1)',
  press:
    'linear(0, 0.0323, 0.1143, 0.2265, 0.3532, 0.4825, 0.6057, 0.717, 0.8132, 0.8927, 0.9556, 1.0028, 1.0362, 1.0575, 1.0692, 1.0732, 1.0715, 1.066, 1.0581, 1.0489, 1.0394, 1.0303, 1.022, 1.0147, 1.0087, 1.0039, 1.0003, 0.9977, 0.996, 1)',
} as const
