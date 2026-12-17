// The generated bounds and the renderer must use the same pose order.
// Slot zero in the pool is the ground shared by all non-frontal views.
const plain = ['mount'],
  sided = ['mount', 'profile'],
  foreground = ['near', 'profile'],
  layered = ['far', 'profile', 'near'];
export function poseRoles(mount) {
  if (mount.back?.nearOnly) return foreground;
  return mount.back ? layered : mount.profile ? sided : plain;
}
export function configurePose(brush, role) {
  brush.profile = role === 'profile';
  brush.backLayer = role === 'near' || role === 'far' ? role : undefined;
  brush.under = skip;
}
function skip() {}
