// Web: Firebase recuerda la sesión en el navegador.
// En el celular se usa auth.native.ts.
import { getAuth } from "firebase/auth";
import { app } from "./firebaseConfig";

export const auth = getAuth(app);
