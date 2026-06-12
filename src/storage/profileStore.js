/** In-memory profile until persistent storage is wired up. */
let savedProfile = null;

export function saveUserProfile(profile) {
  savedProfile = { ...profile, savedAt: Date.now() };
  return savedProfile;
}

export function getUserProfile() {
  return savedProfile;
}
