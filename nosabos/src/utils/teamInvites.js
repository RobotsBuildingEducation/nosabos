import { collection, onSnapshot } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";

export const subscribeToTeamInvites = (userNpub, callback) => {
  if (!userNpub) return () => {};
  const invitesRef = collection(database, "users", userNpub, "teamInvites");
  return onSnapshot(invitesRef, (snapshot) => {
    const invites = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
    callback(invites);
  });
};
