let actions;
export function loadPublicFirebaseActions() {
  return actions ||= import("./firebaseActions.js").catch((error) => {
    actions = null;
    throw error;
  });
}
export function recordPublicEvent(name, parameters) {
  void loadPublicFirebaseActions().then((module) => module.recordEvent(name, parameters))
    .catch((error) => console.warn("Could not record public-page event", error));
}
// /links hands out an account before the app has made its record. That is not a
// failure: the app makes a complete one when it first opens, with the name kept
// on this device. Making a partial one here would leave out its start date.
export async function updatePublicUser(npub, fields, load = loadPublicFirebaseActions) {
  const { updateUser } = await load();
  try {
    await updateUser(npub, fields);
  } catch (error) {
    if (error?.code !== "not-found") throw error;
  }
}
